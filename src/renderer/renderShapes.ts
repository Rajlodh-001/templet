import type { EditorElement } from '../types';
import { baseAbsoluteStyle } from './helpers';

export function renderRectangle(el: EditorElement): string {
  return `<div style="${baseAbsoluteStyle(el, {
    'background-color': el.styles.fill ?? 'transparent',
    border: el.styles.strokeWidth
      ? `${el.styles.strokeWidth}px solid ${el.styles.stroke ?? '#000'}`
      : undefined,
    'border-radius': el.styles.borderRadius ? `${el.styles.borderRadius}px` : undefined,
  })}"></div>`;
}

export function renderCircle(el: EditorElement): string {
  return `<div style="${baseAbsoluteStyle(el, {
    'background-color': el.styles.fill ?? 'transparent',
    border: el.styles.strokeWidth
      ? `${el.styles.strokeWidth}px solid ${el.styles.stroke ?? '#000'}`
      : undefined,
    'border-radius': '50%',
  })}"></div>`;
}

export function renderLine(el: EditorElement): string {
  return `<div style="${baseAbsoluteStyle(el, {
    'background-color': el.styles.stroke ?? '#9ca3af',
    height: `${el.styles.strokeWidth ?? el.height}px`,
  })}"></div>`;
}

export function renderDivider(el: EditorElement): string {
  return renderLine(el);
}
