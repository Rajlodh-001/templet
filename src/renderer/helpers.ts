import type { EditorElement } from '../types';

function styleObjToInline(styles: Record<string, string | number | undefined>): string {
  return Object.entries(styles)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}:${v}`)
    .join(';');
}

export function baseAbsoluteStyle(el: EditorElement, extra: Record<string, string | number | undefined> = {}): string {
  return styleObjToInline({
    position: 'absolute',
    left: `${el.x}px`,
    top: `${el.y}px`,
    width: `${el.width}px`,
    // Auto-height elements keep a fixed width and grow below their minimum.
    height: el.autoHeight ? undefined : `${el.height}px`,
    'min-height': el.autoHeight ? `${el.height}px` : undefined,
    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
    opacity: el.styles.opacity !== undefined && el.styles.opacity !== 1 ? el.styles.opacity : undefined,
    'box-sizing': 'border-box',
    ...extra,
  });
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
