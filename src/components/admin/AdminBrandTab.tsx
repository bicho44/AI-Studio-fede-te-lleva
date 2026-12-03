import React, { useEffect, useState } from 'react';
import { Check, Palette, RotateCcw } from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { useApp } from '../../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import {
  DEFAULT_SITE_CONTENT,
  THEME_PRESETS,
} from '../../data/defaults';
import { buildSiteContentPayload } from '../../utils/siteContentPayload';
import { applyDynamicTheme } from '../../utils/themeAndSeo';
import { HelpTip } from '../HelpTip';
import { MediaPickerField } from './MediaPickerField';
import type { LangCode, SiteContent } from '../../types';

type BrandSubTab = 'palette' | 'identity' | 'hero' | 'seo' | 'contact';

export const AdminBrandTab: React.FC = () => {
  const { siteContent } = useApp();
  const [form, setForm] = useState<SiteContent>(siteContent);
  const [subTab, setSubTab] = useState<BrandSubTab>('palette');
  const [editLang, setEditLang] = useState<LangCode>('es');
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm(siteContent);
  }, [siteContent]);

  // Live preview of theme colors as the admin adjusts them
  useEffect(() => {
    applyDynamicTheme(form.theme);
  }, [form.theme]);

  const normalizeHex = (val: string, fallback: string) => {
    const clean = (val || '').trim();
    return /^#[0-9a-fA-F]{6}$/.test(clean) ? clean : fallback;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSavedFlag(false);
    try {
      const payload = buildSiteContentPayload(siteContent, {
        siteName: (form.siteName || '').trim().slice(0, 80) || 'Fedetelleva',
        logoMediaId: (form.logoMediaId || '').slice(0, 128),
        logoUrl: (form.logoUrl || '').trim().slice(0, 500),
        logoAlt: (form.logoAlt || '').trim().slice(0, 140),
        faviconMediaId: (form.faviconMediaId || '').slice(0, 128),
        faviconUrl: (form.faviconUrl || '').trim().slice(0, 500),
        theme: {
          primaryHex: normalizeHex(form.theme.primaryHex, DEFAULT_SITE_CONTENT.theme.primaryHex),
          secondaryHex: normalizeHex(form.theme.secondaryHex, DEFAULT_SITE_CONTENT.theme.secondaryHex),
          accentHex: normalizeHex(form.theme.accentHex, DEFAULT_SITE_CONTENT.theme.accentHex),
        },
        seo: {
          metaTitle: {
            es: (form.seo.metaTitle.es || '').slice(0, 120),
            pt: (form.seo.metaTitle.pt || '').slice(0, 120),
            en: (form.seo.metaTitle.en || '').slice(0, 120),
          },
          metaDescription: {
            es: (form.seo.metaDescription.es || '').slice(0, 320),
            pt: (form.seo.metaDescription.pt || '').slice(0, 320),
            en: (form.seo.metaDescription.en || '').slice(0, 320),
          },
          keywords: {
            es: (form.seo.keywords.es || '').slice(0, 240),
            pt: (form.seo.keywords.pt || '').slice(0, 240),
            en: (form.seo.keywords.en || '').slice(0, 240),
          },
          ogImageUrl: (form.seo.ogImageUrl || '').trim().slice(0, 500),
          ogMediaId: (form.seo.ogMediaId || '').slice(0, 128),
        },
        hero: {
          kicker: {
            es: (form.hero.kicker.es || '').slice(0, 120),
            pt: (form.hero.kicker.pt || '').slice(0, 120),
            en: (form.hero.kicker.en || '').slice(0, 120),
          },
          headline: {
            es: (form.hero.headline.es || '').slice(0, 160),
            pt: (form.hero.headline.pt || '').slice(0, 160),
            en: (form.hero.headline.en || '').slice(0, 160),
          },
          subheadline: {
            es: (form.hero.subheadline.es || '').slice(0, 360),
            pt: (form.hero.subheadline.pt || '').slice(0, 360),
            en: (form.hero.subheadline.en || '').slice(0, 360),
          },
          ctaLabel: {
            es: (form.hero.ctaLabel.es || '').slice(0, 60),
            pt: (form.hero.ctaLabel.pt || '').slice(0, 60),
            en: (form.hero.ctaLabel.en || '').slice(0, 60),
          },
          imageUrl: (form.hero.imageUrl || '').trim().slice(0, 500),
          imageMediaId: (form.hero.imageMediaId || '').slice(0, 128),
        },
        contact: {
          phone: (form.contact.phone || '').trim().slice(0, 40),
          whatsapp: (form.contact.whatsapp || '').trim().slice(0, 40),
          email: (form.contact.email || '').trim().slice(0, 120),
          address: (form.contact.address || '').trim().slice(0, 180),
          hours: {
            es: (form.contact.hours.es || '').slice(0, 120),
            pt: (form.contact.hours.pt || '').slice(0, 120),
            en: (form.contact.hours.en || '').slice(0, 120),
          },
        },
      });
      await setDoc(doc(db, 'siteContent', 'main'), payload);
      setSavedFlag(true);
      window.setTimeout(() => setSavedFlag(false), 3000);
    } catch (error) {
      setErrorMsg('Error al guardar la configuración global. Revisá los formatos HEX y límites.');
      handleFirestoreError(error, OperationType.WRITE, 'siteContent/main');
    } finally {
      setSaving(false);
    }
  };

  const showLangSwitcher = subTab === 'hero' || subTab === 'seo' || subTab === 'contact';

  return (
    <form onSubmit={handleSave} className="ftl-bo-view">
      <div className="ftl-bo-view__header">
        <div>
          <h2 className="ftl-bo-view__title">Marca, Colores y SEO</h2>
          <p className="ftl-bo-view__subtitle">
            Paleta de colores en vivo, logotipo, favicon, portada Hero, metadatos SEO y datos de contacto.
          </p>
        </div>

        <div className="ftl-bo-view__actions">
          {showLangSwitcher && (
            <div className="ftl-segmented" role="tablist" aria-label="Idioma de edición">
              {(['es', 'pt', 'en'] as LangCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  className={`ftl-segmented__btn${editLang === code ? ' ftl-segmented__btn--active' : ''}`}
                  onClick={() => setEditLang(code)}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
          )}
          <button type="submit" className="ftl-button ftl-button--primary ftl-button--sm" disabled={saving}>
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <p className="ftl-form-error" role="alert">
          {errorMsg}
        </p>
      )}
      {savedFlag && (
        <p className="ftl-inline-status ftl-inline-status--success" role="status">
          <Check size={15} aria-hidden="true" /> Configuración guardada y aplicada en vivo.
        </p>
      )}

      <nav className="ftl-bo-subtabs" aria-label="Secciones de marca">
        {(
          [
            ['palette', 'Paleta de colores'],
            ['identity', 'Logo e Ícono'],
            ['hero', 'Portada Hero'],
            ['seo', 'SEO Global'],
            ['contact', 'Contacto'],
          ] as [BrandSubTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`ftl-bo-subtabs__btn${subTab === key ? ' ftl-bo-subtabs__btn--active' : ''}`}
            onClick={() => setSubTab(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {subTab === 'palette' && (
        <div className="ftl-bo-surface ftl-bo-surface--padded">
          <div className="ftl-admin-panel__block-head">
            <h3>
              <Palette size={17} aria-hidden="true" /> Paleta Primario / Secundario / Destaque
            </h3>
            <button
              type="button"
              className="ftl-button ftl-button--ghost ftl-button--sm"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  theme: { ...DEFAULT_SITE_CONTENT.theme },
                }))
              }
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Restaurar paleta</span>
            </button>
          </div>

          <div className="ftl-form-row ftl-form-row--3">
            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="clr-primary">
                Color primario
                <HelpTip text="Se aplica a botones principales, enlaces activos, foco de formularios y traza de ruta en el mapa." />
              </label>
              <div className="ftl-color-input">
                <input
                  id="clr-primary"
                  type="color"
                  value={form.theme.primaryHex}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, primaryHex: e.target.value },
                    }))
                  }
                />
                <input
                  type="text"
                  className="ftl-input ftl-mono"
                  value={form.theme.primaryHex}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, primaryHex: e.target.value },
                    }))
                  }
                  pattern="^#[0-9a-fA-F]{6}$"
                  maxLength={7}
                />
              </div>
            </div>

            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="clr-secondary">
                Color secundario
                <HelpTip text="Define botones secundarios, encabezados editoriales y acentos complementarios del diseño BEM." />
              </label>
              <div className="ftl-color-input">
                <input
                  id="clr-secondary"
                  type="color"
                  value={form.theme.secondaryHex}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, secondaryHex: e.target.value },
                    }))
                  }
                />
                <input
                  type="text"
                  className="ftl-input ftl-mono"
                  value={form.theme.secondaryHex}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, secondaryHex: e.target.value },
                    }))
                  }
                  pattern="^#[0-9a-fA-F]{6}$"
                  maxLength={7}
                />
              </div>
            </div>

            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="clr-accent">
                Color de destaque
                <HelpTip text="Resalta tarifas promocionales, estrellas de calificación, marcador de destino e indicadores puntuales." />
              </label>
              <div className="ftl-color-input">
                <input
                  id="clr-accent"
                  type="color"
                  value={form.theme.accentHex}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, accentHex: e.target.value },
                    }))
                  }
                />
                <input
                  type="text"
                  className="ftl-input ftl-mono"
                  value={form.theme.accentHex}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, accentHex: e.target.value },
                    }))
                  }
                  pattern="^#[0-9a-fA-F]{6}$"
                  maxLength={7}
                />
              </div>
            </div>
          </div>

          <div className="ftl-field">
            <span className="ftl-field__label">Paletas predefinidas</span>
            <div className="ftl-preset-row">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  className="ftl-preset-btn"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      theme: {
                        primaryHex: preset.primaryHex,
                        secondaryHex: preset.secondaryHex,
                        accentHex: preset.accentHex,
                      },
                    }))
                  }
                >
                  <span className="ftl-preset-btn__swatches">
                    <i style={{ backgroundColor: preset.primaryHex }} />
                    <i style={{ backgroundColor: preset.secondaryHex }} />
                    <i style={{ backgroundColor: preset.accentHex }} />
                  </span>
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'identity' && (
        <div className="ftl-bo-surface ftl-bo-surface--padded">
          <div className="ftl-form-row">
            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="brand-name">
                Nombre del sitio
                <HelpTip text="Se muestra como wordmark cuando no hay logo cargado y acompaña los títulos SEO." />
              </label>
              <input
                id="brand-name"
                type="text"
                className="ftl-input"
                value={form.siteName}
                onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                maxLength={80}
                required
              />
            </div>
            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="brand-alt">
                Texto alternativo del logo
              </label>
              <input
                id="brand-alt"
                type="text"
                className="ftl-input"
                value={form.logoAlt}
                onChange={(e) => setForm({ ...form, logoAlt: e.target.value })}
                maxLength={140}
              />
            </div>
          </div>

          <div className="ftl-form-row">
            <MediaPickerField
              label="Logo del sitio (WebP)"
              helpText="Subí tu logotipo en formato horizontal (sugerido 3:1, máx 480px). Se convierte automáticamente a WebP."
              mediaId={form.logoMediaId}
              imageUrl={form.logoUrl}
              defaultAspect="3:1"
              defaultMaxWidth={480}
              onChange={({ mediaId, imageUrl }) =>
                setForm((prev) => ({ ...prev, logoMediaId: mediaId, logoUrl: imageUrl }))
              }
            />
            <MediaPickerField
              label="Ícono del sitio / Favicon (WebP)"
              helpText="Imagen cuadrada (1:1, 128px) que actualiza en vivo el ícono de la pestaña del navegador."
              mediaId={form.faviconMediaId}
              imageUrl={form.faviconUrl}
              defaultAspect="1:1"
              defaultMaxWidth={128}
              onChange={({ mediaId, imageUrl }) =>
                setForm((prev) => ({ ...prev, faviconMediaId: mediaId, faviconUrl: imageUrl }))
              }
            />
          </div>
        </div>
      )}

      {subTab === 'hero' && (
        <div className="ftl-bo-surface ftl-bo-surface--padded">
          <div className="ftl-form-row">
            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="hero-kicker">
                Encabezado superior Hero ({editLang.toUpperCase()})
              </label>
              <input
                id="hero-kicker"
                type="text"
                className="ftl-input"
                value={form.hero.kicker[editLang]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hero: {
                      ...form.hero,
                      kicker: { ...form.hero.kicker, [editLang]: e.target.value },
                    },
                  })
                }
                maxLength={120}
              />
            </div>
            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="hero-cta">
                Texto del botón principal ({editLang.toUpperCase()})
              </label>
              <input
                id="hero-cta"
                type="text"
                className="ftl-input"
                value={form.hero.ctaLabel[editLang]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hero: {
                      ...form.hero,
                      ctaLabel: { ...form.hero.ctaLabel, [editLang]: e.target.value },
                    },
                  })
                }
                maxLength={60}
              />
            </div>
          </div>

          <div className="ftl-field">
            <label className="ftl-field__label" htmlFor="hero-hl">
              Titular Hero ({editLang.toUpperCase()})
            </label>
            <input
              id="hero-hl"
              type="text"
              className="ftl-input ftl-input--lg"
              value={form.hero.headline[editLang]}
              onChange={(e) =>
                setForm({
                  ...form,
                  hero: {
                    ...form.hero,
                    headline: { ...form.hero.headline, [editLang]: e.target.value },
                  },
                })
              }
              maxLength={160}
            />
          </div>

          <div className="ftl-field">
            <label className="ftl-field__label" htmlFor="hero-sub">
              Bajada Hero ({editLang.toUpperCase()})
            </label>
            <textarea
              id="hero-sub"
              rows={3}
              className="ftl-input"
              value={form.hero.subheadline[editLang]}
              onChange={(e) =>
                setForm({
                  ...form,
                  hero: {
                    ...form.hero,
                    subheadline: { ...form.hero.subheadline, [editLang]: e.target.value },
                  },
                })
              }
              maxLength={360}
            />
          </div>

          <MediaPickerField
            label="Fotografía principal Hero (16:9)"
            helpText="Imagen principal de la portada. Sugerido formato panorámico 16:9 en WebP."
            mediaId={form.hero.imageMediaId}
            imageUrl={form.hero.imageUrl}
            defaultAspect="16:9"
            defaultMaxWidth={1440}
            onChange={({ mediaId, imageUrl }) =>
              setForm((prev) => ({
                ...prev,
                hero: { ...prev.hero, imageMediaId: mediaId, imageUrl },
              }))
            }
          />
        </div>
      )}

      {subTab === 'seo' && (
        <div className="ftl-bo-surface ftl-bo-surface--padded">
          <div className="ftl-form-row">
            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="seo-title">
                Título SEO ({editLang.toUpperCase()})
                <HelpTip text="Aparece en la pestaña del navegador y en resultados de Google (ideal hasta 60-70 caracteres)." />
              </label>
              <input
                id="seo-title"
                type="text"
                className="ftl-input"
                value={form.seo.metaTitle[editLang]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    seo: {
                      ...form.seo,
                      metaTitle: { ...form.seo.metaTitle, [editLang]: e.target.value },
                    },
                  })
                }
                maxLength={120}
              />
            </div>
            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="seo-kw">
                Palabras clave SEO ({editLang.toUpperCase()})
                <HelpTip text="Separadas por comas (ej. transporte bariloche, aeropuerto brc, cerro catedral)." />
              </label>
              <input
                id="seo-kw"
                type="text"
                className="ftl-input"
                value={form.seo.keywords[editLang]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    seo: {
                      ...form.seo,
                      keywords: { ...form.seo.keywords, [editLang]: e.target.value },
                    },
                  })
                }
                maxLength={240}
              />
            </div>
          </div>

          <div className="ftl-field">
            <label className="ftl-field__label" htmlFor="seo-desc">
              Meta descripción SEO ({editLang.toUpperCase()})
              <HelpTip text="Resumen que muestran Google y WhatsApp al compartir el enlace de Fedetelleva.com.ar." />
            </label>
            <textarea
              id="seo-desc"
              rows={3}
              className="ftl-input"
              value={form.seo.metaDescription[editLang]}
              onChange={(e) =>
                setForm({
                  ...form,
                  seo: {
                    ...form.seo,
                    metaDescription: { ...form.seo.metaDescription, [editLang]: e.target.value },
                  },
                })
              }
              maxLength={320}
            />
          </div>

          <MediaPickerField
            label="Imagen Open Graph (redes sociales)"
            helpText="Miniatura que acompaña los enlaces de Fedetelleva en WhatsApp, X y Facebook."
            mediaId={form.seo.ogMediaId}
            imageUrl={form.seo.ogImageUrl}
            defaultAspect="16:9"
            defaultMaxWidth={1280}
            onChange={({ mediaId, imageUrl }) =>
              setForm((prev) => ({
                ...prev,
                seo: { ...prev.seo, ogMediaId: mediaId, ogImageUrl: imageUrl },
              }))
            }
          />
        </div>
      )}

      {subTab === 'contact' && (
        <div className="ftl-bo-surface ftl-bo-surface--padded">
          <div className="ftl-form-row ftl-form-row--3">
            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="cnt-phone">
                Teléfono
              </label>
              <input
                id="cnt-phone"
                type="text"
                className="ftl-input"
                value={form.contact.phone}
                onChange={(e) =>
                  setForm({ ...form, contact: { ...form.contact, phone: e.target.value } })
                }
                maxLength={40}
              />
            </div>
            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="cnt-wa">
                WhatsApp (solo números y +)
              </label>
              <input
                id="cnt-wa"
                type="text"
                className="ftl-input"
                value={form.contact.whatsapp}
                onChange={(e) =>
                  setForm({ ...form, contact: { ...form.contact, whatsapp: e.target.value } })
                }
                maxLength={40}
              />
            </div>
            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="cnt-email">
                Email comercial
              </label>
              <input
                id="cnt-email"
                type="email"
                className="ftl-input"
                value={form.contact.email}
                onChange={(e) =>
                  setForm({ ...form, contact: { ...form.contact, email: e.target.value } })
                }
                maxLength={120}
              />
            </div>
          </div>

          <div className="ftl-form-row">
            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="cnt-addr">
                Dirección en Bariloche
              </label>
              <input
                id="cnt-addr"
                type="text"
                className="ftl-input"
                value={form.contact.address}
                onChange={(e) =>
                  setForm({ ...form, contact: { ...form.contact, address: e.target.value } })
                }
                maxLength={180}
              />
            </div>
            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="cnt-hrs">
                Horarios ({editLang.toUpperCase()})
              </label>
              <input
                id="cnt-hrs"
                type="text"
                className="ftl-input"
                value={form.contact.hours[editLang]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    contact: {
                      ...form.contact,
                      hours: { ...form.contact.hours, [editLang]: e.target.value },
                    },
                  })
                }
                maxLength={120}
              />
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
