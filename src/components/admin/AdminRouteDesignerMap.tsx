import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
  type MapMouseEvent,
} from '@vis.gl/react-google-maps';
import {
  ArrowDown,
  ArrowUp,
  Compass,
  MapPin,
  Navigation,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  BARILOCHE_CENTER,
  BARILOCHE_LANDMARKS,
  CIRCUITO_CHICO_STOPS,
} from '../../data/defaults';
import { estimateFallbackMultiStopMetrics } from '../../utils/themeAndSeo';
import { HelpTip } from '../HelpTip';
import type { RouteWaypoint } from '../../types';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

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

interface AdminRouteDesignerMapProps {
  stops: RouteWaypoint[];
  isLoop: boolean;
  stopMinutes: number;
  strokeColor: string;
  onStopsChange: (stops: RouteWaypoint[]) => void;
  onIsLoopChange: (isLoop: boolean) => void;
  onMetricsComputed: (metrics: { distanceKm: number; drivingMin: number; source: 'routes_api' | 'estimated' }) => void;
  onLoadCircuitoChicoTemplate: () => void;
}

interface PoiSearchBarProps {
  mapsEnabled: boolean;
  onAddStop: (stop: RouteWaypoint) => void;
}

const PoiSearchBar: React.FC<PoiSearchBarProps> = ({ mapsEnabled, onAddStop }) => {
  const placesLib = useMapsLibrary('places');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    if (!mapsEnabled || !placesLib) return;
    const trimmed = query.trim();
    if (trimmed.length < 3) {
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
            radius: 45000,
          },
        } as google.maps.places.AutocompleteRequest);
        setSuggestions(res?.suggestions ?? []);
        setOpen(true);
      } catch {
        setSuggestions([]);
      }
    }, 260);

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [query, mapsEnabled, placesLib]);

  const handlePickSuggestion = useCallback(
    async (sug: google.maps.places.AutocompleteSuggestion) => {
      if (!sug.placePrediction) return;
      try {
        const place = sug.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location'],
        });
        const loc = place.location;
        if (loc) {
          const label =
            place.displayName ||
            sug.placePrediction.mainText?.text ||
            sug.placePrediction.text.text;
          const address = place.formattedAddress || sug.placePrediction.text.text;
          onAddStop({
            id: `wp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            label: label.slice(0, 80),
            address: address.slice(0, 180),
            lat: Number(loc.lat().toFixed(6)),
            lng: Number(loc.lng().toFixed(6)),
          });
          setQuery('');
        }
      } finally {
        sessionTokenRef.current = null;
        setSuggestions([]);
        setOpen(false);
      }
    },
    [onAddStop]
  );

  const quickLocalMatches =
    suggestions.length === 0 && query.trim().length >= 2
      ? [
          ...CIRCUITO_CHICO_STOPS,
          ...BARILOCHE_LANDMARKS.map((lm) => ({
            id: lm.id,
            label: lm.label,
            address: lm.point.address,
            lat: lm.point.lat,
            lng: lm.point.lng,
          })),
        ].filter(
          (item) =>
            item.label.toLowerCase().includes(query.trim().toLowerCase()) ||
            item.address.toLowerCase().includes(query.trim().toLowerCase())
        )
      : [];

  return (
    <div className="ftl-designer__search ftl-autocomplete">
      <div className="ftl-autocomplete__input-wrap">
        <Search size={15} className="ftl-autocomplete__icon" aria-hidden="true" />
        <input
          type="text"
          className="ftl-input ftl-input--with-icon"
          placeholder="Buscar lugar o parada en Bariloche (ej. Cervecería Patagonia, Bahía López, Capilla San Eduardo)..."
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 180)}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {open && (suggestions.length > 0 || quickLocalMatches.length > 0) && (
        <ul className="ftl-autocomplete__list" role="listbox">
          {suggestions.map((sug, idx) => (
            <li key={sug.placePrediction?.placeId || idx} role="option">
              <button
                type="button"
                className="ftl-autocomplete__item"
                onMouseDown={() => void handlePickSuggestion(sug)}
              >
                <MapPin size={14} aria-hidden="true" />
                <span>{sug.placePrediction?.text.text}</span>
              </button>
            </li>
          ))}
          {quickLocalMatches.slice(0, 6).map((lm) => (
            <li key={lm.id} role="option">
              <button
                type="button"
                className="ftl-autocomplete__item"
                onMouseDown={() => {
                  onAddStop({
                    ...lm,
                    id: `wp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
                  });
                  setQuery('');
                  setOpen(false);
                }}
              >
                <Navigation size={14} aria-hidden="true" />
                <span>
                  <strong>{lm.label}</strong> — {lm.address}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

interface DesignerRouteLayerProps {
  stops: RouteWaypoint[];
  isLoop: boolean;
  strokeColor: string;
  onDragStop: (index: number, lat: number, lng: number) => void;
  onMetrics: (metrics: { distanceKm: number; drivingMin: number; source: 'routes_api' | 'estimated' }) => void;
  onLoading: (loading: boolean) => void;
}

const DesignerRouteLayer: React.FC<DesignerRouteLayerProps> = ({
  stops,
  isLoop,
  strokeColor,
  onDragStop,
  onMetrics,
  onLoading,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes') as RoutesLibraryWithRoute | null;
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!map) return;

    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    if (stops.length < 2) {
      onLoading(false);
      return;
    }

    const origin = stops[0];
    const destination = isLoop ? stops[0] : stops[stops.length - 1];
    const intermediates = isLoop ? stops.slice(1) : stops.slice(1, -1);

    const computeFallback = () => {
      const seq = [...stops, ...(isLoop ? [stops[0]] : [])].map((s) => ({
        address: s.address,
        lat: s.lat,
        lng: s.lng,
      }));
      const est = estimateFallbackMultiStopMetrics(seq, 0);
      onMetrics({ distanceKm: est.distanceKm, drivingMin: est.drivingMin, source: 'estimated' });
    };

    if (!routesLib?.Route) {
      computeFallback();
      onLoading(false);
      return;
    }

    let cancelled = false;
    onLoading(true);

    routesLib.Route.computeRoutes({
      origin: { lat: origin.lat, lng: origin.lng },
      destination: { lat: destination.lat, lng: destination.lng },
      ...(intermediates.length > 0
        ? {
            intermediates: intermediates.slice(0, 25).map((pt) => ({
              location: { lat: pt.lat, lng: pt.lng },
            })),
          }
        : {}),
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
    })
      .then((res) => {
        if (cancelled) return;
        const primary = res?.routes?.[0];
        if (!primary) {
          computeFallback();
          onLoading(false);
          return;
        }

        const lines = primary.createPolylines();
        lines.forEach((line) => {
          line.setOptions({
            strokeColor,
            strokeOpacity: 0.92,
            strokeWeight: 5,
          });
          line.setMap(map);
        });
        polylinesRef.current = lines;

        if (primary.viewport) {
          map.fitBounds(primary.viewport, 42);
        }

        const distanceKm = Math.max(
          1,
          Number(((primary.distanceMeters ?? 0) / 1000).toFixed(1))
        );
        const drivingMin = Math.max(5, Math.round((primary.durationMillis ?? 0) / 60000));
        onMetrics({ distanceKm, drivingMin, source: 'routes_api' });
        onLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        computeFallback();
        onLoading(false);
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, routesLib, stops, isLoop, strokeColor, onMetrics, onLoading]);

  return (
    <>
      {stops.map((st, idx) => {
        const isFirst = idx === 0;
        const isLast = !isLoop && idx === stops.length - 1;
        const bg = isFirst ? strokeColor : isLast ? '#C86419' : '#2D5A4C';
        return (
          <AdvancedMarker
            key={st.id}
            position={{ lat: st.lat, lng: st.lng }}
            title={`${idx + 1}. ${st.label} (arrastrá para ajustar)`}
            draggable
            onDragEnd={(e) => {
              const latLng = e.latLng;
              if (!latLng) return;
              onDragStop(idx, Number(latLng.lat().toFixed(6)), Number(latLng.lng().toFixed(6)));
            }}
          >
            <Pin
              background={bg}
              borderColor="#FFFFFF"
              glyphColor="#FFFFFF"
              glyph={String(idx + 1)}
            />
          </AdvancedMarker>
        );
      })}
    </>
  );
};

export const AdminRouteDesignerMap: React.FC<AdminRouteDesignerMapProps> = ({
  stops,
  isLoop,
  stopMinutes,
  strokeColor,
  onStopsChange,
  onIsLoopChange,
  onMetricsComputed,
  onLoadCircuitoChicoTemplate,
}) => {
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [liveMetrics, setLiveMetrics] = useState<{
    distanceKm: number;
    drivingMin: number;
    source: 'routes_api' | 'estimated';
  } | null>(null);

  const mapsEnabled = Boolean(MAPS_API_KEY);

  const handleMetrics = useCallback(
    (m: { distanceKm: number; drivingMin: number; source: 'routes_api' | 'estimated' }) => {
      setLiveMetrics(m);
      onMetricsComputed(m);
    },
    [onMetricsComputed]
  );

  // Fallback computation when Maps key is unavailable
  useEffect(() => {
    if (!mapsEnabled && stops.length >= 2) {
      const seq = [...stops, ...(isLoop ? [stops[0]] : [])].map((s) => ({
        address: s.address,
        lat: s.lat,
        lng: s.lng,
      }));
      const est = estimateFallbackMultiStopMetrics(seq, 0);
      handleMetrics({ distanceKm: est.distanceKm, drivingMin: est.drivingMin, source: 'estimated' });
    }
  }, [mapsEnabled, stops, isLoop, handleMetrics]);

  const handleAddStop = useCallback(
    (newStop: RouteWaypoint) => {
      if (stops.length >= 20) return;
      onStopsChange([...stops, newStop]);
    },
    [stops, onStopsChange]
  );

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      const ll = ev.detail?.latLng;
      if (!ll || stops.length >= 20) return;
      const nextNum = stops.length + 1;
      const lat = Number(ll.lat.toFixed(6));
      const lng = Number(ll.lng.toFixed(6));
      onStopsChange([
        ...stops,
        {
          id: `wp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          label: nextNum === 1 ? 'Punto de inicio' : `Parada ${nextNum}`,
          address: `Punto #${nextNum} en Bariloche (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
          lat,
          lng,
        },
      ]);
    },
    [stops, onStopsChange]
  );

  const handleDragStop = useCallback(
    (index: number, lat: number, lng: number) => {
      onStopsChange(
        stops.map((st, i) => (i === index ? { ...st, lat, lng } : st))
      );
    },
    [stops, onStopsChange]
  );

  const handleRenameStop = (index: number, label: string) => {
    onStopsChange(
      stops.map((st, i) =>
        i === index
          ? {
              ...st,
              label,
              address: st.address.startsWith('Punto #') ? `${label}, Bariloche` : st.address,
            }
          : st
      )
    );
  };

  const handleMoveStop = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= stops.length) return;
    const copy = [...stops];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onStopsChange(copy);
  };

  const handleDeleteStop = (index: number) => {
    onStopsChange(stops.filter((_, i) => i !== index));
  };

  const innerContent = (
    <div className="ftl-designer">
      <div className="ftl-designer__head">
        <div>
          <h3 className="ftl-designer__title">
            <Compass size={16} aria-hidden="true" />
            <span>Diseñador visual de ruta / circuito</span>
            <HelpTip text="Hacé clic directo en el mapa para soltar pines, buscá lugares de interés con el buscador de Google Maps o arrastrá cualquier pin numerado para ajustarlo. Sin escribir coordenadas." />
          </h3>
          <p className="ftl-meta-line">
            Clic en el mapa = agregar pin · Arrastrá un pin para moverlo · Buscá POIs arriba
          </p>
        </div>

        <div className="ftl-designer__head-actions">
          <button
            type="button"
            className="ftl-button ftl-button--secondary ftl-button--sm"
            onClick={onLoadCircuitoChicoTemplate}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>Plantilla Circuito Chico</span>
          </button>
          {stops.length > 0 && (
            <button
              type="button"
              className="ftl-button ftl-button--ghost ftl-button--sm"
              onClick={() => onStopsChange([])}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Limpiar pines</span>
            </button>
          )}
        </div>
      </div>

      <PoiSearchBar mapsEnabled={mapsEnabled} onAddStop={handleAddStop} />

      <div className="ftl-designer__workspace">
        <div className="ftl-designer__map-wrap">
          <div className="ftl-designer__map-metrics">
            <span className="ftl-mono">
              {stops.length} {stops.length === 1 ? 'punto' : 'puntos'}
              {isLoop && stops.length >= 2 ? ' · Circuito cerrado' : ''}
            </span>
            <strong className="ftl-mono">
              {loadingRoute
                ? 'Calculando traza vial...'
                : liveMetrics
                ? `${liveMetrics.distanceKm} km · ${liveMetrics.drivingMin} min manejo${
                    stopMinutes > 0 ? ` (+${stopMinutes} min paradas)` : ''
                  }`
                : 'Agregá al menos 2 puntos en el mapa'}
            </strong>
          </div>

          <div className="ftl-designer__map-canvas">
            {mapsEnabled ? (
              <GoogleMap
                mapId="DEMO_MAP_ID"
                defaultCenter={BARILOCHE_CENTER}
                defaultZoom={12}
                gestureHandling="greedy"
                streetViewControl={false}
                mapTypeControl={false}
                onClick={handleMapClick}
                internalUsageAttributionIds={[
                  'gmp_mcp_codeassist_v1_aistudio',
                  'gmp_git_agentskills_v1',
                ]}
                style={{ width: '100%', height: '100%' }}
              >
                <DesignerRouteLayer
                  stops={stops}
                  isLoop={isLoop}
                  strokeColor={strokeColor}
                  onDragStop={handleDragStop}
                  onMetrics={handleMetrics}
                  onLoading={setLoadingRoute}
                />
              </GoogleMap>
            ) : (
              <div className="ftl-map-fallback">
                <Navigation size={26} aria-hidden="true" />
                <p>Usá el buscador superior o la plantilla para cargar paradas.</p>
              </div>
            )}
          </div>
        </div>

        <div className="ftl-designer__stops-panel">
          <div className="ftl-designer__stops-top">
            <span className="ftl-field__label">Secuencia de paradas ({stops.length}/20)</span>
            <label className="ftl-checkbox ftl-designer__loop-toggle">
              <input
                type="checkbox"
                checked={isLoop}
                onChange={(e) => onIsLoopChange(e.target.checked)}
              />
              <span>Circuito cerrado (vuelve al punto 1)</span>
            </label>
          </div>

          {stops.length === 0 ? (
            <p className="ftl-empty-state">
              Todavía no hay paradas. Hacé clic en el mapa o buscá un punto de interés arriba para empezar.
            </p>
          ) : (
            <ol className="ftl-designer__stop-list">
              {stops.map((st, idx) => (
                <li key={st.id} className="ftl-designer__stop-item">
                  <span
                    className={`ftl-designer__stop-badge${
                      idx === 0
                        ? ' ftl-designer__stop-badge--start'
                        : !isLoop && idx === stops.length - 1
                        ? ' ftl-designer__stop-badge--end'
                        : ''
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="ftl-designer__stop-body">
                    <input
                      type="text"
                      className="ftl-input ftl-input--sm"
                      value={st.label}
                      onChange={(e) => handleRenameStop(idx, e.target.value)}
                      maxLength={80}
                      aria-label={`Nombre parada ${idx + 1}`}
                    />
                    <span className="ftl-designer__stop-coords ftl-mono">
                      {st.lat.toFixed(4)}, {st.lng.toFixed(4)}
                    </span>
                  </div>
                  <div className="ftl-designer__stop-controls">
                    <button
                      type="button"
                      className="ftl-icon-btn"
                      onClick={() => handleMoveStop(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Subir parada"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="ftl-icon-btn"
                      onClick={() => handleMoveStop(idx, 1)}
                      disabled={idx === stops.length - 1}
                      aria-label="Bajar parada"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      className="ftl-icon-btn ftl-icon-btn--danger"
                      onClick={() => handleDeleteStop(idx)}
                      aria-label="Quitar parada"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </li>
              ))}
              {isLoop && stops.length >= 2 && (
                <li className="ftl-designer__stop-item ftl-designer__stop-item--loop-return">
                  <span className="ftl-designer__stop-badge ftl-designer__stop-badge--start">↺</span>
                  <div className="ftl-designer__stop-body">
                    <strong>Regreso automático al punto 1</strong>
                    <span className="ftl-meta-line">{stops[0].label}</span>
                  </div>
                </li>
              )}
            </ol>
          )}
        </div>
      </div>
    </div>
  );

  if (!MAPS_API_KEY) {
    return innerContent;
  }

  return (
    <APIProvider apiKey={MAPS_API_KEY} language="es" region="AR">
      {innerContent}
    </APIProvider>
  );
};
