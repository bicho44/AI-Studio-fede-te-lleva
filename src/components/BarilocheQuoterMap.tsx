import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ArrowLeftRight,
  ArrowRight,
  Briefcase,
  Clock,
  Compass,
  MapPin,
  Moon,
  Navigation,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BARILOCHE_CENTER, BARILOCHE_LANDMARKS, CIRCUITO_CHICO_STOPS, DEFAULT_TRIP_EXTRAS } from '../data/defaults';
import { getLocalized } from '../data/i18n';
import {
  calculateFare,
  estimateFallbackMultiStopMetrics,
  formatArs,
  getBarilocheNightTariffStatus,
} from '../utils/themeAndSeo';
import { HelpTip } from './HelpTip';
import type {
  BookingPoint,
  FeaturedRoute,
  HomeBlockConfig,
  QuoteDraft,
  RouteMetrics,
  ServiceCategory,
  ServiceTier,
} from '../types';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

interface BarilocheQuoterMapProps {
  selectedCategory: ServiceCategory;
  onCategoryChange: (cat: ServiceCategory) => void;
  origin: BookingPoint;
  destination: BookingPoint;
  waypoints: BookingPoint[];
  isLoop: boolean;
  activeCircuit: FeaturedRoute | null;
  circuitStopMinutes: number;
  onOriginChange: (pt: BookingPoint) => void;
  onDestinationChange: (pt: BookingPoint) => void;
  onWaypointsChange: (pts: BookingPoint[]) => void;
  onClearCircuit: () => void;
  activeFixedFareArs?: number;
  onClearFixedFare: () => void;
  onStartCheckout: (draft: QuoteDraft) => void;
  quickRoutes: FeaturedRoute[];
  onApplyPresetRoute: (route: FeaturedRoute) => void;
  blockConfig?: HomeBlockConfig;
}

interface AutocompleteInputProps {
  id: string;
  label: string;
  helpText?: string;
  placeholder: string;
  value: BookingPoint | null;
  onSelect: (pt: BookingPoint) => void;
  mapsEnabled: boolean;
  clearOnSelect?: boolean;
}

interface ModernRouteResult {
  distanceMeters?: number;
  durationMillis?: number;
  viewport?: google.maps.LatLngBounds;
  createPolylines: () => google.maps.Polyline[];
}

interface RoutesLibraryWithRoute {
  Route?: {
    computeRoutes: (req: {
      origin: { lat: number; lng: number };
      destination: { lat: number; lng: number };
      intermediates?: Array<{ location: { lat: number; lng: number } }>;
      travelMode: 'DRIVING';
      fields: string[];
    }) => Promise<{ routes?: ModernRouteResult[] }>;
  };
}

function maybeNotifyQuotaError(err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('Quota') ||
    msg.includes('429')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

const PlacesAutocompleteField: React.FC<AutocompleteInputProps> = ({
  id,
  label,
  helpText,
  placeholder,
  value,
  onSelect,
  mapsEnabled,
  clearOnSelect = false,
}) => {
  const placesLib = useMapsLibrary('places');
  const [inputValue, setInputValue] = useState(value?.address || '');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [openList, setOpenList] = useState(false);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    if (!clearOnSelect) {
      setInputValue(value?.address || '');
    }
  }, [value?.address, clearOnSelect]);

  useEffect(() => {
    if (!mapsEnabled || !placesLib) return;
    const trimmed = inputValue.trim();
    if (trimmed.length < 3 || (value && trimmed === value.address)) {
      setSuggestions([]);
      return;
    }

    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      try {
        const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new AutocompleteSessionToken();
        }
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: trimmed,
          sessionToken: sessionTokenRef.current,
          includedRegionCodes: ['ar'],
          locationBias: {
            center: BARILOCHE_CENTER,
            radius: 40000,
          },
        } as google.maps.places.AutocompleteRequest);
        setSuggestions(res?.suggestions ?? []);
        setOpenList(true);
      } catch (err) {
        maybeNotifyQuotaError(err);
        setSuggestions([]);
      }
    }, 280);

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [inputValue, mapsEnabled, placesLib, value]);

  const handleChooseSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!suggestion.placePrediction) return;
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location'],
        });
        const loc = place.location;
        if (loc) {
          const address =
            place.formattedAddress ||
            place.displayName ||
            suggestion.placePrediction.text.text;
          onSelect({
            address,
            lat: loc.lat(),
            lng: loc.lng(),
          });
          setInputValue(clearOnSelect ? '' : address);
        }
      } catch (err) {
        maybeNotifyQuotaError(err);
      } finally {
        sessionTokenRef.current = null;
        setSuggestions([]);
        setOpenList(false);
      }
    },
    [onSelect, clearOnSelect]
  );

  const localMatches = useMemo(() => {
    if (suggestions.length > 0) return [];
    const q = inputValue.trim().toLowerCase();
    if (q.length < 2 || (value && q === value.address.toLowerCase())) return [];
    const allLocal = [
      ...BARILOCHE_LANDMARKS,
      ...CIRCUITO_CHICO_STOPS.map((st) => ({
        id: st.id,
        label: st.label,
        point: { address: st.address, lat: st.lat, lng: st.lng },
      })),
    ];
    return allLocal
      .filter(
        (lm) =>
          lm.label.toLowerCase().includes(q) || lm.point.address.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [inputValue, suggestions.length, value]);

  return (
    <div className="ftl-field ftl-autocomplete">
      {label && (
        <label className="ftl-field__label" htmlFor={id}>
          {label}
          {helpText && <HelpTip text={helpText} />}
        </label>
      )}
      <div className="ftl-autocomplete__input-wrap">
        <MapPin size={16} className="ftl-autocomplete__icon" aria-hidden="true" />
        <input
          id={id}
          type="text"
          className="ftl-input ftl-input--with-icon"
          value={inputValue}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => setOpenList(true)}
          onBlur={() => window.setTimeout(() => setOpenList(false), 180)}
          onChange={(e) => setInputValue(e.target.value)}
        />
      </div>

      {openList && (suggestions.length > 0 || localMatches.length > 0) && (
        <ul className="ftl-autocomplete__list" role="listbox">
          {suggestions.map((sug, idx) => (
            <li key={sug.placePrediction?.placeId || idx} role="option">
              <button
                type="button"
                className="ftl-autocomplete__item"
                onMouseDown={() => void handleChooseSuggestion(sug)}
              >
                <MapPin size={14} aria-hidden="true" />
                <span>{sug.placePrediction?.text.text}</span>
              </button>
            </li>
          ))}
          {localMatches.map((lm) => (
            <li key={lm.id} role="option">
              <button
                type="button"
                className="ftl-autocomplete__item"
                onMouseDown={() => {
                  onSelect(lm.point);
                  setInputValue(clearOnSelect ? '' : lm.point.address);
                  setOpenList(false);
                }}
              >
                <Navigation size={14} aria-hidden="true" />
                <span>{lm.point.address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

interface RouteLayerProps {
  origin: BookingPoint;
  destination: BookingPoint;
  waypoints: BookingPoint[];
  isLoop: boolean;
  stopMinutes: number;
  strokeColor: string;
  onMetrics: (metrics: RouteMetrics) => void;
  onLoadingChange: (loading: boolean) => void;
}

const LiveRouteLayer: React.FC<RouteLayerProps> = ({
  origin,
  destination,
  waypoints,
  isLoop,
  stopMinutes,
  strokeColor,
  onMetrics,
  onLoadingChange,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes') as RoutesLibraryWithRoute | null;
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  const effectiveDest = isLoop ? origin : destination;

  useEffect(() => {
    if (!map || !routesLib?.Route) return;

    let cancelled = false;
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
    onLoadingChange(true);

    const sequenceForFallback = [origin, ...waypoints, effectiveDest];

    // Modern Routes API JS SDK wrapper supporting up to 25 intermediate stops
    routesLib.Route.computeRoutes({
      origin: { lat: origin.lat, lng: origin.lng },
      destination: { lat: effectiveDest.lat, lng: effectiveDest.lng },
      ...(waypoints.length > 0
        ? {
            intermediates: waypoints.slice(0, 25).map((pt) => ({
              location: { lat: pt.lat, lng: pt.lng },
            })),
          }
        : {}),
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
    })
      .then((res) => {
        if (cancelled) return;
        const primaryRoute = res?.routes?.[0];
        if (!primaryRoute) {
          const fallback = estimateFallbackMultiStopMetrics(sequenceForFallback, stopMinutes);
          onMetrics({ ...fallback, source: 'estimated' });
          onLoadingChange(false);
          return;
        }

        const polylines = primaryRoute.createPolylines();
        polylines.forEach((line) => {
          line.setOptions({
            strokeColor,
            strokeOpacity: 0.92,
            strokeWeight: 5,
          });
          line.setMap(map);
        });
        polylinesRef.current = polylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 48);
        }

        const distanceKm = Math.max(
          1,
          Number(((primaryRoute.distanceMeters ?? 0) / 1000).toFixed(1))
        );
        const drivingMin = Math.max(
          5,
          Math.round((primaryRoute.durationMillis ?? 0) / 60000)
        );
        const cleanStopMin = Math.max(0, Math.round(stopMinutes));
        onMetrics({
          distanceKm,
          durationMin: drivingMin + cleanStopMin,
          drivingMin,
          stopMin: cleanStopMin,
          source: 'routes_api',
        });
        onLoadingChange(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        maybeNotifyQuotaError(err);
        const fallback = estimateFallbackMultiStopMetrics(sequenceForFallback, stopMinutes);
        onMetrics({ ...fallback, source: 'estimated' });
        onLoadingChange(false);
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, routesLib, origin, effectiveDest, waypoints, stopMinutes, strokeColor, onMetrics, onLoadingChange]);

  const isMultiStop = waypoints.length > 0 || isLoop;

  return (
    <>
      <AdvancedMarker position={{ lat: origin.lat, lng: origin.lng }} title={`1. ${origin.address}`}>
        <Pin
          background={strokeColor}
          glyphColor="#FFFFFF"
          borderColor="#FFFFFF"
          glyph={isMultiStop ? '1' : undefined}
        />
      </AdvancedMarker>
      {waypoints.map((wp, idx) => (
        <AdvancedMarker
          key={`wp-${idx}-${wp.lat}-${wp.lng}`}
          position={{ lat: wp.lat, lng: wp.lng }}
          title={`${idx + 2}. ${wp.address}`}
        >
          <Pin
            background="#2D5A4C"
            glyphColor="#FFFFFF"
            borderColor="#FFFFFF"
            glyph={String(idx + 2)}
          />
        </AdvancedMarker>
      ))}
      {!isLoop && (
        <AdvancedMarker
          position={{ lat: destination.lat, lng: destination.lng }}
          title={destination.address}
        >
          <Pin
            background="#C86419"
            glyphColor="#FFFFFF"
            borderColor="#FFFFFF"
            glyph={isMultiStop ? String(waypoints.length + 2) : undefined}
          />
        </AdvancedMarker>
      )}
    </>
  );
};

export const BarilocheQuoterMap: React.FC<BarilocheQuoterMapProps> = ({
  selectedCategory,
  onCategoryChange,
  origin,
  destination,
  waypoints,
  isLoop,
  activeCircuit,
  circuitStopMinutes,
  onOriginChange,
  onDestinationChange,
  onWaypointsChange,
  onClearCircuit,
  activeFixedFareArs,
  onClearFixedFare,
  onStartCheckout,
  quickRoutes,
  onApplyPresetRoute,
  blockConfig,
}) => {
  const { lang, t, services, siteContent, quotaExceeded, dbLoading } = useApp();
  const [scheduleMode, setScheduleMode] = useState<'now' | 'scheduled'>('now');
  const [scheduledDateTime, setScheduledDateTime] = useState<string>(() => {
    const dt = new Date(Date.now() + 2 * 3600 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
  });
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [showAddStopInput, setShowAddStopInput] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);
  const [clockTick, setClockTick] = useState(0);

  const effectiveDestination = isLoop ? origin : destination;

  const [metrics, setMetrics] = useState<RouteMetrics>(() => ({
    ...estimateFallbackMultiStopMetrics([origin, ...waypoints, effectiveDestination], circuitStopMinutes),
    source: 'estimated',
  }));

  const mapsReady = Boolean(MAPS_API_KEY) && !quotaExceeded;

  // Refresh Bariloche live clock every 60s when "now" mode is active
  useEffect(() => {
    if (scheduleMode !== 'now') return;
    const id = window.setInterval(() => setClockTick((c) => c + 1), 60000);
    return () => window.clearInterval(id);
  }, [scheduleMode]);

  // Keep fallback metrics updated whenever stops change without active Maps API
  useEffect(() => {
    if (!mapsReady) {
      setMetrics({
        ...estimateFallbackMultiStopMetrics([origin, ...waypoints, effectiveDestination], circuitStopMinutes),
        source: 'estimated',
      });
    }
  }, [mapsReady, origin, effectiveDestination, waypoints, circuitStopMinutes]);

  const effectiveScheduledFor = scheduleMode === 'now' ? 'now' : scheduledDateTime;

  const nightStatus = useMemo(
    () => {
      void clockTick;
      return getBarilocheNightTariffStatus(
        effectiveScheduledFor,
        selectedCategory,
        siteContent.nightTariff
      );
    },
    [effectiveScheduledFor, selectedCategory, siteContent.nightTariff, clockTick]
  );

  const activeServices = useMemo(() => {
    const enabled = services.filter((s) => s.active);
    const ordered = [...enabled].sort((a, b) => {
      if (a.category === selectedCategory && b.category !== selectedCategory) return -1;
      if (b.category === selectedCategory && a.category !== selectedCategory) return 1;
      return a.sortOrder - b.sortOrder;
    });
    return ordered;
  }, [services, selectedCategory]);

  const toggleExtra = (id: string) => {
    setSelectedExtras((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSwap = () => {
    onClearFixedFare();
    if (activeCircuit) onClearCircuit();
    const prevOrigin = origin;
    onOriginChange(destination);
    onDestinationChange(prevOrigin);
  };

  const activeExtras = useMemo(
    () => (siteContent.tripExtras ?? DEFAULT_TRIP_EXTRAS).filter((ex) => ex.active),
    [siteContent.tripExtras]
  );

  const validSelectedExtras = useMemo(
    () => selectedExtras.filter((id) => activeExtras.some((ex) => ex.id === id)),
    [selectedExtras, activeExtras]
  );

  const handleSelectVehicle = (service: ServiceTier) => {
    const serviceNightStatus = getBarilocheNightTariffStatus(
      effectiveScheduledFor,
      selectedCategory,
      siteContent.nightTariff
    );
    const fareBreakdown = calculateFare(
      service,
      metrics.distanceKm,
      metrics.durationMin,
      validSelectedExtras,
      activeFixedFareArs,
      {
        apply: serviceNightStatus.applies,
        surchargePercent: serviceNightStatus.surchargePercent,
      },
      siteContent.tripExtras ?? DEFAULT_TRIP_EXTRAS
    );
    onStartCheckout({
      serviceType: selectedCategory,
      service,
      origin,
      destination: effectiveDestination,
      waypoints: waypoints.length > 0 ? waypoints : undefined,
      isLoop: isLoop || undefined,
      routeTitle: activeCircuit ? getLocalized(activeCircuit.title, lang) : undefined,
      distanceKm: metrics.distanceKm,
      durationMin: metrics.durationMin,
      scheduledFor: effectiveScheduledFor,
      extras: validSelectedExtras,
      fareBreakdown,
    });
  };

  const quoterContent = (
    <div className="ftl-quoter__grid">
      <div className="ftl-quoter__panel">
        {activeCircuit && (waypoints.length > 0 || isLoop) ? (
          <div className="ftl-circuit-box">
            <div className="ftl-circuit-box__head">
              <div>
                <span className="ftl-circuit-box__eyebrow">
                  <Compass size={13} aria-hidden="true" />
                  <span>{t.quoter.circuitActiveBadge}</span>
                </span>
                <h3 className="ftl-circuit-box__title">
                  {getLocalized(activeCircuit.title, lang)}
                </h3>
                {isLoop && (
                  <p className="ftl-meta-line">{t.quoter.circuitLoopTag}</p>
                )}
              </div>
              <button
                type="button"
                className="ftl-button ftl-button--ghost ftl-button--sm"
                onClick={onClearCircuit}
              >
                <X size={14} aria-hidden="true" />
                <span>{t.quoter.circuitResetBtn}</span>
              </button>
            </div>

            <PlacesAutocompleteField
              id="ftl-circuit-pickup"
              label={t.quoter.originLabel}
              helpText="Podés mantener el inicio clásico del circuito o escribir tu hotel / cabaña en Bariloche para que te pasemos a buscar ahí."
              placeholder={t.quoter.originPlaceholder}
              value={origin}
              mapsEnabled={mapsReady}
              onSelect={(pt) => {
                onOriginChange(pt);
              }}
            />

            <div className="ftl-circuit-box__stops">
              <span className="ftl-quoter__mini-label">
                {t.quoter.circuitStopsLabel} ({waypoints.length + 1})
              </span>
              <ol className="ftl-circuit-box__list">
                <li>
                  <span className="ftl-circuit-box__num">1</span>
                  <span>{origin.address.split(',')[0]}</span>
                </li>
                {waypoints.map((wp, idx) => (
                  <li key={`it-${idx}-${wp.lat}`}>
                    <span className="ftl-circuit-box__num">{idx + 2}</span>
                    <span>{wp.address.split(',')[0]}</span>
                  </li>
                ))}
                {isLoop && (
                  <li className="ftl-circuit-box__return">
                    <span className="ftl-circuit-box__num">↺</span>
                    <span>{origin.address.split(',')[0]}</span>
                  </li>
                )}
              </ol>
            </div>
          </div>
        ) : (
          <div className="ftl-quoter__points">
            <PlacesAutocompleteField
              id="ftl-origin"
              label={t.quoter.originLabel}
              helpText={t.quoter.originHelp}
              placeholder={t.quoter.originPlaceholder}
              value={origin}
              mapsEnabled={mapsReady}
              onSelect={(pt) => {
                onClearFixedFare();
                onOriginChange(pt);
              }}
            />

            {waypoints.length > 0 && (
              <div className="ftl-quoter__custom-stops">
                {waypoints.map((wp, idx) => (
                  <div key={`cwp-${idx}-${wp.lat}`} className="ftl-quoter__stop-row">
                    <span className="ftl-circuit-box__num">{idx + 2}</span>
                    <span className="ftl-quoter__stop-addr">{wp.address}</span>
                    <button
                      type="button"
                      className="ftl-icon-btn"
                      aria-label="Quitar parada"
                      onClick={() => {
                        onClearFixedFare();
                        onWaypointsChange(waypoints.filter((_, i) => i !== idx));
                      }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {showAddStopInput && (
              <div className="ftl-quoter__add-stop-wrap">
                <PlacesAutocompleteField
                  id="ftl-add-stop"
                  label=""
                  placeholder={t.quoter.addStopPlaceholder}
                  value={null}
                  clearOnSelect
                  mapsEnabled={mapsReady}
                  onSelect={(pt) => {
                    onClearFixedFare();
                    onWaypointsChange([...waypoints.slice(0, 7), pt]);
                    setShowAddStopInput(false);
                  }}
                />
                <button
                  type="button"
                  className="ftl-icon-btn"
                  aria-label="Cerrar"
                  onClick={() => setShowAddStopInput(false)}
                >
                  <X size={15} />
                </button>
              </div>
            )}

            <div className="ftl-quoter__swap-row">
              {waypoints.length < 8 && (
                <button
                  type="button"
                  className="ftl-button ftl-button--ghost ftl-button--sm"
                  onClick={() => setShowAddStopInput((v) => !v)}
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>{t.quoter.addStopBtn}</span>
                </button>
              )}
              <button
                type="button"
                className="ftl-button ftl-button--ghost ftl-button--sm"
                onClick={handleSwap}
                title={t.quoter.swapTooltip}
              >
                <ArrowLeftRight size={14} aria-hidden="true" />
                <span>{t.quoter.swapTooltip}</span>
              </button>
            </div>

            <PlacesAutocompleteField
              id="ftl-destination"
              label={t.quoter.destinationLabel}
              helpText={t.quoter.destinationHelp}
              placeholder={t.quoter.destinationPlaceholder}
              value={destination}
              mapsEnabled={mapsReady}
              onSelect={(pt) => {
                onClearFixedFare();
                onDestinationChange(pt);
              }}
            />
          </div>
        )}

        <div className="ftl-quoter__landmarks">
          <span className="ftl-quoter__mini-label">{t.quoter.landmarksLabel}</span>
          <div className="ftl-quoter__landmark-bar">
            {quickRoutes.slice(0, 4).map((rt) => (
              <button
                key={rt.id}
                type="button"
                className={`ftl-filter-btn${activeCircuit?.id === rt.id ? ' ftl-filter-btn--active' : ''}`}
                onClick={() => onApplyPresetRoute(rt)}
              >
                {getLocalized(rt.title, lang)}
              </button>
            ))}
          </div>
        </div>

        <div className="ftl-quoter__schedule">
          <span className="ftl-field__label">{t.quoter.whenLabel}</span>
          <div className="ftl-segmented">
            <button
              type="button"
              className={`ftl-segmented__btn${scheduleMode === 'now' ? ' ftl-segmented__btn--active' : ''}`}
              onClick={() => setScheduleMode('now')}
            >
              {t.quoter.whenNow}
            </button>
            <button
              type="button"
              className={`ftl-segmented__btn${scheduleMode === 'scheduled' ? ' ftl-segmented__btn--active' : ''}`}
              onClick={() => setScheduleMode('scheduled')}
            >
              {t.quoter.whenSchedule}
            </button>
          </div>
          {scheduleMode === 'scheduled' && (
            <input
              type="datetime-local"
              className="ftl-input ftl-quoter__datetime"
              value={scheduledDateTime}
              onChange={(e) => setScheduledDateTime(e.target.value)}
            />
          )}

          {nightStatus.applies ? (
            <div className="ftl-night-notice ftl-night-notice--active" role="status">
              <Moon size={15} aria-hidden="true" />
              <span>
                <strong>
                  {t.quoter.nightActiveTitle} (+{nightStatus.surchargePercent}%)
                </strong>{' '}
                · {nightStatus.localTimeLabel} hs (franja {nightStatus.windowLabel})
              </span>
            </div>
          ) : nightStatus.enabled && nightStatus.surchargePercent > 0 ? (
            <p className="ftl-night-notice__subtle">
              <Moon size={13} aria-hidden="true" />
              <span>
                {t.quoter.nightInfoHint}: {nightStatus.windowLabel} (+{nightStatus.surchargePercent}%)
              </span>
            </p>
          ) : null}
        </div>

        {activeExtras.length > 0 && (
          <div className="ftl-quoter__extras">
            <span className="ftl-field__label">
              {t.quoter.extrasLabel}
              <HelpTip text={t.quoter.extrasHelp} />
            </span>
            <div className="ftl-checkbox-list">
              {activeExtras.map((extra) => (
                <label key={extra.id} className="ftl-checkbox">
                  <input
                    type="checkbox"
                    checked={validSelectedExtras.includes(extra.id)}
                    onChange={() => toggleExtra(extra.id)}
                  />
                  <span>{getLocalized(extra.label, lang)}</span>
                  <span className="ftl-mono ftl-extra-price">
                    {extra.priceArs > 0 ? `+${formatArs(extra.priceArs)}` : 'Sin cargo'}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="ftl-quoter__vehicles">
          <h3 className="ftl-quoter__subhead">{t.quoter.vehiclesTitle}</h3>
          {dbLoading && activeServices.length === 0 ? (
            <p className="ftl-empty-state">{t.common.loading}</p>
          ) : activeServices.length === 0 ? (
            <p className="ftl-empty-state">No hay vehículos activos cargados en Firestore.</p>
          ) : (
            <div className="ftl-vehicle-list">
              {activeServices.map((srv) => {
                const fare = calculateFare(
                  srv,
                  metrics.distanceKm,
                  metrics.durationMin,
                  validSelectedExtras,
                  activeFixedFareArs,
                  {
                    apply: nightStatus.applies,
                    surchargePercent: nightStatus.surchargePercent,
                  },
                  siteContent.tripExtras ?? DEFAULT_TRIP_EXTRAS
                );
                const isHighlighted = srv.category === selectedCategory;
                return (
                  <article
                    key={srv.id}
                    className={`ftl-vehicle-card${isHighlighted ? ' ftl-vehicle-card--recommended' : ''}`}
                  >
                    <div className="ftl-vehicle-card__top">
                      <div>
                        <h4 className="ftl-vehicle-card__name">{getLocalized(srv.name, lang)}</h4>
                        <p className="ftl-meta-line">
                          <span>
                            <Users size={13} aria-hidden="true" /> {srv.maxPassengers}{' '}
                            {t.quoter.passengersCap}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            <Briefcase size={13} aria-hidden="true" /> {srv.maxLuggage}{' '}
                            {t.quoter.luggageCap}
                          </span>
                          {activeFixedFareArs && activeFixedFareArs > 0 ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="ftl-meta-accent">{t.quoter.fixedPromoTag}</span>
                            </>
                          ) : null}
                          {fare.nightTariffApplied ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="ftl-meta-accent">
                                {t.quoter.nightLabel} +{fare.nightTariffPercent}%
                              </span>
                            </>
                          ) : null}
                        </p>
                      </div>
                      <div className="ftl-vehicle-card__price-col">
                        <span className="ftl-vehicle-card__price">{formatArs(fare.totalArs)}</span>
                        <span className="ftl-vehicle-card__breakdown">
                          {t.quoter.baseLabel} {formatArs(fare.baseArs)}
                          {fare.distanceArs > 0
                            ? ` · ${t.quoter.distanceLabel} ${formatArs(fare.distanceArs)}`
                            : ''}
                          {fare.extrasArs > 0
                            ? ` · ${t.quoter.extrasTotalLabel} ${formatArs(fare.extrasArs)}`
                            : ''}
                          {fare.nightSurchargeArs && fare.nightSurchargeArs > 0
                            ? ` · ${t.quoter.nightLabel} ${formatArs(fare.nightSurchargeArs)}`
                            : ''}
                        </span>
                      </div>
                    </div>
                    <div className="ftl-vehicle-card__actions">
                      <button
                        type="button"
                        className={`ftl-button ftl-button--sm ${
                          isHighlighted ? 'ftl-button--primary' : 'ftl-button--secondary'
                        }`}
                        onClick={() => handleSelectVehicle(srv)}
                      >
                        <span>{t.quoter.selectVehicleCta}</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="ftl-quoter__map-col">
        <div className="ftl-quoter__map-bar">
          <div className="ftl-quoter__map-stat">
            <span className="ftl-quoter__map-label">{t.quoter.routeSummary}</span>
            <strong className="ftl-mono">
              {routeLoading
                ? t.quoter.calculatingRoute
                : `${metrics.distanceKm} ${t.quoter.distanceUnit} · ${metrics.durationMin} ${t.quoter.durationUnit}`}
            </strong>
          </div>
          <span className="ftl-quoter__map-note">
            <Clock size={14} aria-hidden="true" />{' '}
            {metrics.stopMin && metrics.stopMin > 0
              ? `Incluye ${metrics.stopMin} ${t.quoter.stopWaitNote}`
              : t.quoter.estimatedNote}
          </span>
        </div>

        <div className="ftl-quoter__map-canvas">
          {mapsReady ? (
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={BARILOCHE_CENTER}
              defaultZoom={12}
              gestureHandling="greedy"
              streetViewControl={false}
              mapTypeControl={false}
              internalUsageAttributionIds={[
                'gmp_mcp_codeassist_v1_aistudio',
                'gmp_git_agentskills_v1',
              ]}
              style={{ width: '100%', height: '100%' }}
            >
              <LiveRouteLayer
                origin={origin}
                destination={destination}
                waypoints={waypoints}
                isLoop={isLoop}
                stopMinutes={circuitStopMinutes}
                strokeColor={siteContent.theme.primaryHex}
                onMetrics={setMetrics}
                onLoadingChange={setRouteLoading}
              />
            </GoogleMap>
          ) : (
            <div className="ftl-map-fallback">
              <Navigation size={30} aria-hidden="true" />
              <h4>{t.quoter.mapFallbackTitle}</h4>
              <p>
                {origin.address}
                {waypoints.length > 0 ? ` · ${waypoints.length} paradas · ` : ' → '}
                {effectiveDestination.address}
              </p>
              <p className="ftl-mono">
                {metrics.distanceKm} {t.quoter.distanceUnit} · {metrics.durationMin}{' '}
                {t.quoter.durationUnit}
              </p>
              <span className="ftl-map-fallback__hint">{t.quoter.mapFallbackHint}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const eyebrowText = blockConfig?.eyebrow ? getLocalized(blockConfig.eyebrow, lang) : '';
  const titleText =
    (blockConfig?.title && getLocalized(blockConfig.title, lang)) || t.quoter.sectionTitle;
  const leadText =
    (blockConfig?.lead && getLocalized(blockConfig.lead, lang)) || t.quoter.sectionLead;

  return (
    <section id="cotizador" className="ftl-section ftl-quoter">
      <div className="ftl-container">
        <header className="ftl-section__header">
          {eyebrowText && <span className="ftl-section__eyebrow">{eyebrowText}</span>}
          <h2 className="ftl-section__title">{titleText}</h2>
          {leadText && <p className="ftl-section__lead">{leadText}</p>}
        </header>

        {MAPS_API_KEY ? (
          <APIProvider apiKey={MAPS_API_KEY} language={lang} region="AR">
            {quoterContent}
          </APIProvider>
        ) : (
          quoterContent
        )}
      </div>
    </section>
  );
};
