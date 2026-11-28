import type { EditorElement } from '../types';
import { getTableAutoHeight } from './table';

const TEXT_TYPES = new Set(['text', 'richText', 'header', 'footer', 'variable']);

let sharedContext: CanvasRenderingContext2D | null | undefined;

function measuringContext(): CanvasRenderingContext2D | null {
  if (sharedContext !== undefined) return sharedContext;
  if (typeof document === 'undefined') {
    sharedContext = null;
    return null;
  }
  sharedContext = document.createElement('canvas').getContext('2d');
  return sharedContext;
}

/** Measure wrapped text height at a fixed width. */
export function measureWrappedTextHeight(
  text: string,
  width: number,
  fontSize: number,
  lineHeight: number,
  fontFamily?: string,
): number {
  const lines = (text || ' ').split('\n');
  const ctx = measuringContext();
  let lineCount = 0;

  if (ctx) {
    ctx.font = `${fontSize}px ${fontFamily?.split(',')[0] ?? 'Arial'}`;
    for (const line of lines) {
      if (!line.trim()) {
        lineCount += 1;
        continue;
      }
      let current = '';
      let wrapped = 1;
      for (const word of line.split(/\s+/)) {
        const candidate = current ? `${current} ${word}` : word;
        if (ctx.measureText(candidate).width > width && current) {
          wrapped += 1;
          current = word;
        } else {
          current = candidate;
        }
      }
      lineCount += wrapped;
    }
  } else {
    const charsPerLine = Math.max(1, Math.floor(width / (fontSize * 0.55)));
    lineCount = lines.reduce(
      (n, line) => n + Math.max(1, Math.ceil(line.length / charsPerLine)),
      0,
    );
  }

  return Math.max(fontSize, Math.ceil(lineCount * fontSize * (lineHeight || 1.3) + 6));
}

/**
 * Content-driven height with a fixed width. Text measures its actual content;
 * tables use their row count. Shapes/media keep their size since they have no
 * text content to grow into (their autoHeight toggle remains available).
 */
export function getElementAutoHeight(
  el: EditorElement,
  displayText?: string,
  previewRows?: number,
): number {
  if (el.autoHeight === false) return el.height;
  if (el.type === 'table') {
    return getTableAutoHeight(el, previewRows ?? el.sampleRows ?? 3);
  }
  if (TEXT_TYPES.has(el.type)) {
    return measureWrappedTextHeight(
      displayText ?? el.content ?? el.placeholder ?? el.label ?? el.type,
      el.width,
      el.styles.fontSize ?? 14,
      el.styles.lineHeight ?? 1.3,
      el.styles.fontFamily,
    );
  }
  return el.height;
}
