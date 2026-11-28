import type { EditorElement } from '../types';
import { baseAbsoluteStyle, escapeHtml } from './helpers';
import { renderMediaElement } from './renderMedia';

function textStyles(el: EditorElement): Record<string, string | number | undefined> {
  return {
    'font-family': el.styles.fontFamily,
    'font-size': el.styles.fontSize ? `${el.styles.fontSize}px` : undefined,
    'font-weight': el.styles.fontWeight,
    'font-style': el.styles.fontStyle,
    'text-decoration': el.styles.textDecoration,
    'letter-spacing': el.styles.letterSpacing !== undefined ? `${el.styles.letterSpacing}px` : undefined,
    'line-height': el.styles.lineHeight,
    'text-align': el.styles.align,
    color: el.styles.color,
    'white-space': 'pre-wrap',
    overflow: el.autoHeight ? 'visible' : 'hidden',
  };
}

export function renderText(el: EditorElement): string {
  const content = el.placeholder ?? escapeHtml(el.content ?? '');
  return `<div style="${baseAbsoluteStyle(el, textStyles(el))}">${content}</div>`;
}

export function renderRichText(el: EditorElement): string {
  return renderText(el);
}

export function renderHeader(el: EditorElement): string {
  const content = el.placeholder ?? escapeHtml(el.content ?? 'Header');
  return `<div style="${baseAbsoluteStyle(el, {
    ...textStyles(el),
    'background-color': el.styles.backgroundColor,
  })}">${content}</div>`;
}

export function renderFooter(el: EditorElement): string {
  const content = el.placeholder ?? '{{pdf.footer}}';
  return `<div style="${baseAbsoluteStyle(el, textStyles(el))}">${content}</div>`;
}

export function renderVariable(el: EditorElement): string {
  const content = el.placeholder ?? '';
  return `<div style="${baseAbsoluteStyle(el, textStyles(el))}">${content}</div>`;
}

export function renderSignature(el: EditorElement): string {
  // Permanent signature image
  if (el.mediaMode === 'permanent' && (el.src || el.svgContent)) {
    return renderMediaElement(el, '', 'Signature');
  }

  const content = el.placeholder ?? '{{pdf.signature.data}}';
  return `<div style="${baseAbsoluteStyle(el, {
    display: 'flex',
    'align-items': 'flex-end',
    'justify-content': 'center',
    'border-bottom': `1px solid ${el.styles.stroke ?? '#9ca3af'}`,
    ...textStyles(el),
  })}">${content}</div>`;
}
