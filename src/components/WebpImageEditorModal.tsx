import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Upload, X, Check, Scissors, Sliders } from 'lucide-react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { formatBytes } from '../utils/themeAndSeo';
import { HelpTip } from './HelpTip';
import type { MediaAsset } from '../types';

export type AspectPreset = 'free' | '16:9' | '4:3' | '1:1' | '3:1';

const ASPECT_MAP: Record<AspectPreset, number | null> = {
  free: null,
  '16:9': 16 / 9,
  '4:3': 4 / 3,
  '1:1': 1,
  '3:1': 3,
};

const MAX_DATA_URL_CHARS = 475000; // Matches Firestore rule <= 480000 (~350KB binary WebP)

interface WebpImageEditorModalProps {
  open: boolean;
  onClose: () => void;
  defaultAspect?: AspectPreset;
  defaultMaxWidth?: number;
  existingAsset?: MediaAsset | null;
  onSaved: (asset: MediaAsset) => void;
}

export const WebpImageEditorModal: React.FC<WebpImageEditorModalProps> = ({
  open,
  onClose,
  defaultAspect = '4:3',
  defaultMaxWidth = 1080,
  existingAsset = null,
  onSaved,
}) => {
  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [originalBytes, setOriginalBytes] = useState<number>(0);
  const [name, setName] = useState<string>('');
  const [altText, setAltText] = useState<string>('');
  const [aspectPreset, setAspectPreset] = useState<AspectPreset>(defaultAspect);
  const [maxWidth, setMaxWidth] = useState<number>(defaultMaxWidth);
  const [quality, setQuality] = useState<number>(0.78);
  const [zoom, setZoom] = useState<number>(1);
  const [panX, setPanX] = useState<number>(0); // -100 to 100
  const [panY, setPanY] = useState<number>(0); // -100 to 100

  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [outputDims, setOutputDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [outputBytes, setOutputBytes] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const dragRef = useRef<{ active: boolean; startX: number; startY: number; basePanX: number; basePanY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    basePanX: 0,
    basePanY: 0,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setZoom(1);
    setPanX(0);
    setPanY(0);
    if (existingAsset) {
      setName(existingAsset.name);
      setAltText(existingAsset.altText);
      setQuality(existingAsset.quality || 0.78);
      setMaxWidth(Math.min(1600, Math.max(128, existingAsset.width || defaultMaxWidth)));
      setAspectPreset((existingAsset.aspectPreset as AspectPreset) || defaultAspect);
      setOriginalBytes(existingAsset.sizeBytes);
      setSourceUrl(existingAsset.dataUrl);
    } else {
      setName('');
      setAltText('');
      setQuality(0.78);
      setMaxWidth(defaultMaxWidth);
      setAspectPreset(defaultAspect);
      setOriginalBytes(0);
      setSourceUrl('');
      setSourceImage(null);
      setPreviewDataUrl('');
      setOutputBytes(0);
    }
  }, [open, existingAsset, defaultAspect, defaultMaxWidth]);

  useEffect(() => {
    if (!sourceUrl) {
      setSourceImage(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setSourceImage(img);
    img.onerror = () => setErrorMsg('No se pudo leer el archivo de imagen seleccionado.');
    img.src = sourceUrl;
  }, [sourceUrl]);

  const renderWebp = useCallback(() => {
    if (!sourceImage || !canvasRef.current) return;
    const natW = sourceImage.naturalWidth || sourceImage.width;
    const natH = sourceImage.naturalHeight || sourceImage.height;
    if (!natW || !natH) return;

    const targetRatio = ASPECT_MAP[aspectPreset] ?? natW / natH;
    let cropW = natW;
    let cropH = natH;
    if (natW / natH > targetRatio) {
      cropW = natH * targetRatio;
      cropH = natH;
    } else {
      cropW = natW;
      cropH = natW / targetRatio;
    }

    const zoomedW = cropW / zoom;
    const zoomedH = cropH / zoom;
    const maxShiftX = Math.max(0, (natW - zoomedW) / 2);
    const maxShiftY = Math.max(0, (natH - zoomedH) / 2);

    const sx = (natW - zoomedW) / 2 + (panX / 100) * maxShiftX;
    const sy = (natH - zoomedH) / 2 + (panY / 100) * maxShiftY;

    const outW = Math.max(16, Math.min(maxWidth, Math.round(zoomedW)));
    const outH = Math.max(16, Math.round(outW / targetRatio));

    const canvas = canvasRef.current;
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, outW, outH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sourceImage, sx, sy, zoomedW, zoomedH, 0, 0, outW, outH);

    const dataUrl = canvas.toDataURL('image/webp', quality);
    if (!dataUrl.startsWith('data:image/webp;base64,')) {
      setErrorMsg('Tu navegador no soporta exportación WebP en canvas.');
      return;
    }
    const base64Len = dataUrl.length - 'data:image/webp;base64,'.length;
    const approxBytes = Math.round((base64Len * 3) / 4);

    setPreviewDataUrl(dataUrl);
    setOutputDims({ w: outW, h: outH });
    setOutputBytes(approxBytes);
  }, [sourceImage, aspectPreset, zoom, panX, panY, maxWidth, quality]);

  useEffect(() => {
    renderWebp();
  }, [renderWebp]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Seleccioná un archivo de imagen válido (JPG, PNG, WebP o GIF).');
      return;
    }
    setErrorMsg(null);
    setOriginalBytes(file.size);
    if (!name) {
      const base = file.name.replace(/\.[^.]+$/, '').slice(0, 80);
      setName(base);
      if (!altText) setAltText(base);
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSourceUrl(reader.result);
        setZoom(1);
        setPanX(0);
        setPanY(0);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (zoom <= 1 && aspectPreset === 'free') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      basePanX: panX,
      basePanY: panY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPanX(Math.max(-100, Math.min(100, Math.round(dragRef.current.basePanX - dx * 0.6))));
    setPanY(Math.max(-100, Math.min(100, Math.round(dragRef.current.basePanY - dy * 0.6))));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleSave = async () => {
    if (!previewDataUrl) {
      setErrorMsg('Subí o seleccioná una imagen antes de guardar.');
      return;
    }
    if (!name.trim()) {
      setErrorMsg('Ingresá un nombre descriptivo para la imagen.');
      return;
    }
    if (previewDataUrl.length > MAX_DATA_URL_CHARS || outputBytes > 355000) {
      setErrorMsg(
        'La imagen supera el límite seguro de 350 KB para Firestore. Bajá un poco la calidad WebP o el ancho máximo.'
      );
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      const cleanName = name.trim().slice(0, 120);
      const cleanAlt = (altText.trim() || cleanName).slice(0, 180);

      if (existingAsset) {
        const ref = doc(db, 'media', existingAsset.id);
        await updateDoc(ref, {
          name: cleanName,
          dataUrl: previewDataUrl,
          width: outputDims.w,
          height: outputDims.h,
          sizeBytes: outputBytes,
          quality: Number(quality.toFixed(2)),
          aspectPreset,
          altText: cleanAlt,
          updatedAt: serverTimestamp(),
        });
        onSaved({
          ...existingAsset,
          name: cleanName,
          dataUrl: previewDataUrl,
          width: outputDims.w,
          height: outputDims.h,
          sizeBytes: outputBytes,
          quality: Number(quality.toFixed(2)),
          aspectPreset,
          altText: cleanAlt,
        });
      } else {
        const newId = `med_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
        const ref = doc(db, 'media', newId);
        await setDoc(ref, {
          name: cleanName,
          dataUrl: previewDataUrl,
          width: outputDims.w,
          height: outputDims.h,
          sizeBytes: outputBytes,
          quality: Number(quality.toFixed(2)),
          aspectPreset,
          altText: cleanAlt,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onSaved({
          id: newId,
          name: cleanName,
          dataUrl: previewDataUrl,
          width: outputDims.w,
          height: outputDims.h,
          sizeBytes: outputBytes,
          quality: Number(quality.toFixed(2)),
          aspectPreset,
          altText: cleanAlt,
        });
      }
      onClose();
    } catch (error) {
      setErrorMsg('No se pudo guardar la imagen en Firestore. Verificá tus permisos de administrador.');
      handleFirestoreError(error, existingAsset ? OperationType.UPDATE : OperationType.CREATE, 'media');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  const isOverLimit = previewDataUrl.length > MAX_DATA_URL_CHARS || outputBytes > 355000;
  const savedPct =
    originalBytes > 0 && outputBytes > 0
      ? Math.round(((originalBytes - outputBytes) / originalBytes) * 100)
      : 0;

  return (
    <div className="ftl-modal-backdrop" role="dialog" aria-modal="true" aria-label="Editor de imagen WebP">
      <div className="ftl-modal ftl-modal--wide ftl-webp-editor">
        <div className="ftl-modal__header">
          <h3 className="ftl-modal__title">
            {existingAsset ? 'Reemplazar y re-comprimir imagen (WebP)' : 'Subir, recortar y comprimir a WebP'}
          </h3>
          <button type="button" className="ftl-icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>

        <div className="ftl-webp-editor__body">
          <div className="ftl-webp-editor__stage">
            <div className="ftl-webp-editor__canvas-wrap">
              {sourceImage ? (
                <canvas
                  ref={canvasRef}
                  className="ftl-webp-editor__canvas"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                />
              ) : (
                <button
                  type="button"
                  className="ftl-webp-editor__dropzone"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={28} />
                  <span>Seleccionar imagen desde tu equipo</span>
                  <span className="ftl-webp-editor__dropzone-sub">JPG, PNG, WebP o GIF · Conversión automática a WebP</span>
                </button>
              )}
            </div>

            <div className="ftl-webp-editor__toolbar">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="ftl-sr-only"
              />
              <button
                type="button"
                className="ftl-button ftl-button--secondary ftl-button--sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={15} />
                {sourceImage ? 'Cambiar archivo' : 'Elegir archivo'}
              </button>

              {outputDims.w > 0 && (
                <div className="ftl-webp-editor__metrics">
                  <span>{outputDims.w}×{outputDims.h}px</span>
                  <span aria-hidden="true">·</span>
                  <span className={isOverLimit ? 'ftl-text-danger' : ''}>
                    WebP: {formatBytes(outputBytes)}
                  </span>
                  {originalBytes > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        Original: {formatBytes(originalBytes)} ({savedPct >= 0 ? `-${savedPct}%` : `+${Math.abs(savedPct)}%`})
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="ftl-webp-editor__controls">
            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="webp-name">
                Nombre del archivo
                <HelpTip text="Nombre interno para identificar esta imagen dentro de la Mediateca de /admin." />
              </label>
              <input
                id="webp-name"
                type="text"
                className="ftl-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. hero-nahuel-huapi"
                maxLength={120}
              />
            </div>

            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="webp-alt">
                Texto alternativo (SEO / accesibilidad)
                <HelpTip text="Descripción breve de la imagen para buscadores y lectores de pantalla." />
              </label>
              <input
                id="webp-alt"
                type="text"
                className="ftl-input"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Ej. Vehículo Fedetelleva en Av. Bustillo, Bariloche"
                maxLength={180}
              />
            </div>

            <div className="ftl-field">
              <span className="ftl-field__label">
                <Scissors size={14} aria-hidden="true" /> Recorte (relación de aspecto)
                <HelpTip text="Elegí 16:9 para Hero, 4:3 para servicios/rutas/páginas, 1:1 para ícono/favicon o 3:1 para logo horizontal." />
              </span>
              <div className="ftl-segmented">
                {(['free', '16:9', '4:3', '1:1', '3:1'] as AspectPreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`ftl-segmented__btn${aspectPreset === preset ? ' ftl-segmented__btn--active' : ''}`}
                    onClick={() => {
                      setAspectPreset(preset);
                      setPanX(0);
                      setPanY(0);
                    }}
                  >
                    {preset === 'free' ? 'Libre' : preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="webp-zoom">
                Zoom de encuadre ({zoom.toFixed(2)}x)
                <HelpTip text="Aumentá el zoom y arrastrá la vista previa o mové los controles X/Y para centrar el recorte." />
              </label>
              <input
                id="webp-zoom"
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="ftl-range"
              />
            </div>

            <div className="ftl-form-row">
              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="webp-panx">
                  Encuadre horizontal ({panX}%)
                </label>
                <input
                  id="webp-panx"
                  type="range"
                  min={-100}
                  max={100}
                  step={2}
                  value={panX}
                  onChange={(e) => setPanX(Number(e.target.value))}
                  className="ftl-range"
                />
              </div>
              <div className="ftl-field">
                <label className="ftl-field__label" htmlFor="webp-pany">
                  Encuadre vertical ({panY}%)
                </label>
                <input
                  id="webp-pany"
                  type="range"
                  min={-100}
                  max={100}
                  step={2}
                  value={panY}
                  onChange={(e) => setPanY(Number(e.target.value))}
                  className="ftl-range"
                />
              </div>
            </div>

            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="webp-quality">
                <Sliders size={14} aria-hidden="true" /> Compresión WebP ({Math.round(quality * 100)}%)
                <HelpTip text="Valores entre 65% y 82% logran excelente nitidez ocupando muy pocos KB en Firestore." />
              </label>
              <input
                id="webp-quality"
                type="range"
                min={0.15}
                max={0.95}
                step={0.02}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="ftl-range"
              />
            </div>

            <div className="ftl-field">
              <label className="ftl-field__label" htmlFor="webp-maxw">
                Ancho máximo ({maxWidth}px)
                <HelpTip text="Para favicon usá 128px; para logo 480px; para tarjetas 960px; para portada Hero hasta 1440px." />
              </label>
              <select
                id="webp-maxw"
                className="ftl-input"
                value={maxWidth}
                onChange={(e) => setMaxWidth(Number(e.target.value))}
              >
                <option value={128}>128px (Favicon / Ícono)</option>
                <option value={480}>480px (Logo)</option>
                <option value={720}>720px (Compacta)</option>
                <option value={960}>960px (Tarjeta / Página)</option>
                <option value={1280}>1280px (HD Estándar)</option>
                <option value={1440}>1440px (Portada Hero)</option>
              </select>
            </div>

            {errorMsg && <p className="ftl-form-error" role="alert">{errorMsg}</p>}
          </div>
        </div>

        <div className="ftl-modal__footer">
          <button type="button" className="ftl-button ftl-button--ghost" onClick={onClose}>
            Cancelar
          </button>
          <button
            type="button"
            className="ftl-button ftl-button--primary"
            disabled={saving || !previewDataUrl || isOverLimit}
            onClick={handleSave}
          >
            <Check size={16} />
            {saving ? 'Guardando WebP...' : existingAsset ? 'Actualizar en Mediateca' : 'Guardar WebP en Mediateca'}
          </button>
        </div>
      </div>
    </div>
  );
};
