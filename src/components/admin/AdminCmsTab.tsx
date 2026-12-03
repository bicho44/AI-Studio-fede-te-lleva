import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Edit3,
  ExternalLink,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { useApp } from '../../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { DEFAULT_CMS_SECTIONS } from '../../data/defaults';
import { slugify } from '../../utils/themeAndSeo';
import { sanitizeRichHtml } from '../../utils/richText';
import { HelpTip } from '../HelpTip';
import { MediaPickerField } from './MediaPickerField';
import { RichTextEditor } from './RichTextEditor';
import type { CmsPage, CmsSection, LangCode, PublishStatus } from '../../types';

const emptyLocalized = () => ({ es: '', pt: '', en: '' });

/* ==========================================================================
   1. Dedicated View: Áreas / Secciones (/admin/sections)
   ========================================================================== */

export const AdminSectionsView: React.FC = () => {
  const { sections, pages } = useApp();
  const [mode, setMode] = useState<'list' | 'editor'>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PublishStatus>('all');
  const [editLang, setEditLang] = useState<LangCode>('es');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Editor state
  const [editingSecId, setEditingSecId] = useState<string | null>(null);
  const [secSlug, setSecSlug] = useState('');
  const [secTitle, setSecTitle] = useState(emptyLocalized());
  const [secDesc, setSecDesc] = useState(emptyLocalized());
  const [secOrder, setSecOrder] = useState(1);
  const [secShowInNav, setSecShowInNav] = useState(true);
  const [secStatus, setSecStatus] = useState<PublishStatus>('published');
  const [secSaving, setSecSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const sortedSections = useMemo(
    () => [...sections].sort((a, b) => a.sortOrder - b.sortOrder),
    [sections]
  );

  const filteredSections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedSections.filter((sec) => {
      if (statusFilter !== 'all' && sec.status !== statusFilter) return false;
      if (q) {
        return (
          sec.title.es.toLowerCase().includes(q) ||
          sec.slug.toLowerCase().includes(q) ||
          sec.description.es.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [sortedSections, search, statusFilter]);

  const pageCountBySection = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const pg of pages) {
      counts[pg.sectionId] = (counts[pg.sectionId] || 0) + 1;
    }
    return counts;
  }, [pages]);

  const openCreateEditor = () => {
    setErrorMsg(null);
    setEditingSecId(null);
    setSecSlug('');
    setSecTitle(emptyLocalized());
    setSecDesc(emptyLocalized());
    setSecOrder(sortedSections.length + 1);
    setSecShowInNav(true);
    setSecStatus('published');
    setEditLang('es');
    setMode('editor');
  };

  const openEditEditor = (sec: CmsSection) => {
    setErrorMsg(null);
    setEditingSecId(sec.id);
    setSecSlug(sec.slug);
    setSecTitle({ ...sec.title });
    setSecDesc({ ...sec.description });
    setSecOrder(sec.sortOrder);
    setSecShowInNav(sec.showInNav);
    setSecStatus(sec.status);
    setEditLang('es');
    setMode('editor');
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const finalSlug = slugify(secSlug || secTitle.es);
    if (!finalSlug || !secTitle.es.trim()) {
      setErrorMsg('Completá el título en español y el slug URL del área.');
      return;
    }
    setSecSaving(true);
    try {
      const payload = {
        slug: finalSlug,
        title: {
          es: secTitle.es.trim().slice(0, 120),
          pt: (secTitle.pt.trim() || secTitle.es.trim()).slice(0, 120),
          en: (secTitle.en.trim() || secTitle.es.trim()).slice(0, 120),
        },
        description: {
          es: secDesc.es.trim().slice(0, 400),
          pt: (secDesc.pt.trim() || secDesc.es.trim()).slice(0, 400),
          en: (secDesc.en.trim() || secDesc.es.trim()).slice(0, 400),
        },
        sortOrder: Math.max(0, Number(secOrder) || 0),
        showInNav: secShowInNav,
        status: secStatus,
        updatedAt: serverTimestamp(),
      };
      if (editingSecId) {
        const secRef = doc(db, 'cmsSections', editingSecId);
        const existingSnap = await getDoc(secRef);
        if (existingSnap.exists()) {
          await updateDoc(secRef, payload);
        } else {
          await setDoc(secRef, { ...payload, createdAt: serverTimestamp() });
        }
      } else {
        const newId = `sec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        await setDoc(doc(db, 'cmsSections', newId), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setMode('list');
      setNoticeMsg(editingSecId ? 'Área actualizada correctamente.' : 'Nueva área creada.');
      window.setTimeout(() => setNoticeMsg(null), 3000);
    } catch (error) {
      setErrorMsg('No se pudo guardar el área. Verificá tus permisos de administrador.');
      handleFirestoreError(error, OperationType.WRITE, 'cmsSections');
    } finally {
      setSecSaving(false);
    }
  };

  const handleDeleteSection = async (sec: CmsSection) => {
    const childCount = pageCountBySection[sec.id] || 0;
    if (childCount > 0) {
      setErrorMsg(
        `El área "${sec.title.es}" tiene ${childCount} página(s) colgada(s). Borralas o movelas a otra área antes de eliminarla.`
      );
      setConfirmDeleteId(null);
      return;
    }
    try {
      await deleteDoc(doc(db, 'cmsSections', sec.id));
      setConfirmDeleteId(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `cmsSections/${sec.id}`);
    }
  };

  const bumpSectionOrder = async (sec: CmsSection, delta: number) => {
    try {
      const secRef = doc(db, 'cmsSections', sec.id);
      const nextOrder = Math.max(0, sec.sortOrder + delta);
      const existingSnap = await getDoc(secRef);
      if (existingSnap.exists()) {
        await updateDoc(secRef, {
          sortOrder: nextOrder,
          updatedAt: serverTimestamp(),
        });
      } else {
        const { id: _id, ...rest } = sec;
        await setDoc(secRef, {
          ...rest,
          sortOrder: nextOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `cmsSections/${sec.id}`);
    }
  };

  if (mode === 'editor') {
    return (
      <form onSubmit={handleSaveSection} className="ftl-bo-view">
        <div className="ftl-bo-view__header">
          <div className="ftl-bo-view__title-group">
            <button
              type="button"
              className="ftl-button ftl-button--ghost ftl-button--sm"
              onClick={() => setMode('list')}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Volver a Áreas</span>
            </button>
            <h2 className="ftl-bo-view__title">
              {editingSecId ? `Editando área: ${secTitle.es || secSlug}` : 'Nueva área de contenido'}
            </h2>
          </div>

          <div className="ftl-bo-view__actions">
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
            <button
              type="submit"
              className="ftl-button ftl-button--primary ftl-button--sm"
              disabled={secSaving}
            >
              {secSaving ? 'Guardando...' : editingSecId ? 'Guardar cambios' : 'Crear área'}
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
              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="sec-title">
                  Título del área ({editLang.toUpperCase()})
                  <HelpTip text="Nombre principal que aparece en pestañas editoriales y menús (ej. Historia, Quiénes somos, Guías)." />
                </label>
                <input
                  id="sec-title"
                  type="text"
                  className="ftl-input ftl-input--lg"
                  value={secTitle[editLang]}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSecTitle((prev) => ({ ...prev, [editLang]: val }));
                    if (editLang === 'es' && !editingSecId) setSecSlug(slugify(val));
                  }}
                  placeholder="Ej. Quiénes somos"
                  maxLength={120}
                  required={editLang === 'es'}
                />
              </div>

              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="sec-desc">
                  Descripción editorial ({editLang.toUpperCase()})
                </label>
                <textarea
                  id="sec-desc"
                  rows={4}
                  className="ftl-input"
                  value={secDesc[editLang]}
                  onChange={(e) => setSecDesc((prev) => ({ ...prev, [editLang]: e.target.value }))}
                  placeholder="Resumen breve de las páginas que viven dentro de esta área..."
                  maxLength={400}
                />
              </div>
            </div>
          </div>

          <aside className="ftl-bo-studio__aside">
            <div className="ftl-bo-surface ftl-bo-surface--padded">
              <h3 className="ftl-bo-aside-title">Publicación y URL</h3>

              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="sec-status">
                  Estado
                </label>
                <select
                  id="sec-status"
                  className="ftl-input"
                  value={secStatus}
                  onChange={(e) => setSecStatus(e.target.value as PublishStatus)}
                >
                  <option value="published">Publicada</option>
                  <option value="draft">Borrador (oculta al público)</option>
                </select>
              </div>

              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="sec-slug">
                  Slug URL
                  <HelpTip text="Se usa en rutas públicas como /area/quienes-somos/nombre-de-pagina." />
                </label>
                <input
                  id="sec-slug"
                  type="text"
                  className="ftl-input ftl-mono"
                  value={secSlug}
                  onChange={(e) => setSecSlug(slugify(e.target.value))}
                  placeholder="quienes-somos"
                  maxLength={80}
                  required
                />
              </div>

              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="sec-order">
                  Orden de aparición
                </label>
                <input
                  id="sec-order"
                  type="number"
                  className="ftl-input ftl-mono"
                  value={secOrder}
                  min={0}
                  max={999}
                  onChange={(e) => setSecOrder(Number(e.target.value))}
                />
              </div>

              <label className="ftl-checkbox">
                <input
                  type="checkbox"
                  checked={secShowInNav}
                  onChange={(e) => setSecShowInNav(e.target.checked)}
                />
                <span>Mostrar en navegación pública</span>
              </label>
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
          <h2 className="ftl-bo-view__title">
            Áreas y Secciones
            <HelpTip text="Agrupá las páginas del CMS en áreas temáticas como Historia, Quiénes somos o Guías de Bariloche." />
          </h2>
          <p className="ftl-bo-view__subtitle">
            {sortedSections.length} área(s) configuradas en Firestore.
          </p>
        </div>

        <button
          type="button"
          className="ftl-button ftl-button--primary ftl-button--sm"
          onClick={openCreateEditor}
        >
          <Plus size={15} aria-hidden="true" />
          <span>Nueva área</span>
        </button>
      </div>

      {errorMsg && (
        <p className="ftl-form-error" role="alert">
          {errorMsg}
        </p>
      )}
      {noticeMsg && (
        <p className="ftl-inline-status ftl-inline-status--success" role="status">
          <Check size={15} aria-hidden="true" /> {noticeMsg}
        </p>
      )}

      <div className="ftl-bo-surface">
        <div className="ftl-bo-surface__toolbar">
          <div className="ftl-bo-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              className="ftl-bo-search__input"
              placeholder="Buscar por título o slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="ftl-input ftl-input--compact"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | PublishStatus)}
            aria-label="Filtrar por estado"
          >
            <option value="all">Todos los estados</option>
            <option value="published">Publicadas</option>
            <option value="draft">Borradores</option>
          </select>
        </div>

        {filteredSections.length === 0 ? (
          <p className="ftl-empty-state">No se encontraron áreas con el filtro actual.</p>
        ) : (
          <div className="ftl-admin-table-wrap">
            <table className="ftl-table">
              <thead>
                <tr>
                  <th>Orden</th>
                  <th>Área</th>
                  <th>URL</th>
                  <th>Páginas</th>
                  <th>Navegación</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredSections.map((sec) => {
                  const count = pageCountBySection[sec.id] || 0;
                  return (
                    <tr key={sec.id}>
                      <td className="ftl-mono">#{sec.sortOrder}</td>
                      <td>
                        <strong>{sec.title.es}</strong>
                        {sec.description.es && (
                          <div className="ftl-meta-line">{sec.description.es.slice(0, 90)}</div>
                        )}
                      </td>
                      <td className="ftl-mono">/area/{sec.slug}</td>
                      <td className="ftl-mono">{count}</td>
                      <td>{sec.showInNav ? 'En menú' : 'Solo listado'}</td>
                      <td>
                        <span
                          className={`ftl-status ftl-status--${
                            sec.status === 'published' ? 'confirmed' : 'cancelled'
                          }`}
                        >
                          {sec.status === 'published' ? 'Publicada' : 'Borrador'}
                        </span>
                      </td>
                      <td>
                        {confirmDeleteId === sec.id ? (
                          <div className="ftl-table-actions">
                            <button
                              type="button"
                              className="ftl-button ftl-button--danger-ghost ftl-button--sm"
                              onClick={() => void handleDeleteSection(sec)}
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              className="ftl-button ftl-button--ghost ftl-button--sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <div className="ftl-table-actions">
                            <button
                              type="button"
                              className="ftl-icon-btn"
                              onClick={() => void bumpSectionOrder(sec, -1)}
                              aria-label="Subir orden"
                              title="Subir orden"
                            >
                              <ArrowUp size={15} />
                            </button>
                            <button
                              type="button"
                              className="ftl-icon-btn"
                              onClick={() => void bumpSectionOrder(sec, 1)}
                              aria-label="Bajar orden"
                              title="Bajar orden"
                            >
                              <ArrowDown size={15} />
                            </button>
                            <button
                              type="button"
                              className="ftl-button ftl-button--ghost ftl-button--sm"
                              onClick={() => openEditEditor(sec)}
                            >
                              <Edit3 size={14} aria-hidden="true" />
                              <span>Editar</span>
                            </button>
                            <button
                              type="button"
                              className="ftl-icon-btn ftl-icon-btn--danger"
                              onClick={() => setConfirmDeleteId(sec.id)}
                              aria-label="Eliminar área"
                              title="Eliminar área"
                            >
                              <Trash2 size={15} />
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
        )}
      </div>
    </div>
  );
};

/* ==========================================================================
   2. Dedicated View: Páginas del CMS + Full 2-Column Document Studio (/admin/pages)
   ========================================================================== */

export const AdminPagesView: React.FC = () => {
  const { sections, pages, navigate } = useApp();
  const [mode, setMode] = useState<'list' | 'editor'>('list');
  const [search, setSearch] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PublishStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editLang, setEditLang] = useState<LangCode>('es');

  // Document Studio editor state
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [pgSectionId, setPgSectionId] = useState('');
  const [pgSlug, setPgSlug] = useState('');
  const [pgTitle, setPgTitle] = useState(emptyLocalized());
  const [pgExcerpt, setPgExcerpt] = useState(emptyLocalized());
  const [pgBody, setPgBody] = useState(emptyLocalized());
  const [pgCategory, setPgCategory] = useState('Institucional');
  const [pgTagsRaw, setPgTagsRaw] = useState('');
  const [pgImageUrl, setPgImageUrl] = useState('');
  const [pgImageMediaId, setPgImageMediaId] = useState('');
  const [pgSeoDesc, setPgSeoDesc] = useState(emptyLocalized());
  const [pgOrder, setPgOrder] = useState(1);
  const [pgStatus, setPgStatus] = useState<PublishStatus>('published');
  const [pgSaving, setPgSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const sortedSections = useMemo(
    () => [...sections].sort((a, b) => a.sortOrder - b.sortOrder),
    [sections]
  );

  const filteredPages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...pages]
      .filter((pg) => {
        if (selectedSectionId !== 'all' && pg.sectionId !== selectedSectionId) return false;
        if (statusFilter !== 'all' && pg.status !== statusFilter) return false;
        if (q) {
          return (
            pg.title.es.toLowerCase().includes(q) ||
            pg.slug.toLowerCase().includes(q) ||
            pg.category.toLowerCase().includes(q) ||
            pg.tags.some((tg) => tg.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [pages, selectedSectionId, statusFilter, search]);

  const openCreateEditor = () => {
    setErrorMsg(null);
    setEditingPageId(null);
    setPgSectionId(
      selectedSectionId !== 'all' ? selectedSectionId : sortedSections[0]?.id || ''
    );
    setPgSlug('');
    setPgTitle(emptyLocalized());
    setPgExcerpt(emptyLocalized());
    setPgBody(emptyLocalized());
    setPgCategory('Institucional');
    setPgTagsRaw('');
    setPgImageUrl('');
    setPgImageMediaId('');
    setPgSeoDesc(emptyLocalized());
    setPgOrder(pages.length + 1);
    setPgStatus('published');
    setEditLang('es');
    setMode('editor');
  };

  const openEditEditor = (pg: CmsPage) => {
    setErrorMsg(null);
    setEditingPageId(pg.id);
    setPgSectionId(pg.sectionId);
    setPgSlug(pg.slug);
    setPgTitle({ ...pg.title });
    setPgExcerpt({ ...pg.excerpt });
    setPgBody({ ...pg.body });
    setPgCategory(pg.category);
    setPgTagsRaw(pg.tags.join(', '));
    setPgImageUrl(pg.imageUrl);
    setPgImageMediaId(pg.imageMediaId);
    setPgSeoDesc({ ...pg.seoDescription });
    setPgOrder(pg.sortOrder);
    setPgStatus(pg.status);
    setEditLang('es');
    setMode('editor');
  };

  const handleSavePage = async (e: React.FormEvent, overrideStatus?: PublishStatus) => {
    e.preventDefault();
    setErrorMsg(null);
    const targetSection = pgSectionId || sortedSections[0]?.id;
    const finalSlug = slugify(pgSlug || pgTitle.es);
    if (!targetSection) {
      setErrorMsg('Creá primero un Área (en el menú Áreas / Secciones) antes de crear páginas.');
      return;
    }
    if (!finalSlug || !pgTitle.es.trim()) {
      setErrorMsg('Completá el título en español y el slug URL de la página.');
      return;
    }

    const tags = pgTagsRaw
      .split(',')
      .map((s) => slugify(s.trim()))
      .filter(Boolean)
      .slice(0, 10);

    const statusToSave = overrideStatus ?? pgStatus;
    const cleanEsBody = sanitizeRichHtml(pgBody.es).slice(0, 20000);
    const cleanPtBody = sanitizeRichHtml(pgBody.pt || pgBody.es).slice(0, 20000);
    const cleanEnBody = sanitizeRichHtml(pgBody.en || pgBody.es).slice(0, 20000);

    setPgSaving(true);
    try {
      const payload = {
        sectionId: targetSection,
        slug: finalSlug,
        title: {
          es: pgTitle.es.trim().slice(0, 140),
          pt: (pgTitle.pt.trim() || pgTitle.es.trim()).slice(0, 140),
          en: (pgTitle.en.trim() || pgTitle.es.trim()).slice(0, 140),
        },
        excerpt: {
          es: pgExcerpt.es.trim().slice(0, 360),
          pt: (pgExcerpt.pt.trim() || pgExcerpt.es.trim()).slice(0, 360),
          en: (pgExcerpt.en.trim() || pgExcerpt.es.trim()).slice(0, 360),
        },
        body: {
          es: cleanEsBody,
          pt: cleanPtBody,
          en: cleanEnBody,
        },
        category: (pgCategory.trim() || 'General').slice(0, 60),
        tags,
        imageUrl: pgImageUrl.trim().slice(0, 500),
        imageMediaId: pgImageMediaId.slice(0, 128),
        seoDescription: {
          es: (pgSeoDesc.es.trim() || pgExcerpt.es.trim()).slice(0, 280),
          pt: (pgSeoDesc.pt.trim() || pgExcerpt.pt.trim() || pgExcerpt.es.trim()).slice(0, 280),
          en: (pgSeoDesc.en.trim() || pgExcerpt.en.trim() || pgExcerpt.es.trim()).slice(0, 280),
        },
        sortOrder: Math.max(0, Number(pgOrder) || 0),
        status: statusToSave,
        updatedAt: serverTimestamp(),
      };

      const parentSecRef = doc(db, 'cmsSections', targetSection);
      const parentSecSnap = await getDoc(parentSecRef);
      if (!parentSecSnap.exists()) {
        const fallbackSec =
          sections.find((s) => s.id === targetSection) ||
          DEFAULT_CMS_SECTIONS.find((s) => s.id === targetSection);
        if (fallbackSec) {
          const { id: _secId, ...secRest } = fallbackSec;
          await setDoc(parentSecRef, {
            ...secRest,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (editingPageId) {
        const pgRef = doc(db, 'cmsPages', editingPageId);
        const existingSnap = await getDoc(pgRef);
        if (existingSnap.exists()) {
          await updateDoc(pgRef, payload);
        } else {
          await setDoc(pgRef, { ...payload, createdAt: serverTimestamp() });
        }
      } else {
        const newId = `pg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        await setDoc(doc(db, 'cmsPages', newId), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }

      setMode('list');
      setNoticeMsg(
        statusToSave === 'published'
          ? 'Página guardada y publicada.'
          : 'Borrador guardado correctamente.'
      );
      window.setTimeout(() => setNoticeMsg(null), 3000);
    } catch (error) {
      setErrorMsg(
        'No se pudo guardar la página. Verificá que el Área padre exista y que el contenido no supere los 20.000 caracteres.'
      );
      handleFirestoreError(error, OperationType.WRITE, 'cmsPages');
    } finally {
      setPgSaving(false);
    }
  };

  const handleDeletePage = async (pg: CmsPage) => {
    try {
      await deleteDoc(doc(db, 'cmsPages', pg.id));
      setConfirmDeleteId(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `cmsPages/${pg.id}`);
    }
  };

  const bumpPageOrder = async (pg: CmsPage, delta: number) => {
    try {
      const pgRef = doc(db, 'cmsPages', pg.id);
      const nextOrder = Math.max(0, pg.sortOrder + delta);
      const existingSnap = await getDoc(pgRef);
      if (existingSnap.exists()) {
        await updateDoc(pgRef, {
          sortOrder: nextOrder,
          updatedAt: serverTimestamp(),
        });
      } else {
        const parentSecRef = doc(db, 'cmsSections', pg.sectionId);
        const parentSecSnap = await getDoc(parentSecRef);
        if (!parentSecSnap.exists()) {
          const fallbackSec =
            sections.find((s) => s.id === pg.sectionId) ||
            DEFAULT_CMS_SECTIONS.find((s) => s.id === pg.sectionId);
          if (fallbackSec) {
            const { id: _secId, ...secRest } = fallbackSec;
            await setDoc(parentSecRef, {
              ...secRest,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
        const { id: _pgId, ...pgRest } = pg;
        await setDoc(pgRef, {
          ...pgRest,
          sortOrder: nextOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `cmsPages/${pg.id}`);
    }
  };

  if (mode === 'editor') {
    const parentSection = sortedSections.find((s) => s.id === (pgSectionId || sortedSections[0]?.id));
    return (
      <form onSubmit={(e) => void handleSavePage(e)} className="ftl-bo-view">
        <div className="ftl-bo-view__header">
          <div className="ftl-bo-view__title-group">
            <button
              type="button"
              className="ftl-button ftl-button--ghost ftl-button--sm"
              onClick={() => setMode('list')}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Volver a Páginas</span>
            </button>
            <div>
              <h2 className="ftl-bo-view__title">
                {editingPageId ? 'Editor de página' : 'Nueva página editorial'}
              </h2>
              <p className="ftl-meta-line ftl-mono">
                /area/{parentSection?.slug || 'sin-area'}/{pgSlug || 'nueva-pagina'}
              </p>
            </div>
          </div>

          <div className="ftl-bo-view__actions">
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
            <button
              type="button"
              className="ftl-button ftl-button--secondary ftl-button--sm"
              disabled={pgSaving}
              onClick={(e) => void handleSavePage(e, 'draft')}
            >
              Guardar borrador
            </button>
            <button
              type="submit"
              className="ftl-button ftl-button--primary ftl-button--sm"
              disabled={pgSaving}
              onClick={() => setPgStatus('published')}
            >
              {pgSaving ? 'Guardando...' : 'Publicar página'}
            </button>
          </div>
        </div>

        {errorMsg && (
          <p className="ftl-form-error" role="alert">
            {errorMsg}
          </p>
        )}

        <div className="ftl-bo-studio">
          {/* Left ~70%: Dedicated Writing Canvas */}
          <div className="ftl-bo-studio__main">
            <div className="ftl-bo-surface ftl-bo-surface--padded">
              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="pg-title">
                  Título de la página ({editLang.toUpperCase()})
                  <HelpTip text="Titular H1 visible en el lector público y en las tarjetas editoriales. Si dejás PT o EN vacíos se toma el texto en ES." />
                </label>
                <input
                  id="pg-title"
                  type="text"
                  className="ftl-input ftl-input--lg"
                  value={pgTitle[editLang]}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPgTitle((prev) => ({ ...prev, [editLang]: val }));
                    if (editLang === 'es' && !editingPageId) setPgSlug(slugify(val));
                  }}
                  placeholder="Ej. Cómo reservar traslados invernales al Cerro Catedral"
                  maxLength={140}
                  required={editLang === 'es'}
                />
              </div>

              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="pg-excerpt">
                  Bajada / Resumen ({editLang.toUpperCase()})
                </label>
                <textarea
                  id="pg-excerpt"
                  rows={2}
                  className="ftl-input"
                  value={pgExcerpt[editLang]}
                  onChange={(e) => setPgExcerpt((prev) => ({ ...prev, [editLang]: e.target.value }))}
                  placeholder="Introducción corta para tarjetas y vista previa de lectura..."
                  maxLength={360}
                />
              </div>

              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="pg-body">
                  Cuerpo de la página ({editLang.toUpperCase()})
                  <HelpTip text="Usá la barra de formato para agregar encabezados H2/H3/H4, negritas, cursivas, listas, citas, enlaces e imágenes de tu Mediateca WebP." />
                </label>
                <RichTextEditor
                  key={`${editingPageId || 'new'}-${editLang}`}
                  id="pg-body"
                  value={pgBody[editLang]}
                  onChange={(html) =>
                    setPgBody((prev) => ({
                      ...prev,
                      [editLang]: html,
                    }))
                  }
                />
              </div>
            </div>
          </div>

          {/* Right ~30%: Page Settings Sidebar */}
          <aside className="ftl-bo-studio__aside">
            <div className="ftl-bo-surface ftl-bo-surface--padded">
              <h3 className="ftl-bo-aside-title">Organización</h3>

              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="pg-status">
                  Estado de publicación
                </label>
                <select
                  id="pg-status"
                  className="ftl-input"
                  value={pgStatus}
                  onChange={(e) => setPgStatus(e.target.value as PublishStatus)}
                >
                  <option value="published">Publicada</option>
                  <option value="draft">Borrador</option>
                </select>
              </div>

              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="pg-sec">
                  Área padre
                </label>
                <select
                  id="pg-sec"
                  className="ftl-input"
                  value={pgSectionId || sortedSections[0]?.id || ''}
                  onChange={(e) => setPgSectionId(e.target.value)}
                  required
                >
                  {sortedSections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.title.es}
                    </option>
                  ))}
                </select>
              </div>

              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="pg-slug">
                  Slug URL
                </label>
                <input
                  id="pg-slug"
                  type="text"
                  className="ftl-input ftl-mono"
                  value={pgSlug}
                  onChange={(e) => setPgSlug(slugify(e.target.value))}
                  maxLength={80}
                  required
                />
              </div>

              <div className="ftl-form-row">
                <div className="ftl-field">
                  <label className="ftl-field__label" htmlFor="pg-cat">
                    Categoría
                  </label>
                  <input
                    id="pg-cat"
                    type="text"
                    className="ftl-input"
                    value={pgCategory}
                    onChange={(e) => setPgCategory(e.target.value)}
                    placeholder="Ej. Guías"
                    maxLength={60}
                    required
                  />
                </div>
                <div className="ftl-field">
                  <label className="ftl-field__label" htmlFor="pg-order">
                    Orden
                  </label>
                  <input
                    id="pg-order"
                    type="number"
                    className="ftl-input ftl-mono"
                    value={pgOrder}
                    min={0}
                    max={999}
                    onChange={(e) => setPgOrder(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="pg-tags">
                  Tags
                  <HelpTip text="Separados por coma (hasta 10). Permiten filtrar páginas desde el sitio público." />
                </label>
                <input
                  id="pg-tags"
                  type="text"
                  className="ftl-input"
                  value={pgTagsRaw}
                  onChange={(e) => setPgTagsRaw(e.target.value)}
                  placeholder="bariloche, nieve, aeropuerto-brc"
                />
              </div>
            </div>

            <div className="ftl-bo-surface ftl-bo-surface--padded">
              <h3 className="ftl-bo-aside-title">Portada y SEO</h3>

              <MediaPickerField
                label="Imagen destacada (WebP)"
                helpText="Recomendado 4:3 o 16:9. Se optimiza automáticamente en WebP."
                mediaId={pgImageMediaId}
                imageUrl={pgImageUrl}
                defaultAspect="16:9"
                defaultMaxWidth={1200}
                onChange={({ mediaId, imageUrl }) => {
                  setPgImageMediaId(mediaId);
                  setPgImageUrl(imageUrl);
                }}
              />

              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="pg-seo">
                  Meta descripción SEO ({editLang.toUpperCase()})
                  <HelpTip text="Si la dejás vacía se hereda el resumen de la página." />
                </label>
                <textarea
                  id="pg-seo"
                  rows={3}
                  className="ftl-input"
                  value={pgSeoDesc[editLang]}
                  onChange={(e) => setPgSeoDesc((prev) => ({ ...prev, [editLang]: e.target.value }))}
                  maxLength={280}
                />
              </div>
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
          <h2 className="ftl-bo-view__title">
            Páginas del CMS
            <HelpTip text="Administrá páginas ordenadas con editor enriquecido (H2/H3/H4, negritas, listas, enlaces e imágenes WebP) dentro de cada Área." />
          </h2>
          <p className="ftl-bo-view__subtitle">
            {pages.length} página(s) registradas en Firestore.
          </p>
        </div>

        <button
          type="button"
          className="ftl-button ftl-button--primary ftl-button--sm"
          onClick={openCreateEditor}
        >
          <Plus size={15} aria-hidden="true" />
          <span>Nueva página</span>
        </button>
      </div>

      {errorMsg && (
        <p className="ftl-form-error" role="alert">
          {errorMsg}
        </p>
      )}
      {noticeMsg && (
        <p className="ftl-inline-status ftl-inline-status--success" role="status">
          <Check size={15} aria-hidden="true" /> {noticeMsg}
        </p>
      )}

      <div className="ftl-bo-surface">
        <div className="ftl-bo-surface__toolbar">
          <div className="ftl-bo-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              className="ftl-bo-search__input"
              placeholder="Buscar por título, categoría o tag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="ftl-inline-pair">
            <select
              className="ftl-input ftl-input--compact"
              value={selectedSectionId}
              onChange={(e) => setSelectedSectionId(e.target.value)}
              aria-label="Filtrar páginas por área"
            >
              <option value="all">Todas las áreas ({pages.length})</option>
              {sortedSections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title.es}
                </option>
              ))}
            </select>

            <select
              className="ftl-input ftl-input--compact"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | PublishStatus)}
              aria-label="Filtrar páginas por estado"
            >
              <option value="all">Todos los estados</option>
              <option value="published">Publicadas</option>
              <option value="draft">Borradores</option>
            </select>
          </div>
        </div>

        {filteredPages.length === 0 ? (
          <p className="ftl-empty-state">No hay páginas para los filtros seleccionados.</p>
        ) : (
          <div className="ftl-admin-table-wrap">
            <table className="ftl-table">
              <thead>
                <tr>
                  <th>Orden</th>
                  <th>Título</th>
                  <th>Área / Categoría</th>
                  <th>Tags</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredPages.map((pg) => {
                  const sec = sortedSections.find((s) => s.id === pg.sectionId);
                  return (
                    <tr key={pg.id}>
                      <td className="ftl-mono">#{pg.sortOrder}</td>
                      <td>
                        <strong>{pg.title.es}</strong>
                        <div className="ftl-meta-line ftl-mono">/{pg.slug}</div>
                      </td>
                      <td>
                        <div>{sec?.title.es || pg.sectionId}</div>
                        <div className="ftl-meta-line">{pg.category}</div>
                      </td>
                      <td className="ftl-meta-line">{pg.tags.join(', ') || '—'}</td>
                      <td>
                        <span
                          className={`ftl-status ftl-status--${
                            pg.status === 'published' ? 'confirmed' : 'cancelled'
                          }`}
                        >
                          {pg.status === 'published' ? 'Publicada' : 'Borrador'}
                        </span>
                      </td>
                      <td>
                        {confirmDeleteId === pg.id ? (
                          <div className="ftl-table-actions">
                            <button
                              type="button"
                              className="ftl-button ftl-button--danger-ghost ftl-button--sm"
                              onClick={() => void handleDeletePage(pg)}
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              className="ftl-button ftl-button--ghost ftl-button--sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <div className="ftl-table-actions">
                            <button
                              type="button"
                              className="ftl-icon-btn"
                              onClick={() => void bumpPageOrder(pg, -1)}
                              aria-label="Subir orden"
                              title="Subir orden"
                            >
                              <ArrowUp size={15} />
                            </button>
                            <button
                              type="button"
                              className="ftl-icon-btn"
                              onClick={() => void bumpPageOrder(pg, 1)}
                              aria-label="Bajar orden"
                              title="Bajar orden"
                            >
                              <ArrowDown size={15} />
                            </button>
                            {sec && pg.status === 'published' && (
                              <button
                                type="button"
                                className="ftl-icon-btn"
                                onClick={() => navigate(`/area/${sec.slug}/${pg.slug}`)}
                                aria-label="Ver página pública"
                                title="Ver página pública"
                              >
                                <ExternalLink size={15} />
                              </button>
                            )}
                            <button
                              type="button"
                              className="ftl-button ftl-button--ghost ftl-button--sm"
                              onClick={() => openEditEditor(pg)}
                            >
                              <Edit3 size={14} aria-hidden="true" />
                              <span>Editar</span>
                            </button>
                            <button
                              type="button"
                              className="ftl-icon-btn ftl-icon-btn--danger"
                              onClick={() => setConfirmDeleteId(pg.id)}
                              aria-label="Eliminar página"
                              title="Eliminar página"
                            >
                              <Trash2 size={15} />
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
        )}
      </div>
    </div>
  );
};
