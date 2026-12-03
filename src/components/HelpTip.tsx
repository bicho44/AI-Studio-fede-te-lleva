import React, { useEffect, useId, useRef, useState } from 'react';

interface HelpTipProps {
  text: string;
  label?: string;
}

export const HelpTip: React.FC<HelpTipProps> = ({ text, label = 'Ayuda' }) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  const tooltipId = useId();

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <span className="ftl-help-tip" ref={wrapRef}>
      <button
        type="button"
        className={`ftl-help-tip__trigger${open ? ' ftl-help-tip__trigger--open' : ''}`}
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        onClick={() => setOpen((prev) => !prev)}
      >
        ?
      </button>
      {open && (
        <span role="tooltip" id={tooltipId} className="ftl-help-tip__popover">
          {text}
        </span>
      )}
    </span>
  );
};
