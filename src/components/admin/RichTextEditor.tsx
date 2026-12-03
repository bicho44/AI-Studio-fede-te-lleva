import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bold,
  Code2,
  Eye,
  Heading2,
  Heading3,
  Heading4,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  Redo2,
  RemoveFormatting,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { normalizeRichTextInput, sanitizeRichHtml } from '../../utils/richText';

interface RichTextEditorProps {
  id?: string;
  value: string;
  onChange: (nextHtml: string) => void;
  placeholder?: string;
  maxLength?: number;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  id,
  value,
  onChange,
  placeholder = 'Escribí el contenido editorial con subtítulos, negritas, listas e imágenes...',
  maxLength = 20000,
}) => {
  const { mediaList } = useApp();
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastEmittedRef = useRef<string>('');
  const savedRangeRef = useRef<Range | null>(null);

  const [mode, setMode] = useState<'visual' | 'html'>('visual');
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkText, setLinkText] = useState('');
  const [mediaPopoverOpen, setMediaPopoverOpen] = useState(false);

  // Sync incoming value when switching page/language or toggling back from HTML mode
  useEffect(() => {
    if (mode !== 'visual') return;
    const el = editorRef.current;
    if (!el) return;
    if (value !== lastEmittedRef.current) {
      const normalized = normalizeRichTextInput(value);
      el.innerHTML = normalized;
      lastEmittedRef.current = value;
    }
  }, [value, mode]);

  const emitFromDom = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    const raw = el.innerHTML;
    const cleaned = sanitizeRichHtml(raw).slice(0, maxLength);
    lastEmittedRef.current = cleaned;
    onChange(cleaned);
  }, [maxLength, onChange]);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const runCommand = (cmd: string, cmdValue?: string) => {
    if (mode !== 'visual') return;
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(cmd, false, cmdValue);
    emitFromDom();
  };

  const handleOpenLinkPopover = () => {
    saveSelection();
    const sel = window.getSelection();
    setLinkText(sel ? sel.toString().trim() : '');
    setLinkUrl('https://');
    setMediaPopoverOpen(false);
    setLinkPopoverOpen((prev) => !prev);
  };

  const handleInsertLink = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = linkUrl.trim();
    if (!trimmed) return;
    restoreSelection();
    const sel = window.getSelection();
    if (sel && sel.toString().trim().length > 0) {
      document.execCommand('createLink', false, trimmed);
    } else {
      const label = (linkText.trim() || trimmed).replace(/[<>]/g, '');
      const safeHref = trimmed.replace(/"/g, '&quot;');
      document.execCommand(
        'insertHTML',
        false,
        `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${label}</a>`
      );
    }
    emitFromDom();
    setLinkPopoverOpen(false);
  };

  const handleOpenMediaPopover = () => {
    saveSelection();
    setLinkPopoverOpen(false);
    setMediaPopoverOpen((prev) => !prev);
  };

  const handleInsertMedia = (dataUrl: string, altText: string) => {
    restoreSelection();
    const safeAlt = (altText || 'Imagen editorial').replace(/"/g, '&quot;');
    document.execCommand(
      'insertHTML',
      false,
      `<p><img src="${dataUrl}" alt="${safeAlt}" /></p><p><br></p>`
    );
    emitFromDom();
    setMediaPopoverOpen(false);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');
    const safe = html ? sanitizeRichHtml(html) : normalizeRichTextInput(text);
    document.execCommand('insertHTML', false, safe);
    emitFromDom();
  };

  const handleSwitchMode = (nextMode: 'visual' | 'html') => {
    if (nextMode === mode) return;
    if (mode === 'visual') {
      emitFromDom();
    } else {
      const cleaned = sanitizeRichHtml(value).slice(0, maxLength);
      lastEmittedRef.current = '';
      onChange(cleaned);
    }
    setLinkPopoverOpen(false);
    setMediaPopoverOpen(false);
    setMode(nextMode);
  };

  const charCount = value.length;

  return (
    <div className="ftl-rte">
      <div className="ftl-rte__toolbar" role="toolbar" aria-label="Formato de contenido">
        <div className="ftl-rte__group">
          <button
            type="button"
            className="ftl-rte__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('formatBlock', 'P')}
            disabled={mode !== 'visual'}
            title="Párrafo normal"
            aria-label="Párrafo normal"
          >
            <Pilcrow size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="ftl-rte__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('formatBlock', 'H2')}
            disabled={mode !== 'visual'}
            title="Encabezado H2"
            aria-label="Encabezado H2"
          >
            <Heading2 size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="ftl-rte__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('formatBlock', 'H3')}
            disabled={mode !== 'visual'}
            title="Subtítulo H3"
            aria-label="Subtítulo H3"
          >
            <Heading3 size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="ftl-rte__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('formatBlock', 'H4')}
            disabled={mode !== 'visual'}
            title="Subtítulo H4"
            aria-label="Subtítulo H4"
          >
            <Heading4 size={15} aria-hidden="true" />
          </button>
        </div>

        <span className="ftl-rte__sep" aria-hidden="true" />

        <div className="ftl-rte__group">
          <button
            type="button"
            className="ftl-rte__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('bold')}
            disabled={mode !== 'visual'}
            title="Negrita (Ctrl+B)"
            aria-label="Negrita"
          >
            <Bold size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="ftl-rte__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('italic')}
            disabled={mode !== 'visual'}
            title="Cursiva (Ctrl+I)"
            aria-label="Cursiva"
          >
            <Italic size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="ftl-rte__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('underline')}
            disabled={mode !== 'visual'}
            title="Subrayado (Ctrl+U)"
            aria-label="Subrayado"
          >
            <Underline size={15} aria-hidden="true" />
          </button>
        </div>

        <span className="ftl-rte__sep" aria-hidden="true" />

        <div className="ftl-rte__group">
          <button
            type="button"
            className="ftl-rte__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('insertUnorderedList')}
            disabled={mode !== 'visual'}
            title="Lista con viñetas"
            aria-label="Lista con viñetas"
          >
            <List size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="ftl-rte__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('insertOrderedList')}
            disabled={mode !== 'visual'}
            title="Lista numerada"
            aria-label="Lista numerada"
          >
            <ListOrdered size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="ftl-rte__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('formatBlock', 'BLOCKQUOTE')}
            disabled={mode !== 'visual'}
            title="Cita destacada"
            aria-label="Cita destacada"
          >
            <Quote size={15} aria-hidden="true" />
          </button>
        </div>

        <span className="ftl-rte__sep" aria-hidden="true" />

        <div className="ftl-rte__group">
          <button
            type="button"
            className={`ftl-rte__btn${linkPopoverOpen ? ' ftl-rte__btn--active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleOpenLinkPopover}
            disabled={mode !== 'visual'}
            title="Insertar enlace"
            aria-label="Insertar enlace"
          >
            <LinkIcon size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`ftl-rte__btn${mediaPopoverOpen ? ' ftl-rte__btn--active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleOpenMediaPopover}
            disabled={mode !== 'visual'}
            title="Insertar imagen de Mediateca WebP"
            aria-label="Insertar imagen de Mediateca WebP"
          >
            <ImageIcon size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="ftl-rte__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('removeFormat')}
            disabled={mode !== 'visual'}
            title="Limpiar formato"
            aria-label="Limpiar formato"
          >
            <RemoveFormatting size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="ftl-rte__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('undo')}
            disabled={mode !== 'visual'}
            title="Deshacer"
            aria-label="Deshacer"
          >
            <Undo2 size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="ftl-rte__btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('redo')}
            disabled={mode !== 'visual'}
            title="Rehacer"
            aria-label="Rehacer"
          >
            <Redo2 size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="ftl-rte__mode-switch">
          <button
            type="button"
            className={`ftl-rte__mode-btn${mode === 'visual' ? ' ftl-rte__mode-btn--active' : ''}`}
            onClick={() => handleSwitchMode('visual')}
          >
            <Eye size={13} aria-hidden="true" />
            <span>Visual</span>
          </button>
          <button
            type="button"
            className={`ftl-rte__mode-btn${mode === 'html' ? ' ftl-rte__mode-btn--active' : ''}`}
            onClick={() => handleSwitchMode('html')}
          >
            <Code2 size={13} aria-hidden="true" />
            <span>HTML</span>
          </button>
        </div>
      </div>

      {linkPopoverOpen && (
        <form className="ftl-rte__popover" onSubmit={handleInsertLink}>
          <div className="ftl-rte__popover-fields">
            <input
              type="url"
              className="ftl-input ftl-input--sm"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://fedetelleva.com.ar/..."
              required
            />
            <input
              type="text"
              className="ftl-input ftl-input--sm"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              placeholder="Texto del enlace (opcional si hay selección)"
            />
          </div>
          <div className="ftl-table-actions">
            <button type="submit" className="ftl-button ftl-button--primary ftl-button--sm">
              Insertar enlace
            </button>
            <button
              type="button"
              className="ftl-icon-btn"
              onClick={() => setLinkPopoverOpen(false)}
              aria-label="Cerrar"
            >
              <X size={15} />
            </button>
          </div>
        </form>
      )}

      {mediaPopoverOpen && (
        <div className="ftl-rte__popover ftl-rte__popover--media">
          <div className="ftl-rte__popover-head">
            <strong>Insertar imagen desde Mediateca WebP</strong>
            <button
              type="button"
              className="ftl-icon-btn"
              onClick={() => setMediaPopoverOpen(false)}
              aria-label="Cerrar"
            >
              <X size={15} />
            </button>
          </div>
          {mediaList.length === 0 ? (
            <p className="ftl-meta-line">
              Todavía no hay imágenes en la Mediateca WebP. Subilas desde la sección Mediateca WebP.
            </p>
          ) : (
            <div className="ftl-media-picker__grid">
              {mediaList.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  className="ftl-media-picker__option"
                  onClick={() => handleInsertMedia(asset.dataUrl, asset.altText || asset.name)}
                >
                  <img src={asset.dataUrl} alt={asset.altText || asset.name} />
                  <span className="ftl-media-picker__option-meta">
                    <strong>{asset.name}</strong>
                    <span>
                      {asset.width}×{asset.height}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {mode === 'visual' ? (
        <div
          id={id}
          ref={editorRef}
          className="ftl-rte__canvas ftl-richtext"
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder}
          onInput={emitFromDom}
          onBlur={emitFromDom}
          onPaste={handlePaste}
        />
      ) : (
        <textarea
          id={id}
          className="ftl-rte__html-area ftl-mono"
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, maxLength))}
          rows={14}
          placeholder="<h2>Subtítulo</h2><p>Texto con <strong>negrita</strong>...</p>"
        />
      )}

      <div className="ftl-rte__footer">
        <span className="ftl-meta-line">
          Etiquetas seguras admitidas: H2, H3, H4, párrafos, negrita, cursiva, subrayado, listas, citas, enlaces e imágenes WebP.
        </span>
        <span className="ftl-mono ftl-rte__counter">
          {charCount.toLocaleString('es-AR')} / {maxLength.toLocaleString('es-AR')}
        </span>
      </div>
    </div>
  );
};
