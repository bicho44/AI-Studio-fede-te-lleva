import React, { useState } from 'react';
import { Image as ImageIcon, Upload, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatBytes } from '../../utils/themeAndSeo';
import { HelpTip } from '../HelpTip';
import { SmartImage } from '../SmartImage';
import { WebpImageEditorModal, type AspectPreset } from '../WebpImageEditorModal';

interface MediaPickerFieldProps {
  label: string;
  helpText: string;
  mediaId: string;
  imageUrl: string;
  defaultAspect?: AspectPreset;
  defaultMaxWidth?: number;
  onChange: (next: { mediaId: string; imageUrl: string }) => void;
}

export const MediaPickerField: React.FC<MediaPickerFieldProps> = ({
  label,
  helpText,
  mediaId,
  imageUrl,
  defaultAspect = '4:3',
  defaultMaxWidth = 960,
  onChange,
}) => {
  const { mediaList, resolveMediaUrl } = useApp();
  const [editorOpen, setEditorOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const previewUrl = resolveMediaUrl(mediaId, imageUrl);

  return (
    <div className="ftl-field">
      <span className="ftl-field__label">
        {label}
        <HelpTip text={helpText} />
      </span>

      <div className="ftl-media-picker">
        <div className="ftl-media-picker__thumb">
          {previewUrl ? (
            <SmartImage src={previewUrl} alt={label} className="ftl-media-picker__img" />
          ) : (
            <span className="ftl-media-picker__empty">Sin imagen</span>
          )}
        </div>

        <div className="ftl-media-picker__actions">
          <div className="ftl-media-picker__btns">
            <button
              type="button"
              className="ftl-button ftl-button--secondary ftl-button--sm"
              onClick={() => setEditorOpen(true)}
            >
              <Upload size={14} aria-hidden="true" />
              <span>Subir WebP</span>
            </button>
            <button
              type="button"
              className="ftl-button ftl-button--ghost ftl-button--sm"
              onClick={() => setLibraryOpen((prev) => !prev)}
            >
              <ImageIcon size={14} aria-hidden="true" />
              <span>Elegir de Mediateca ({mediaList.length})</span>
            </button>
            {(mediaId || imageUrl) && (
              <button
                type="button"
                className="ftl-button ftl-button--danger-ghost ftl-button--sm"
                onClick={() => onChange({ mediaId: '', imageUrl: '' })}
              >
                <X size={14} aria-hidden="true" />
                <span>Quitar</span>
              </button>
            )}
          </div>

          <input
            type="text"
            className="ftl-input ftl-input--sm"
            value={imageUrl}
            onChange={(e) => onChange({ mediaId: '', imageUrl: e.target.value })}
            placeholder="URL directa o vacía si usás Mediateca WebP"
            maxLength={500}
          />
        </div>
      </div>

      {libraryOpen && (
        <div className="ftl-media-picker__grid">
          {mediaList.length === 0 ? (
            <p className="ftl-meta-line">Todavía no hay imágenes WebP en la Mediateca.</p>
          ) : (
            mediaList.map((asset) => (
              <button
                key={asset.id}
                type="button"
                className={`ftl-media-picker__option${mediaId === asset.id ? ' ftl-media-picker__option--selected' : ''}`}
                onClick={() => {
                  onChange({ mediaId: asset.id, imageUrl: '' });
                  setLibraryOpen(false);
                }}
              >
                <img src={asset.dataUrl} alt={asset.altText} />
                <span className="ftl-media-picker__option-meta">
                  <strong>{asset.name}</strong>
                  <span className="ftl-mono">{formatBytes(asset.sizeBytes)}</span>
                </span>
              </button>
            ))
          )}
        </div>
      )}

      <WebpImageEditorModal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        defaultAspect={defaultAspect}
        defaultMaxWidth={defaultMaxWidth}
        onSaved={(asset) => {
          onChange({ mediaId: asset.id, imageUrl: '' });
        }}
      />
    </div>
  );
};
