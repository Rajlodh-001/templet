import type { EditorElement } from '../types';
import { escapeHtml } from './helpers';

export interface RenderTableOptions {
  /** absolute = fixed box (single page); flow = document flow for multi-page */
  layout?: 'absolute' | 'flow';
  /** CSS left margin when flowing */
  marginLeft?: number;
  width?: number;
}

export function renderTable(el: EditorElement, options: RenderTableOptions = {}): string {
  const layout = options.layout ?? 'absolute';
  const cols = (el.columns ?? []).filter(
    (c) => !el.styles.visibleColumns || el.styles.visibleColumns.includes(c.key),
  );
  const rowHeight = el.styles.rowHeight ?? 36;
  const headerBg = el.styles.headerBackgroundColor ?? '#111827';
  const headerColor = el.styles.headerTextColor ?? '#ffffff';
  const borderColor = el.styles.borderColor ?? '#e5e7eb';
  const altRow = el.styles.alternateRowColor ?? '#f9fafb';
  const fontFamily = el.styles.fontFamily ?? 'Inter, Arial, sans-serif';
  const fontSize = el.styles.fontSize ?? 12;
  const color = el.styles.color ?? '#111827';
  const repeatHeader = el.repeatHeader !== false;
  const width = options.width ?? el.width;

  const headerCells = cols
    .map(
      (c) =>
        `<th style="padding:8px;text-align:left;border-bottom:1px solid ${borderColor};width:${c.width}px">${escapeHtml(c.label)}</th>`,
    )
    .join('');

  const bodyCells = cols
    .map((c) => `<td style="padding:8px;border-bottom:1px solid ${borderColor}">{{${c.key}}}</td>`)
    .join('');

  const theadStyle = repeatHeader ? 'display:table-header-group;' : 'display:table-row-group;';

  const tableHtml = `<table class="pdf-data-table" style="width:100%;border-collapse:collapse;font-family:${fontFamily};font-size:${fontSize}px;color:${color}">
    <thead style="${theadStyle}">
      <tr style="background:${headerBg};color:${headerColor};height:${rowHeight}px">${headerCells}</tr>
    </thead>
    <tbody>
      {{#each pdf.items}}
      <tr style="height:${rowHeight}px;page-break-inside:avoid;break-inside:avoid;background:{{#if @even}}${altRow}{{else}}#ffffff{{/if}}">${bodyCells}</tr>
      {{/each}}
    </tbody>
  </table>`;

  if (layout === 'flow') {
    const ml = options.marginLeft ?? el.x;
    return `<div class="pdf-table-flow" style="width:${width}px;margin-left:${ml}px;margin-right:auto;">
  ${tableHtml}
</div>`;
  }

  return `<div style="position:absolute;left:${el.x}px;top:${el.y}px;width:${width}px;overflow:hidden;box-sizing:border-box;">
  ${tableHtml}
</div>`;
}
