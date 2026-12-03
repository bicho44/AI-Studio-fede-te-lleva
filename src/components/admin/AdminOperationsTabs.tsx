import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Edit3,
  Moon,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { useApp } from '../../context/AppContext';
import { db, handleFirestoreError, OperationType, PRIMARY_ADMIN_EMAIL } from '../../firebase';
import {
  CIRCUITO_CHICO_STOPS,
  DEFAULT_NIGHT_TARIFF,
  DEFAULT_TRIP_EXTRAS,
} from '../../data/defaults';
import { buildSiteContentPayload } from '../../utils/siteContentPayload';
import { formatArs, formatHourLabel } from '../../utils/themeAndSeo';
import { HelpTip } from '../HelpTip';
import { MediaPickerField } from './MediaPickerField';
import { AdminRouteDesignerMap } from './AdminRouteDesignerMap';
import type {
  Booking,
  BookingStatus,
  FeaturedRoute,
  LangCode,
  NightTariffConfig,
  Review,
  ReviewStatus,
  RouteWaypoint,
  ServiceCategory,
  ServiceTier,
  TripExtraConfig,
  UserProfile,
  VehicleTierKey,
} from '../../types';

const emptyLoc = () => ({ es: '', pt: '', en: '' });
const HOURS_24 = Array.from({ length: 24 }, (_, idx) => idx);

/* ==========================================================================
   1. Servicios y Flota (List-First + Dedicated Editor)
   ========================================================================== */

export const AdminServicesTab: React.FC = () => {
  const { services, siteContent } = useApp();
  const [mode, setMode] = useState<'list' | 'editor'>('list');
  const [nightForm, setNightForm] = useState<NightTariffConfig>(
    () => siteContent.nightTariff ?? DEFAULT_NIGHT_TARIFF
  );
  const [savingNight, setSavingNight] = useState(false);
  const [savedNight, setSavedNight] = useState(false);

  const [extrasForm, setExtrasForm] = useState<TripExtraConfig[]>(
    () => siteContent.tripExtras ?? DEFAULT_TRIP_EXTRAS
  );
  const [extrasLang, setExtrasLang] = useState<LangCode>('es');
  const [savingExtras, setSavingExtras] = useState(false);
  const [savedExtras, setSavedExtras] = useState(false);

  useEffect(() => {
    setNightForm(siteContent.nightTariff ?? DEFAULT_NIGHT_TARIFF);
  }, [siteContent.nightTariff]);

  useEffect(() => {
    setExtrasForm(siteContent.tripExtras ?? DEFAULT_TRIP_EXTRAS);
  }, [siteContent.tripExtras]);

  const toggleNightCategory = (cat: ServiceCategory) => {
    setNightForm((prev) => {
      const exists = prev.applyCategories.includes(cat);
      const next = exists
        ? prev.applyCategories.filter((c) => c !== cat)
        : [...prev.applyCategories, cat];
      return { ...prev, applyCategories: next };
    });
  };

  const handleAddExtra = () => {
    if (extrasForm.length >= 15) return;
    const suffix = Date.now().toString(36).slice(-5);
    setExtrasForm((prev) => [
      ...prev,
      {
        id: `ext_${suffix}`,
        label: { es: 'Nuevo adicional', pt: 'Novo adicional', en: 'New extra' },
        priceArs: 3000,
        active: true,
      },
    ]);
  };

  const handleSaveTripExtras = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingExtras(true);
    setSavedExtras(false);
    try {
      const cleanExtras: TripExtraConfig[] = extrasForm
        .filter((ex) => ex.label.es.trim().length > 0)
        .slice(0, 15)
        .map((ex, idx) => ({
          id: /^[a-zA-Z0-9_-]{1,64}$/.test(ex.id) ? ex.id : `ext_${idx + 1}`,
          label: {
            es: ex.label.es.trim().slice(0, 80),
            pt: (ex.label.pt.trim() || ex.label.es.trim()).slice(0, 80),
            en: (ex.label.en.trim() || ex.label.es.trim()).slice(0, 80),
          },
          priceArs: Math.max(0, Math.min(1000000, Math.round(Number(ex.priceArs) || 0))),
          active: Boolean(ex.active),
        }));

      await setDoc(
        doc(db, 'siteContent', 'main'),
        buildSiteContentPayload(siteContent, { tripExtras: cleanExtras })
      );
      setSavedExtras(true);
      window.setTimeout(() => setSavedExtras(false), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteContent/main');
    } finally {
      setSavingExtras(false);
    }
  };

  const handleSaveNightTariff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingNight(true);
    setSavedNight(false);
    try {
      const cleanNight: NightTariffConfig = {
        enabled: Boolean(nightForm.enabled),
        startHour: Math.max(0, Math.min(23, Math.floor(Number(nightForm.startHour) || 0))),
        endHour: Math.max(0, Math.min(23, Math.floor(Number(nightForm.endHour) || 0))),
        surchargePercent: Math.max(0, Math.min(150, Math.round(Number(nightForm.surchargePercent) || 0))),
        applyCategories: nightForm.applyCategories.slice(0, 3),
      };
      await setDoc(
        doc(db, 'siteContent', 'main'),
        buildSiteContentPayload(siteContent, { nightTariff: cleanNight })
      );
      setSavedNight(true);
      window.setTimeout(() => setSavedNight(false), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'siteContent/main');
    } finally {
      setSavingNight(false);
    }
  };
  const [editLang, setEditLang] = useState<LangCode>('es');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<ServiceCategory>('urban');
  const [vehicleTier, setVehicleTier] = useState<VehicleTierKey>('standard');
  const [name, setName] = useState(emptyLoc());
  const [description, setDescription] = useState(emptyLoc());
  const [baseFareArs, setBaseFareArs] = useState(4500);
  const [perKmArs, setPerKmArs] = useState(1200);
  const [perMinArs, setPerMinArs] = useState(180);
  const [maxPassengers, setMaxPassengers] = useState(4);
  const [maxLuggage, setMaxLuggage] = useState(3);
  const [imageUrl, setImageUrl] = useState('');
  const [imageMediaId, setImageMediaId] = useState('');
  const [active, setActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(1);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setCategory('urban');
    setVehicleTier('standard');
    setName(emptyLoc());
    setDescription(emptyLoc());
    setBaseFareArs(4500);
    setPerKmArs(1200);
    setPerMinArs(180);
    setMaxPassengers(4);
    setMaxLuggage(3);
    setImageUrl('');
    setImageMediaId('');
    setActive(true);
    setSortOrder(services.length + 1);
    setEditLang('es');
    setMode('editor');
  };

  const openEdit = (s: ServiceTier) => {
    setEditingId(s.id);
    setCategory(s.category);
    setVehicleTier(s.vehicleTier);
    setName({ ...s.name });
    setDescription({ ...s.description });
    setBaseFareArs(s.baseFareArs);
    setPerKmArs(s.perKmArs);
    setPerMinArs(s.perMinArs);
    setMaxPassengers(s.maxPassengers);
    setMaxLuggage(s.maxLuggage);
    setImageUrl(s.imageUrl);
    setImageMediaId(s.imageMediaId);
    setActive(s.active);
    setSortOrder(s.sortOrder);
    setEditLang('es');
    setMode('editor');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.es.trim()) return;
    setSaving(true);
    try {
      const payload = {
        category,
        vehicleTier,
        name: {
          es: name.es.trim().slice(0, 100),
          pt: (name.pt.trim() || name.es.trim()).slice(0, 100),
          en: (name.en.trim() || name.es.trim()).slice(0, 100),
        },
        description: {
          es: description.es.trim().slice(0, 320),
          pt: (description.pt.trim() || description.es.trim()).slice(0, 320),
          en: (description.en.trim() || description.es.trim()).slice(0, 320),
        },
        baseFareArs: Math.max(0, Number(baseFareArs) || 0),
        perKmArs: Math.max(0, Number(perKmArs) || 0),
        perMinArs: Math.max(0, Number(perMinArs) || 0),
        maxPassengers: Math.max(1, Number(maxPassengers) || 1),
        maxLuggage: Math.max(0, Number(maxLuggage) || 0),
        imageUrl: imageUrl.trim().slice(0, 500),
        imageMediaId: imageMediaId.slice(0, 128),
        active,
        sortOrder: Math.max(0, Number(sortOrder) || 0),
        updatedAt: serverTimestamp(),
      };
      const id = editingId || `srv_${Date.now().toString(36)}`;
      await setDoc(doc(db, 'services', id), payload);
      setMode('list');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'services');
    } finally {
      setSaving(false);
    }
  };

  if (mode === 'editor') {
    return (
      <form onSubmit={handleSave} className="ftl-bo-view">
        <div className="ftl-bo-view__header">
          <div className="ftl-bo-view__title-group">
            <button
              type="button"
              className="ftl-button ftl-button--ghost ftl-button--sm"
              onClick={() => setMode('list')}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Volver a Servicios</span>
            </button>
            <h2 className="ftl-bo-view__title">
              {editingId ? `Editando: ${name.es}` : 'Nuevo servicio / categoría de flota'}
            </h2>
          </div>

          <div className="ftl-bo-view__actions">
            <div className="ftl-segmented">
              {(['es', 'pt', 'en'] as LangCode[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`ftl-segmented__btn${editLang === c ? ' ftl-segmented__btn--active' : ''}`}
                  onClick={() => setEditLang(c)}
                >
                  {c.toUpperCase()}
                </button>
              ))}
            </div>
            <button type="submit" className="ftl-button ftl-button--primary ftl-button--sm" disabled={saving}>
              {saving ? 'Guardando...' : editingId ? 'Guardar servicio' : 'Crear servicio'}
            </button>
          </div>
        </div>

        <div className="ftl-bo-studio">
          <div className="ftl-bo-studio__main">
            <div className="ftl-bo-surface ftl-bo-surface--padded">
              <div className="ftl-form-row ftl-form-row--3">
                <div className="ftl-field">
                  <label className="ftl-field__label">Nombre ({editLang.toUpperCase()})</label>
                  <input
                    type="text"
                    className="ftl-input"
                    value={name[editLang]}
                    onChange={(e) => setName((prev) => ({ ...prev, [editLang]: e.target.value }))}
                    required={editLang === 'es'}
                  />
                </div>
                <div className="ftl-field">
                  <label className="ftl-field__label">Categoría</label>
                  <select
                    className="ftl-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                  >
                    <option value="urban">Urbano</option>
                    <option value="airport">Aeropuerto BRC</option>
                    <option value="excursion">Excursión / Catedral</option>
                  </select>
                </div>
                <div className="ftl-field">
                  <label className="ftl-field__label">Nivel de vehículo</label>
                  <select
                    className="ftl-input"
                    value={vehicleTier}
                    onChange={(e) => setVehicleTier(e.target.value as VehicleTierKey)}
                  >
                    <option value="standard">Estándar</option>
                    <option value="suv4x4">Confort / SUV 4x4</option>
                    <option value="van">Van Turística</option>
                  </select>
                </div>
              </div>

              <div className="ftl-field">
                <label className="ftl-field__label">Descripción ({editLang.toUpperCase()})</label>
                <textarea
                  rows={3}
                  className="ftl-input"
                  value={description[editLang]}
                  onChange={(e) => setDescription((prev) => ({ ...prev, [editLang]: e.target.value }))}
                  maxLength={320}
                />
              </div>

              <div className="ftl-form-row ftl-form-row--3">
                <div className="ftl-field">
                  <label className="ftl-field__label">
                    Tarifa base (ARS)
                    <HelpTip text="Monto inicial de bajada de bandera antes de sumar km y minutos." />
                  </label>
                  <input
                    type="number"
                    className="ftl-input ftl-mono"
                    value={baseFareArs}
                    min={0}
                    onChange={(e) => setBaseFareArs(Number(e.target.value))}
                  />
                </div>
                <div className="ftl-field">
                  <label className="ftl-field__label">Valor por km (ARS)</label>
                  <input
                    type="number"
                    className="ftl-input ftl-mono"
                    value={perKmArs}
                    min={0}
                    onChange={(e) => setPerKmArs(Number(e.target.value))}
                  />
                </div>
                <div className="ftl-field">
                  <label className="ftl-field__label">Valor por min (ARS)</label>
                  <input
                    type="number"
                    className="ftl-input ftl-mono"
                    value={perMinArs}
                    min={0}
                    onChange={(e) => setPerMinArs(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="ftl-form-row ftl-form-row--3">
                <div className="ftl-field">
                  <label className="ftl-field__label">Máx. pasajeros</label>
                  <input
                    type="number"
                    className="ftl-input ftl-mono"
                    value={maxPassengers}
                    min={1}
                    max={24}
                    onChange={(e) => setMaxPassengers(Number(e.target.value))}
                  />
                </div>
                <div className="ftl-field">
                  <label className="ftl-field__label">Máx. valijas</label>
                  <input
                    type="number"
                    className="ftl-input ftl-mono"
                    value={maxLuggage}
                    min={0}
                    max={30}
                    onChange={(e) => setMaxLuggage(Number(e.target.value))}
                  />
                </div>
                <div className="ftl-field">
                  <label className="ftl-field__label">Orden</label>
                  <input
                    type="number"
                    className="ftl-input ftl-mono"
                    value={sortOrder}
                    min={0}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                  />
                </div>
              </div>
            </div>
          </div>

          <aside className="ftl-bo-studio__aside">
            <div className="ftl-bo-surface ftl-bo-surface--padded">
              <h3 className="ftl-bo-aside-title">Visibilidad e Imagen</h3>
              <label className="ftl-checkbox">
                <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
                <span>Activo en cotizador y grilla</span>
              </label>

              <MediaPickerField
                label="Foto del servicio (WebP)"
                helpText="Imagen mostrada en la grilla de servicios de la portada."
                mediaId={imageMediaId}
                imageUrl={imageUrl}
                defaultAspect="4:3"
                defaultMaxWidth={960}
                onChange={({ mediaId, imageUrl: url }) => {
                  setImageMediaId(mediaId);
                  setImageUrl(url);
                }}
              />
            </div>
          </aside>
        </div>
      </form>
    );
  }

  return (
    <div className="ftl-bo-view">
      <div className="ftl-bo-view__header">
        <div>
          <h2 className="ftl-bo-view__title">Servicios y Flota</h2>
          <p className="ftl-bo-view__subtitle">
            {services.length} servicio(s) con fórmulas tarifarias ARS para el cotizador en vivo.
          </p>
        </div>
        <button
          type="button"
          className="ftl-button ftl-button--primary ftl-button--sm"
          onClick={openCreate}
        >
          <Plus size={15} aria-hidden="true" />
          <span>Nuevo servicio</span>
        </button>
      </div>

      <form onSubmit={handleSaveNightTariff} className="ftl-bo-surface ftl-bo-surface--padded ftl-night-card">
        <div className="ftl-admin-panel__block-head">
          <div>
            <h3>
              <Moon size={16} aria-hidden="true" />
              <span>Tarifa Nocturna automática</span>
              <HelpTip text="Cuando el horario de retiro (en vivo según hora de Bariloche o fecha/hora programada) cae dentro de esta franja, el cotizador suma automáticamente el recargo porcentual." />
            </h3>
            <p className="ftl-meta-line">
              {nightForm.enabled
                ? `Activa de ${formatHourLabel(nightForm.startHour)} a ${formatHourLabel(nightForm.endHour)} (+${nightForm.surchargePercent}%)`
                : 'Desactivada — se aplica la tarifa normal las 24 hs'}
            </p>
          </div>
          <div className="ftl-bo-view__actions">
            {savedNight && (
              <span className="ftl-inline-status ftl-inline-status--success" role="status">
                <Check size={14} aria-hidden="true" /> Guardado
              </span>
            )}
            <button
              type="submit"
              className="ftl-button ftl-button--secondary ftl-button--sm"
              disabled={savingNight}
            >
              {savingNight ? 'Guardando...' : 'Guardar tarifa nocturna'}
            </button>
          </div>
        </div>

        <div className="ftl-night-card__grid">
          <label className="ftl-checkbox ftl-night-card__toggle">
            <input
              type="checkbox"
              checked={nightForm.enabled}
              onChange={(e) => setNightForm((prev) => ({ ...prev, enabled: e.target.checked }))}
            />
            <span>Aplicar recargo nocturno</span>
          </label>

          <div className="ftl-field">
            <label className="ftl-field__label" htmlFor="nt-start">Desde (hora Bariloche)</label>
            <select
              id="nt-start"
              className="ftl-input ftl-mono"
              value={nightForm.startHour}
              disabled={!nightForm.enabled}
              onChange={(e) => setNightForm((prev) => ({ ...prev, startHour: Number(e.target.value) }))}
            >
              {HOURS_24.map((h) => (
                <option key={h} value={h}>
                  {formatHourLabel(h)} hs
                </option>
              ))}
            </select>
          </div>

          <div className="ftl-field">
            <label className="ftl-field__label" htmlFor="nt-end">Hasta (hora Bariloche)</label>
            <select
              id="nt-end"
              className="ftl-input ftl-mono"
              value={nightForm.endHour}
              disabled={!nightForm.enabled}
              onChange={(e) => setNightForm((prev) => ({ ...prev, endHour: Number(e.target.value) }))}
            >
              {HOURS_24.map((h) => (
                <option key={h} value={h}>
                  {formatHourLabel(h)} hs
                </option>
              ))}
            </select>
          </div>

          <div className="ftl-field">
            <label className="ftl-field__label" htmlFor="nt-pct">Recargo (%)</label>
            <input
              id="nt-pct"
              type="number"
              className="ftl-input ftl-mono"
              min={0}
              max={150}
              value={nightForm.surchargePercent}
              disabled={!nightForm.enabled}
              onChange={(e) =>
                setNightForm((prev) => ({ ...prev, surchargePercent: Number(e.target.value) }))
              }
            />
          </div>
        </div>

        <div className="ftl-night-card__cats">
          <span className="ftl-field__label">Categorías alcanzadas:</span>
          <div className="ftl-checkbox-list ftl-checkbox-list--row">
            {(
              [
                ['urban', 'Viaje urbano'],
                ['airport', 'Aeropuerto BRC'],
                ['excursion', 'Excursiones y circuitos'],
              ] as [ServiceCategory, string][]
            ).map(([cat, label]) => (
              <label key={cat} className="ftl-checkbox">
                <input
                  type="checkbox"
                  checked={nightForm.applyCategories.includes(cat)}
                  disabled={!nightForm.enabled}
                  onChange={() => toggleNightCategory(cat)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      </form>

      <form onSubmit={handleSaveTripExtras} className="ftl-bo-surface ftl-bo-surface--padded ftl-extras-card">
        <div className="ftl-admin-panel__block-head">
          <div>
            <h3>
              <span>Adicionales del viaje (cotizador)</span>
              <HelpTip text="Opciones con tilde que ve el pasajero en el cotizador (ej. porta-esquís, silla infantil, espera de vuelo). Podés editar texto, precio en ARS, ocultarlos o sumar nuevos." />
            </h3>
            <p className="ftl-meta-line">
              {extrasForm.filter((ex) => ex.active).length} activo(s) de {extrasForm.length} configurado(s).
            </p>
          </div>
          <div className="ftl-bo-view__actions">
            <div className="ftl-segmented">
              {(['es', 'pt', 'en'] as LangCode[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`ftl-segmented__btn${extrasLang === c ? ' ftl-segmented__btn--active' : ''}`}
                  onClick={() => setExtrasLang(c)}
                >
                  {c.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="ftl-button ftl-button--ghost ftl-button--sm"
              onClick={handleAddExtra}
              disabled={extrasForm.length >= 15}
            >
              <Plus size={14} aria-hidden="true" />
              <span>Agregar adicional</span>
            </button>
            {savedExtras && (
              <span className="ftl-inline-status ftl-inline-status--success" role="status">
                <Check size={14} aria-hidden="true" /> Guardado
              </span>
            )}
            <button
              type="submit"
              className="ftl-button ftl-button--secondary ftl-button--sm"
              disabled={savingExtras}
            >
              {savingExtras ? 'Guardando...' : 'Guardar adicionales'}
            </button>
          </div>
        </div>

        {extrasForm.length === 0 ? (
          <p className="ftl-empty-state">
            No hay adicionales configurados. El bloque de opciones no se mostrará en el cotizador hasta que agregues uno.
          </p>
        ) : (
          <div className="ftl-extras-card__list">
            {extrasForm.map((ex, idx) => (
              <div key={ex.id} className="ftl-extras-card__row">
                <div className="ftl-field">
                  <label className="ftl-field__label" htmlFor={`ext-lbl-${idx}`}>
                    Etiqueta ({extrasLang.toUpperCase()})
                  </label>
                  <input
                    id={`ext-lbl-${idx}`}
                    type="text"
                    className="ftl-input ftl-input--sm"
                    value={ex.label[extrasLang]}
                    maxLength={80}
                    required={extrasLang === 'es'}
                    onChange={(e) => {
                      const val = e.target.value;
                      setExtrasForm((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, label: { ...item.label, [extrasLang]: val } }
                            : item
                        )
                      );
                    }}
                  />
                </div>

                <div className="ftl-field">
                  <label className="ftl-field__label" htmlFor={`ext-ars-${idx}`}>
                    Precio (ARS)
                  </label>
                  <input
                    id={`ext-ars-${idx}`}
                    type="number"
                    min={0}
                    max={1000000}
                    className="ftl-input ftl-input--sm ftl-mono"
                    value={ex.priceArs}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setExtrasForm((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, priceArs: val } : item))
                      );
                    }}
                  />
                </div>

                <label className="ftl-checkbox ftl-extras-card__active">
                  <input
                    type="checkbox"
                    checked={ex.active}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setExtrasForm((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, active: checked } : item))
                      );
                    }}
                  />
                  <span>Visible</span>
                </label>

                <button
                  type="button"
                  className="ftl-icon-btn ftl-icon-btn--danger"
                  aria-label="Eliminar adicional"
                  onClick={() =>
                    setExtrasForm((prev) => prev.filter((_, i) => i !== idx))
                  }
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </form>

      <div className="ftl-bo-surface">
        <div className="ftl-admin-table-wrap">
          <table className="ftl-table">
            <thead>
              <tr>
                <th>Servicio</th>
                <th>Categoría</th>
                <th>Base / km / min</th>
                <th>Capacidad</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {services.map((srv) => (
                <tr key={srv.id}>
                  <td>
                    <strong>{srv.name.es}</strong>
                  </td>
                  <td>
                    {srv.category} · {srv.vehicleTier}
                  </td>
                  <td className="ftl-mono">
                    {formatArs(srv.baseFareArs)} / {formatArs(srv.perKmArs)} / {formatArs(srv.perMinArs)}
                  </td>
                  <td className="ftl-mono">
                    {srv.maxPassengers}p · {srv.maxLuggage}v
                  </td>
                  <td>
                    <span className={`ftl-status ftl-status--${srv.active ? 'confirmed' : 'cancelled'}`}>
                      {srv.active ? 'Activo' : 'Oculto'}
                    </span>
                  </td>
                  <td>
                    <div className="ftl-table-actions">
                      <button
                        type="button"
                        className="ftl-button ftl-button--ghost ftl-button--sm"
                        onClick={() => openEdit(srv)}
                      >
                        <Edit3 size={14} aria-hidden="true" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        className="ftl-icon-btn ftl-icon-btn--danger"
                        onClick={() => void deleteDoc(doc(db, 'services', srv.id))}
                        aria-label="Eliminar"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   2. Rutas Destacadas y Excursiones (List-First + Dedicated Editor)
   ========================================================================== */

export const AdminRoutesTab: React.FC = () => {
  const { routes, siteContent } = useApp();
  const [mode, setMode] = useState<'list' | 'editor'>('list');
  const [editLang, setEditLang] = useState<LangCode>('es');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<ServiceCategory>('excursion');
  const [title, setTitle] = useState(emptyLoc());
  const [description, setDescription] = useState(emptyLoc());
  const [stops, setStops] = useState<RouteWaypoint[]>([]);
  const [isLoop, setIsLoop] = useState(false);
  const [stopMinutes, setStopMinutes] = useState(0);
  const [estimatedKm, setEstimatedKm] = useState(0);
  const [fixedFareArs, setFixedFareArs] = useState(0);
  const [estimatedMin, setEstimatedMin] = useState(30);
  const [imageUrl, setImageUrl] = useState('');
  const [imageMediaId, setImageMediaId] = useState('');
  const [active, setActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(1);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setCategory('excursion');
    setTitle(emptyLoc());
    setDescription(emptyLoc());
    setStops([
      {
        id: 'st-origin',
        label: 'Centro Cívico',
        address: 'Centro Cívico, San Carlos de Bariloche',
        lat: -41.13347,
        lng: -71.31028,
      },
      {
        id: 'st-dest',
        label: 'Base Cerro Catedral',
        address: 'Base Cerro Catedral, Villa Catedral, Bariloche',
        lat: -41.16422,
        lng: -71.44048,
      },
    ]);
    setIsLoop(false);
    setStopMinutes(0);
    setEstimatedKm(19);
    setFixedFareArs(0);
    setEstimatedMin(30);
    setImageUrl('');
    setImageMediaId('');
    setActive(true);
    setSortOrder(routes.length + 1);
    setEditLang('es');
    setErrorMsg(null);
    setMode('editor');
  };

  const openEdit = (rt: FeaturedRoute) => {
    setEditingId(rt.id);
    setCategory(rt.category);
    setTitle({ ...rt.title });
    setDescription({ ...rt.description });
    const builtStops: RouteWaypoint[] = [
      {
        id: 'st-origin',
        label: rt.originName.split(',')[0].trim() || rt.originName,
        address: rt.originName,
        lat: rt.originLat,
        lng: rt.originLng,
      },
      ...(rt.waypoints || []).map((wp, idx) => ({
        id: wp.id || `wp_${idx}`,
        label: wp.label || wp.address.split(',')[0].trim(),
        address: wp.address,
        lat: wp.lat,
        lng: wp.lng,
      })),
    ];
    if (!rt.isLoop) {
      builtStops.push({
        id: 'st-dest',
        label: rt.destinationName.split(',')[0].trim() || rt.destinationName,
        address: rt.destinationName,
        lat: rt.destinationLat,
        lng: rt.destinationLng,
      });
    }
    setStops(builtStops);
    setIsLoop(Boolean(rt.isLoop));
    setStopMinutes(rt.stopMinutes ?? 0);
    setEstimatedKm(rt.estimatedKm ?? 0);
    setFixedFareArs(rt.fixedFareArs);
    setEstimatedMin(rt.estimatedMin);
    setImageUrl(rt.imageUrl);
    setImageMediaId(rt.imageMediaId);
    setActive(rt.active);
    setSortOrder(rt.sortOrder);
    setEditLang('es');
    setErrorMsg(null);
    setMode('editor');
  };

  const handleLoadCircuitoChicoTemplate = useCallback(() => {
    setCategory('excursion');
    setStops(CIRCUITO_CHICO_STOPS.map((s) => ({ ...s })));
    setIsLoop(true);
    setStopMinutes(60);
    setEstimatedKm(42);
    setEstimatedMin(150);
    if (!title.es.trim()) {
      setTitle({
        es: 'Circuito Chico completo (~42 km)',
        pt: 'Circuito Chico completo (~42 km)',
        en: 'Full Circuito Chico Scenic Loop (~42 km)',
      });
    }
    if (!description.es.trim()) {
      setDescription({
        es: 'Vuelta circular desde Km 17 Av. Bustillo pasando por Puente Lago Moreno, Punto Panorámico, Cervecería Patagonia, Bahía López, Arroyo La Angostura, Villa Tacul, Hotel Llao Llao, Capilla San Eduardo y Cerro Campanario.',
        pt: 'Roteiro circular desde o Km 17 da Av. Bustillo passando por Ponte Lago Moreno, Ponto Panorâmico, Cervejaria Patagonia, Bahía López, Arroyo La Angostura, Villa Tacul, Hotel Llao Llao e Capela San Eduardo.',
        en: 'Full scenic loop from Bustillo Km 17 through Lake Moreno Bridge, Panoramic Point, Patagonia Brewery, Bahia Lopez, La Angostura, Villa Tacul, Hotel Llao Llao, and San Eduardo Chapel.',
      });
    }
  }, [title.es, description.es]);

  const handleMetricsComputed = useCallback(
    (m: { distanceKm: number; drivingMin: number; source: 'routes_api' | 'estimated' }) => {
      setEstimatedKm(Math.round(m.distanceKm * 10) / 10);
      setEstimatedMin(Math.max(5, Math.round(m.drivingMin + stopMinutes)));
    },
    [stopMinutes]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!title.es.trim()) {
      setErrorMsg('Completá el título de la ruta en español.');
      return;
    }
    if (stops.length < 2) {
      setErrorMsg('Agregá al menos 2 puntos en el mapa para guardar la ruta o circuito.');
      return;
    }
    setSaving(true);
    try {
      const originStop = stops[0];
      const destStop = isLoop ? stops[0] : stops[stops.length - 1];
      const intermediateStops: RouteWaypoint[] = (isLoop ? stops.slice(1) : stops.slice(1, -1))
        .slice(0, 18)
        .map((wp, idx) => ({
          id: (wp.id || `wp_${idx + 1}`).slice(0, 48),
          label: (wp.label || `Parada ${idx + 2}`).trim().slice(0, 80),
          address: (wp.address || wp.label || `Parada ${idx + 2}`).trim().slice(0, 180),
          lat: Number(wp.lat),
          lng: Number(wp.lng),
        }));

      const id = editingId || `rt_${Date.now().toString(36)}`;
      await setDoc(doc(db, 'routes', id), {
        category,
        title: {
          es: title.es.trim().slice(0, 120),
          pt: (title.pt.trim() || title.es.trim()).slice(0, 120),
          en: (title.en.trim() || title.es.trim()).slice(0, 120),
        },
        description: {
          es: description.es.trim().slice(0, 360),
          pt: (description.pt.trim() || description.es.trim()).slice(0, 360),
          en: (description.en.trim() || description.es.trim()).slice(0, 360),
        },
        originName: (originStop.address || originStop.label).trim().slice(0, 160),
        originLat: Number(originStop.lat),
        originLng: Number(originStop.lng),
        destinationName: (destStop.address || destStop.label).trim().slice(0, 160),
        destinationLat: Number(destStop.lat),
        destinationLng: Number(destStop.lng),
        waypoints: intermediateStops,
        isLoop,
        stopMinutes: Math.max(0, Math.min(720, Math.round(Number(stopMinutes) || 0))),
        estimatedKm: Math.max(0, Math.min(2000, Number(estimatedKm) || 0)),
        fixedFareArs: Math.max(0, Number(fixedFareArs) || 0),
        estimatedMin: Math.max(1, Math.min(1440, Math.round(Number(estimatedMin) || 15))),
        imageUrl: imageUrl.trim().slice(0, 500),
        imageMediaId: imageMediaId.slice(0, 128),
        active,
        sortOrder: Math.max(0, Number(sortOrder) || 0),
        updatedAt: serverTimestamp(),
      });
      setMode('list');
    } catch (error) {
      setErrorMsg('No se pudo guardar la ruta. Verificá los campos e intentá nuevamente.');
      handleFirestoreError(error, OperationType.WRITE, 'routes');
    } finally {
      setSaving(false);
    }
  };

  if (mode === 'editor') {
    return (
      <form onSubmit={handleSave} className="ftl-bo-view">
        <div className="ftl-bo-view__header">
          <div className="ftl-bo-view__title-group">
            <button
              type="button"
              className="ftl-button ftl-button--ghost ftl-button--sm"
              onClick={() => setMode('list')}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Volver a Rutas</span>
            </button>
            <h2 className="ftl-bo-view__title">
              {editingId ? `Editando: ${title.es}` : 'Nueva ruta o circuito turístico'}
            </h2>
          </div>

          <div className="ftl-bo-view__actions">
            <div className="ftl-segmented">
              {(['es', 'pt', 'en'] as LangCode[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`ftl-segmented__btn${editLang === c ? ' ftl-segmented__btn--active' : ''}`}
                  onClick={() => setEditLang(c)}
                >
                  {c.toUpperCase()}
                </button>
              ))}
            </div>
            <button type="submit" className="ftl-button ftl-button--primary ftl-button--sm" disabled={saving}>
              {saving ? 'Guardando...' : editingId ? 'Guardar recorrido' : 'Crear recorrido'}
            </button>
          </div>
        </div>

        {errorMsg && (
          <p className="ftl-form-error" role="alert">
            {errorMsg}
          </p>
        )}

        <div className="ftl-bo-studio">
          <div className="ftl-bo-studio__main">
            <div className="ftl-bo-surface ftl-bo-surface--padded">
              <div className="ftl-form-row ftl-form-row--3">
                <div className="ftl-field">
                  <label className="ftl-field__label">Título ({editLang.toUpperCase()})</label>
                  <input
                    type="text"
                    className="ftl-input"
                    value={title[editLang]}
                    onChange={(e) => setTitle((prev) => ({ ...prev, [editLang]: e.target.value }))}
                    placeholder="Ej. Circuito Chico completo"
                    required={editLang === 'es'}
                  />
                </div>
                <div className="ftl-field">
                  <label className="ftl-field__label">Categoría</label>
                  <select
                    className="ftl-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                  >
                    <option value="urban">Urbano</option>
                    <option value="airport">Aeropuerto BRC</option>
                    <option value="excursion">Excursión / Circuito</option>
                  </select>
                </div>
                <div className="ftl-field">
                  <label className="ftl-field__label">
                    Tarifa fija ARS (0 = dinámica)
                    <HelpTip text="Si dejás 0, el cotizador calcula automáticamente el valor según los kilómetros y minutos reales de todo el circuito + tarifa nocturna si aplica." />
                  </label>
                  <input
                    type="number"
                    className="ftl-input ftl-mono"
                    value={fixedFareArs}
                    min={0}
                    onChange={(e) => setFixedFareArs(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="ftl-field">
                <label className="ftl-field__label">Descripción ({editLang.toUpperCase()})</label>
                <textarea
                  rows={2}
                  className="ftl-input"
                  value={description[editLang]}
                  onChange={(e) => setDescription((prev) => ({ ...prev, [editLang]: e.target.value }))}
                  maxLength={360}
                />
              </div>
            </div>

            <div className="ftl-bo-surface ftl-bo-surface--padded">
              <AdminRouteDesignerMap
                stops={stops}
                isLoop={isLoop}
                stopMinutes={stopMinutes}
                strokeColor={siteContent.theme.primaryHex}
                onStopsChange={setStops}
                onIsLoopChange={setIsLoop}
                onMetricsComputed={handleMetricsComputed}
                onLoadCircuitoChicoTemplate={handleLoadCircuitoChicoTemplate}
              />
            </div>
          </div>

          <aside className="ftl-bo-studio__aside">
            <div className="ftl-bo-surface ftl-bo-surface--padded">
              <h3 className="ftl-bo-aside-title">Métricas e Imagen</h3>
              <div className="ftl-form-row">
                <div className="ftl-field">
                  <label className="ftl-field__label">
                    Km totales
                    <HelpTip text="Se completa automáticamente al trazar los puntos en el mapa." />
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    className="ftl-input ftl-mono"
                    value={estimatedKm}
                    min={0}
                    onChange={(e) => setEstimatedKm(Number(e.target.value))}
                  />
                </div>
                <div className="ftl-field">
                  <label className="ftl-field__label">
                    Paradas (min)
                    <HelpTip text="Minutos estimados de espera en miradores o paradas panorámicas (se suman a la duración total)." />
                  </label>
                  <input
                    type="number"
                    className="ftl-input ftl-mono"
                    value={stopMinutes}
                    min={0}
                    max={720}
                    onChange={(e) => setStopMinutes(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="ftl-form-row">
                <div className="ftl-field">
                  <label className="ftl-field__label">Duración total (min)</label>
                  <input
                    type="number"
                    className="ftl-input ftl-mono"
                    value={estimatedMin}
                    min={1}
                    max={1440}
                    onChange={(e) => setEstimatedMin(Number(e.target.value))}
                  />
                </div>
                <div className="ftl-field">
                  <label className="ftl-field__label">Orden</label>
                  <input
                    type="number"
                    className="ftl-input ftl-mono"
                    value={sortOrder}
                    min={0}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                  />
                </div>
              </div>

              <label className="ftl-checkbox">
                <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
                <span>Visible en la portada y cotizador</span>
              </label>

              <MediaPickerField
                label="Foto de la ruta (WebP)"
                helpText="Fotografía 4:3 para la tarjeta de ruta o circuito."
                mediaId={imageMediaId}
                imageUrl={imageUrl}
                defaultAspect="4:3"
                defaultMaxWidth={960}
                onChange={({ mediaId, imageUrl: url }) => {
                  setImageMediaId(mediaId);
                  setImageUrl(url);
                }}
              />
            </div>
          </aside>
        </div>
      </form>
    );
  }

  return (
    <div className="ftl-bo-view">
      <div className="ftl-bo-view__header">
        <div>
          <h2 className="ftl-bo-view__title">Rutas y Circuitos Turísticos</h2>
          <p className="ftl-bo-view__subtitle">
            {routes.length} recorrido(s) configurados — diseñá circuitos multi-parada haciendo clic en el mapa o buscando lugares.
          </p>
        </div>
        <button
          type="button"
          className="ftl-button ftl-button--primary ftl-button--sm"
          onClick={openCreate}
        >
          <Plus size={15} aria-hidden="true" />
          <span>Nueva ruta / circuito</span>
        </button>
      </div>

      <div className="ftl-bo-surface">
        <div className="ftl-admin-table-wrap">
          <table className="ftl-table">
            <thead>
              <tr>
                <th>Recorrido</th>
                <th>Tipo y paradas</th>
                <th>Tarifa</th>
                <th>Km / Duración</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {routes.map((rt) => {
                const wpCount = rt.waypoints?.length ?? 0;
                const isCircuit = Boolean(rt.isLoop || wpCount > 0);
                return (
                  <tr key={rt.id}>
                    <td>
                      <strong>{rt.title.es}</strong>
                      <div className="ftl-meta-line">
                        {rt.originName.split(',')[0]}
                        {rt.isLoop ? ' ↺ (vuelta circular)' : ` → ${rt.destinationName.split(',')[0]}`}
                      </div>
                    </td>
                    <td>
                      {isCircuit ? (
                        <span className="ftl-meta-accent">
                          {rt.isLoop ? 'Circuito circular' : 'Multi-parada'} · {wpCount + (rt.isLoop ? 1 : 2)} puntos
                        </span>
                      ) : (
                        <span className="ftl-meta-line">Punto a punto</span>
                      )}
                    </td>
                    <td className="ftl-mono">
                      {rt.fixedFareArs > 0 ? formatArs(rt.fixedFareArs) : 'Dinámica'}
                    </td>
                    <td className="ftl-mono">
                      {rt.estimatedKm ? `${rt.estimatedKm} km · ` : ''}
                      {rt.estimatedMin} min
                    </td>
                    <td>
                      <span className={`ftl-status ftl-status--${rt.active ? 'confirmed' : 'cancelled'}`}>
                        {rt.active ? 'Activa' : 'Oculta'}
                      </span>
                    </td>
                    <td>
                      <div className="ftl-table-actions">
                        <button
                          type="button"
                          className="ftl-button ftl-button--ghost ftl-button--sm"
                          onClick={() => openEdit(rt)}
                        >
                          <Edit3 size={14} aria-hidden="true" />
                          <span>Diseñar</span>
                        </button>
                        <button
                          type="button"
                          className="ftl-icon-btn ftl-icon-btn--danger"
                          onClick={() => void deleteDoc(doc(db, 'routes', rt.id))}
                          aria-label="Eliminar"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   3. Reservas de Pasajeros
   ========================================================================== */

export const AdminBookingsTab: React.FC = () => {
  const { allBookings } = useApp();
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [search, setSearch] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allBookings.filter((bk) => {
      if (statusFilter !== 'all' && bk.status !== statusFilter) return false;
      if (q) {
        return (
          bk.bookingCode.toLowerCase().includes(q) ||
          bk.passengerName.toLowerCase().includes(q) ||
          bk.origin.address.toLowerCase().includes(q) ||
          bk.destination.address.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allBookings, statusFilter, search]);

  const updateBookingStatus = async (bk: Booking, status: BookingStatus) => {
    try {
      await updateDoc(doc(db, 'bookings', bk.id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${bk.id}`);
    }
  };

  const saveDriverNote = async (bk: Booking) => {
    const note = (noteDrafts[bk.id] ?? bk.driverNote).slice(0, 300);
    try {
      await updateDoc(doc(db, 'bookings', bk.id), {
        driverNote: note,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `bookings/${bk.id}`);
    }
  };

  return (
    <div className="ftl-bo-view">
      <div className="ftl-bo-view__header">
        <div>
          <h2 className="ftl-bo-view__title">Reservas de pasajeros</h2>
          <p className="ftl-bo-view__subtitle">
            {allBookings.length} reserva(s) totales registradas en tiempo real.
          </p>
        </div>
      </div>

      <div className="ftl-bo-surface">
        <div className="ftl-bo-surface__toolbar">
          <div className="ftl-bo-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              className="ftl-bo-search__input"
              placeholder="Buscar código, pasajero o dirección..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="ftl-input ftl-input--compact"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | BookingStatus)}
          >
            <option value="all">Todos los estados</option>
            <option value="confirmed">Confirmado</option>
            <option value="in_progress">En camino</option>
            <option value="completed">Completado</option>
            <option value="cancelled">Cancelado</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <p className="ftl-empty-state">No hay reservas registradas para el filtro actual.</p>
        ) : (
          <div className="ftl-admin-table-wrap">
            <table className="ftl-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Pasajero</th>
                  <th>Trayecto</th>
                  <th>Total y Pago</th>
                  <th>Estado / Nota chofer</th>
                  <th>Eliminar</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((bk) => (
                  <tr key={bk.id}>
                    <td className="ftl-mono">
                      <strong>{bk.bookingCode}</strong>
                    </td>
                    <td>
                      <strong>{bk.passengerName}</strong>
                      <div className="ftl-meta-line">{bk.passengerPhone}</div>
                    </td>
                    <td>
                      {bk.routeTitle && <div className="ftl-meta-accent">{bk.routeTitle}</div>}
                      <div>{bk.origin.address}</div>
                      {bk.waypoints && bk.waypoints.length > 0 && (
                        <div className="ftl-meta-line">
                          +{bk.waypoints.length} parada(s) intermedia(s){bk.isLoop ? ' · Circuito circular' : ''}
                        </div>
                      )}
                      <div className="ftl-meta-line">→ {bk.destination.address}</div>
                    </td>
                    <td className="ftl-mono">
                      <div>{formatArs(bk.fareBreakdown.totalArs)}</div>
                      {bk.fareBreakdown.nightTariffApplied && (
                        <div className="ftl-meta-accent">
                          Nocturno +{bk.fareBreakdown.nightTariffPercent ?? 0}%
                        </div>
                      )}
                      <div className="ftl-meta-line">
                        {bk.payment.brand} ({bk.payment.status})
                      </div>
                    </td>
                    <td>
                      <select
                        className="ftl-input ftl-input--sm"
                        value={bk.status}
                        onChange={(e) => void updateBookingStatus(bk, e.target.value as BookingStatus)}
                      >
                        <option value="confirmed">Confirmado</option>
                        <option value="in_progress">En camino</option>
                        <option value="completed">Completado</option>
                        <option value="cancelled">Cancelado</option>
                      </select>
                      <div className="ftl-inline-pair ftl-mt-xs">
                        <input
                          type="text"
                          className="ftl-input ftl-input--sm"
                          placeholder="Nota para pasajero..."
                          value={noteDrafts[bk.id] ?? bk.driverNote}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [bk.id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="ftl-button ftl-button--ghost ftl-button--sm"
                          onClick={() => void saveDriverNote(bk)}
                        >
                          OK
                        </button>
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="ftl-icon-btn ftl-icon-btn--danger"
                        onClick={() => void deleteDoc(doc(db, 'bookings', bk.id))}
                        aria-label="Eliminar reserva"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

/* ==========================================================================
   4. Moderación de Comentarios
   ========================================================================== */

export const AdminReviewsTab: React.FC = () => {
  const { allReviews } = useApp();
  const [filter, setFilter] = useState<'all' | ReviewStatus>('pending');
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [editComment, setEditComment] = useState('');

  const pendingCount = allReviews.filter((r) => r.status === 'pending').length;

  const filtered = useMemo(
    () => (filter === 'all' ? allReviews : allReviews.filter((r) => r.status === filter)),
    [allReviews, filter]
  );

  const setReviewStatus = async (rev: Review, status: ReviewStatus) => {
    try {
      await updateDoc(doc(db, 'reviews', rev.id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `reviews/${rev.id}`);
    }
  };

  const handleSaveComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReview || editComment.trim().length < 8) return;
    try {
      await updateDoc(doc(db, 'reviews', editingReview.id), {
        comment: editComment.trim().slice(0, 800),
        updatedAt: serverTimestamp(),
      });
      setEditingReview(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `reviews/${editingReview.id}`);
    }
  };

  return (
    <div className="ftl-bo-view">
      <div className="ftl-bo-view__header">
        <div>
          <h2 className="ftl-bo-view__title">
            Moderación de comentarios
            <HelpTip text="Los comentarios nuevos llegan como Pendientes y NO se muestran al público hasta que pulses Aprobar." />
          </h2>
          <p className="ftl-bo-view__subtitle">
            {pendingCount} pendiente(s) de revisión · {allReviews.length} totales.
          </p>
        </div>

        <div className="ftl-segmented">
          <button
            type="button"
            className={`ftl-segmented__btn${filter === 'pending' ? ' ftl-segmented__btn--active' : ''}`}
            onClick={() => setFilter('pending')}
          >
            Pendientes ({pendingCount})
          </button>
          <button
            type="button"
            className={`ftl-segmented__btn${filter === 'approved' ? ' ftl-segmented__btn--active' : ''}`}
            onClick={() => setFilter('approved')}
          >
            Aprobados
          </button>
          <button
            type="button"
            className={`ftl-segmented__btn${filter === 'rejected' ? ' ftl-segmented__btn--active' : ''}`}
            onClick={() => setFilter('rejected')}
          >
            Rechazados
          </button>
          <button
            type="button"
            className={`ftl-segmented__btn${filter === 'all' ? ' ftl-segmented__btn--active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Todos
          </button>
        </div>
      </div>

      {editingReview && (
        <form onSubmit={handleSaveComment} className="ftl-bo-surface ftl-bo-surface--padded">
          <div className="ftl-field">
            <label className="ftl-field__label">
              Editando comentario de {editingReview.authorName}
            </label>
            <textarea
              rows={3}
              className="ftl-input"
              value={editComment}
              onChange={(e) => setEditComment(e.target.value)}
              minLength={8}
              maxLength={800}
            />
          </div>
          <div className="ftl-table-actions">
            <button
              type="button"
              className="ftl-button ftl-button--ghost ftl-button--sm"
              onClick={() => setEditingReview(null)}
            >
              Cancelar
            </button>
            <button type="submit" className="ftl-button ftl-button--primary ftl-button--sm">
              Guardar texto
            </button>
          </div>
        </form>
      )}

      <div className="ftl-bo-surface ftl-bo-surface--padded">
        {filtered.length === 0 ? (
          <p className="ftl-empty-state">No hay comentarios en esta bandeja.</p>
        ) : (
          <div className="ftl-moderation-list">
            {filtered.map((rev) => (
              <article key={rev.id} className="ftl-moderation-card">
                <div className="ftl-moderation-card__top">
                  <p className="ftl-meta-line">
                    <strong>{rev.authorName}</strong>
                    <span aria-hidden="true">·</span>
                    <span className="ftl-mono">{rev.rating}/5</span>
                    <span aria-hidden="true">·</span>
                    <span>{rev.serviceCategory}</span>
                    {rev.bookingCode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="ftl-mono">{rev.bookingCode}</span>
                      </>
                    )}
                  </p>
                  <span
                    className={`ftl-status ftl-status--${
                      rev.status === 'approved'
                        ? 'confirmed'
                        : rev.status === 'pending'
                        ? 'in_progress'
                        : 'cancelled'
                    }`}
                  >
                    {rev.status === 'approved'
                      ? 'Publicado'
                      : rev.status === 'pending'
                      ? 'Pendiente'
                      : 'Rechazado'}
                  </span>
                </div>
                <p className="ftl-moderation-card__text">“{rev.comment}”</p>
                <div className="ftl-table-actions">
                  {rev.status !== 'approved' && (
                    <button
                      type="button"
                      className="ftl-button ftl-button--primary ftl-button--sm"
                      onClick={() => void setReviewStatus(rev, 'approved')}
                    >
                      <Check size={14} aria-hidden="true" />
                      <span>Aprobar y publicar</span>
                    </button>
                  )}
                  {rev.status !== 'rejected' && (
                    <button
                      type="button"
                      className="ftl-button ftl-button--secondary ftl-button--sm"
                      onClick={() => void setReviewStatus(rev, 'rejected')}
                    >
                      <XCircle size={14} aria-hidden="true" />
                      <span>Ocultar / Rechazar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="ftl-button ftl-button--ghost ftl-button--sm"
                    onClick={() => {
                      setEditingReview(rev);
                      setEditComment(rev.comment);
                    }}
                  >
                    <Edit3 size={14} aria-hidden="true" />
                    <span>Editar</span>
                  </button>
                  <button
                    type="button"
                    className="ftl-button ftl-button--danger-ghost ftl-button--sm"
                    onClick={() => void deleteDoc(doc(db, 'reviews', rev.id))}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ==========================================================================
   5. Control de Usuarios y Roles RBAC
   ========================================================================== */

export const AdminUsersTab: React.FC = () => {
  const { allUsers } = useApp();

  const toggleRole = async (profile: UserProfile) => {
    if (profile.email.toLowerCase() === PRIMARY_ADMIN_EMAIL) return;
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        role: profile.role === 'admin' ? 'customer' : 'admin',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  const toggleBlock = async (profile: UserProfile) => {
    if (profile.email.toLowerCase() === PRIMARY_ADMIN_EMAIL) return;
    try {
      await updateDoc(doc(db, 'users', profile.uid), {
        blocked: !profile.blocked,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${profile.uid}`);
    }
  };

  return (
    <div className="ftl-bo-view">
      <div className="ftl-bo-view__header">
        <div>
          <h2 className="ftl-bo-view__title">
            Usuarios y permisos (RBAC)
            <HelpTip text="Solo las cuentas con rol Admin pueden ingresar a /admin y modificar el sitio. La cuenta propietaria principal está protegida contra revocación o bloqueo." />
          </h2>
          <p className="ftl-bo-view__subtitle">
            {allUsers.length} cuenta(s) registradas con autenticación Google.
          </p>
        </div>
      </div>

      <div className="ftl-bo-surface">
        <div className="ftl-admin-table-wrap">
          <table className="ftl-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Email</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Controles</th>
              </tr>
            </thead>
            <tbody>
              {allUsers.map((u) => {
                const isOwner = u.email.toLowerCase() === PRIMARY_ADMIN_EMAIL;
                return (
                  <tr key={u.uid}>
                    <td>
                      <strong>{u.displayName}</strong>
                    </td>
                    <td className="ftl-mono">{u.email}</td>
                    <td>
                      <span
                        className={`ftl-status ftl-status--${
                          u.role === 'admin' ? 'confirmed' : 'completed'
                        }`}
                      >
                        {u.role === 'admin'
                          ? isOwner
                            ? 'Admin Propietario'
                            : 'Administrador'
                          : 'Pasajero'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`ftl-status ftl-status--${u.blocked ? 'cancelled' : 'confirmed'}`}
                      >
                        {u.blocked ? 'Bloqueado' : 'Activo'}
                      </span>
                    </td>
                    <td>
                      {isOwner ? (
                        <span className="ftl-meta-line">Cuenta principal protegida</span>
                      ) : (
                        <div className="ftl-table-actions">
                          <button
                            type="button"
                            className="ftl-button ftl-button--secondary ftl-button--sm"
                            onClick={() => void toggleRole(u)}
                          >
                            <ShieldCheck size={14} aria-hidden="true" />
                            <span>{u.role === 'admin' ? 'Quitar Admin' : 'Hacer Admin'}</span>
                          </button>
                          <button
                            type="button"
                            className="ftl-button ftl-button--danger-ghost ftl-button--sm"
                            onClick={() => void toggleBlock(u)}
                          >
                            <ShieldAlert size={14} aria-hidden="true" />
                            <span>{u.blocked ? 'Desbloquear' : 'Bloquear'}</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
