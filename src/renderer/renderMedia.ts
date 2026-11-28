import type { EditorElement } from '../types';
import { baseAbsoluteStyle, escapeHtml } from './helpers';
import { isPermanentMedia } from '../utils/media';

export function renderMediaElement(
  el: EditorElement,
  fallbackHandlebars: string,
  alt: string,
): string {
  const fit = el.styles.objectFit ?? 'contain';
  const radius = el.styles.borderRadius ? `${el.styles.borderRadius}px` : undefined;
  const style = baseAbsoluteStyle(el, {
    'object-fit': fit,
    'border-radius': radius,
  });

  if (isPermanentMedia(el) && el.svgContent && (el.mediaType === 'svg' || !el.src)) {
    const cleaned = el.svgContent.trim().replace(/<\?xml[^>]*\?>/i, '').trim();
    const withSize = cleaned.replace(
      /<svg\b([^>]*)>/i,
      (_m, attrs: string) =>
        `<svg${attrs} width="100%" height="100%" style="display:block;max-width:100%;max-height:100%" preserveAspectRatio="xMidYMid meet">`,
    );
    return `<div style="${baseAbsoluteStyle(el, {
      height: `${el.height}px`,
      'min-height': undefined,
      overflow: 'hidden',
      display: 'flex',
      'align-items': 'center',
      'justify-content': 'center',
    })}">${withSize}</div>`;
  }

  if (isPermanentMedia(el) && el.src) {
    return `<img src="${escapeHtml(el.src)}" alt="${escapeHtml(alt)}" style="${style}" />`;
  }

  const src = el.placeholder || fallbackHandlebars;
  if (!src) {
    return `<div style="${style}"></div>`;
  }
  return `<img src="${src}" alt="${escapeHtml(alt)}" style="${style}" />`;
}
