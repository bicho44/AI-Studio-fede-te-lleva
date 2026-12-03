// Safe HTML sanitizer & rich-text utilities for CMS editorial pages (zero external dependencies)

const ALLOWED_TAGS = new Set([
  'H2',
  'H3',
  'H4',
  'P',
  'BR',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'A',
  'IMG',
  'HR',
]);

function isSafeUrl(url: string, allowDataImage: boolean): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^mailto:/i.test(trimmed) || /^tel:/i.test(trimmed)) return true;
  if (allowDataImage && /^data:image\/(webp|png|jpeg|jpg|gif);base64,/i.test(trimmed)) return true;
  return false;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Normalizes legacy plain-text content (paragraphs separated by blank lines) into HTML,
 * or keeps existing HTML markup intact before sanitization.
 */
export function normalizeRichTextInput(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/<\/?(p|h2|h3|h4|ul|ol|li|strong|b|em|i|u|blockquote|a|img|br|div)\b/i.test(trimmed)) {
    return trimmed;
  }
  return trimmed
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block.trim()).replace(/\n/g, '<br />')}</p>`)
    .join('');
}

/**
 * Strictly sanitizes HTML using DOMParser and an explicit allowlist of safe editorial tags.
 */
export function sanitizeRichHtml(raw: string): string {
  const normalized = normalizeRichTextInput(raw);
  if (!normalized) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return normalized;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${normalized}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return '';

  const sanitizeNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeHtml(node.textContent || '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }

    const el = node as HTMLElement;
    let tag = el.tagName.toUpperCase();

    // Map H1 to H2 and DIV to P for clean editorial semantics
    if (tag === 'H1') tag = 'H2';
    if (tag === 'DIV') tag = 'P';

    // Strip dangerous containers completely
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT' || tag === 'EMBED') {
      return '';
    }

    const childrenHtml = Array.from(el.childNodes).map(sanitizeNode).join('');

    if (!ALLOWED_TAGS.has(tag)) {
      return childrenHtml;
    }

    const lower = tag.toLowerCase();
    if (tag === 'BR' || tag === 'HR') {
      return `<${lower} />`;
    }

    if (tag === 'A') {
      const href = el.getAttribute('href') || '';
      if (!isSafeUrl(href, false)) return childrenHtml;
      const safeHref = escapeHtml(href.trim());
      const isExternal = /^https?:\/\//i.test(href.trim());
      return `<a href="${safeHref}"${
        isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''
      }>${childrenHtml}</a>`;
    }

    if (tag === 'IMG') {
      const src = el.getAttribute('src') || '';
      if (!isSafeUrl(src, true)) return '';
      const alt = escapeHtml((el.getAttribute('alt') || '').slice(0, 180));
      return `<img src="${escapeHtml(src.trim())}" alt="${alt}" loading="lazy" />`;
    }

    return `<${lower}>${childrenHtml}</${lower}>`;
  };

  return Array.from(root.childNodes).map(sanitizeNode).join('');
}

export function stripHtmlToPlainText(raw: string): string {
  return (raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
