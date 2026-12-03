import React, { useMemo, useState } from 'react';
import { HardDrive, RefreshCw, Trash2, Upload } from 'lucide-react';
import { deleteDoc, doc } from 'firebase/firestore';
import { useApp } from '../../context/AppContext';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { formatBytes } from '../../utils/themeAndSeo';
import { HelpTip } from '../HelpTip';
import { WebpImageEditorModal } from '../WebpImageEditorModal';
import type { MediaAsset } from '../../types';

const RECOMMENDED_BUDGET_BYTES = 10 * 1024 * 1024; // 10 MB soft budget indicator

export const AdminMediaTab: React.FC = () => {
  const { mediaList, siteContent, pages, services, routes } = useApp();
  const [filter, setFilter] = useState<'all' | 'used' | 'unused'>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<MediaAsset | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const usageMap = useMemo<Record<string, string[]>>(() => {
    const map: Record<string, string[]> = {};
    const track = (id: string | undefined, label: string) => {
      if (!id) return;
      if (!map[id]) map[id] = [];
      map[id].push(label);
    };
    track(siteContent.logoMediaId, 'Logo');
    track(siteContent.faviconMediaId, 'Favicon');
    track(siteContent.hero.imageMediaId, 'Hero');
    track(siteContent.seo.ogMediaId, 'Open Graph');
    services.forEach((s) => track(s.imageMediaId, `Servicio: ${s.name.es}`));
    routes.forEach((r) => track(r.imageMediaId, `Ruta: ${r.title.es}`));
    pages.forEach((p) => track(p.imageMediaId, `Página: ${p.title.es}`));
    return map;
  }, [siteContent, services, routes, pages]);

  const totalBytes = useMemo(
    () => mediaList.reduce((acc, item) => acc + (item.sizeBytes || 0), 0),
    [mediaList]
  );

  const unusedCount = useMemo(
    () => mediaList.filter((m) => !usageMap[m.id]?.length).length,
    [mediaList, usageMap]
  );

  const filteredMedia = useMemo(() => {
    return mediaList.filter((item) => {
      const used = Boolean(usageMap[item.id]?.length);
      if (filter === 'used') return used;
      if (filter === 'unused') return !used;
      return true;
    });
  }, [mediaList, usageMap, filter]);

  const pctBudget = Math.min(100, Math.round((totalBytes / RECOMMENDED_BUDGET_BYTES) * 100));

  const handleDelete = async (asset: MediaAsset) => {
    setDeletingId(asset.id);
    try {
      await deleteDoc(doc(db, 'media', asset.id));
      setConfirmDeleteId(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `media/${asset.id}`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="ftl-bo-view">
      <div className="ftl-bo-view__header">
        <div>
          <h2 className="ftl-bo-view__title">
            <HardDrive size={19} aria-hidden="true" />
            <span>Mediateca WebP (Firestore)</span>
            <HelpTip text="Todas las imágenes subidas se guardan comprimidas en WebP (máx. 350 KB por imagen). Borrá las imágenes sin usar o re-comprimilas para mantener liviana tu base Firestore." />
          </h2>
          <p className="ftl-bo-view__subtitle">
            <span className="ftl-mono">{formatBytes(totalBytes)}</span> / 10 MB recomendados ·{' '}
            {mediaList.length} archivos WebP · {unusedCount} sin usar
          </p>
        </div>
        <button
          type="button"
          className="ftl-button ftl-button--primary ftl-button--sm"
          onClick={() => {
            setEditingAsset(null);
            setEditorOpen(true);
          }}
        >
          <Upload size={15} aria-hidden="true" />
          <span>Subir nueva imagen WebP</span>
        </button>
      </div>

      <div className="ftl-bo-surface ftl-bo-surface--padded">

        <div className="ftl-storage-bar" role="progressbar" aria-valuenow={pctBudget} aria-valuemin={0} aria-valuemax={100}>
          <div
            className={`ftl-storage-bar__fill${pctBudget > 80 ? ' ftl-storage-bar__fill--warn' : ''}`}
            style={{ width: `${Math.max(pctBudget, mediaList.length > 0 ? 2 : 0)}%` }}
          />
        </div>

        <div className="ftl-admin-toolbar">
          <div className="ftl-segmented">
            <button
              type="button"
              className={`ftl-segmented__btn${filter === 'all' ? ' ftl-segmented__btn--active' : ''}`}
              onClick={() => setFilter('all')}
            >
              Todas ({mediaList.length})
            </button>
            <button
              type="button"
              className={`ftl-segmented__btn${filter === 'used' ? ' ftl-segmented__btn--active' : ''}`}
              onClick={() => setFilter('used')}
            >
              En uso ({mediaList.length - unusedCount})
            </button>
            <button
              type="button"
              className={`ftl-segmented__btn${filter === 'unused' ? ' ftl-segmented__btn--active' : ''}`}
              onClick={() => setFilter('unused')}
            >
              Sin usar ({unusedCount})
            </button>
          </div>
        </div>

        {filteredMedia.length === 0 ? (
          <p className="ftl-empty-state">
            No hay imágenes en esta vista. Subí tu primera foto optimizada a WebP para reutilizarla en todo el sitio.
          </p>
        ) : (
          <div className="ftl-media-grid">
            {filteredMedia.map((asset) => {
              const uses = usageMap[asset.id] || [];
              return (
                <article key={asset.id} className="ftl-media-card">
                  <div className="ftl-media-card__preview">
                    <img src={asset.dataUrl} alt={asset.altText} />
                  </div>
                  <div className="ftl-media-card__body">
                    <strong className="ftl-media-card__name">{asset.name}</strong>
                    <p className="ftl-meta-line">
                      <span className="ftl-mono">{formatBytes(asset.sizeBytes)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="ftl-mono">
                        {asset.width}×{asset.height}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>WebP {Math.round(asset.quality * 100)}%</span>
                    </p>
                    <p className="ftl-meta-line">
                      {uses.length > 0 ? `En uso: ${uses.join(', ')}` : 'Sin referencias activas'}
                    </p>

                    {confirmDeleteId === asset.id ? (
                      <div className="ftl-media-card__confirm">
                        <span className="ftl-text-danger">
                          {uses.length > 0
                            ? 'Está en uso. ¿Borrar igual?'
                            : '¿Eliminar y liberar espacio?'}
                        </span>
                        <div className="ftl-media-card__actions">
                          <button
                            type="button"
                            className="ftl-button ftl-button--ghost ftl-button--sm"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            No
                          </button>
                          <button
                            type="button"
                            className="ftl-button ftl-button--danger ftl-button--sm"
                            disabled={deletingId === asset.id}
                            onClick={() => void handleDelete(asset)}
                          >
                            Sí, borrar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="ftl-media-card__actions">
                        <button
                          type="button"
                          className="ftl-button ftl-button--secondary ftl-button--sm"
                          onClick={() => {
                            setEditingAsset(asset);
                            setEditorOpen(true);
                          }}
                        >
                          <RefreshCw size={14} aria-hidden="true" />
                          <span>Cambiar / Comprimir</span>
                        </button>
                        <button
                          type="button"
                          className="ftl-button ftl-button--danger-ghost ftl-button--sm"
                          onClick={() => setConfirmDeleteId(asset.id)}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          <span>Borrar</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <WebpImageEditorModal
        open={editorOpen}
        onClose={() => {
          setEditorOpen(false);
          setEditingAsset(null);
        }}
        existingAsset={editingAsset}
        onSaved={() => {
          setEditingAsset(null);
        }}
      />
    </div>
  );
};
