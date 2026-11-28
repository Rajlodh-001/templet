import type { EditorElement, TableColumn } from '../types';
import {
  formatCellValue,
  getCellValue,
  getVisibleColumns,
  isCellChecked,
} from '../utils/table';
import { escapeHtml } from './helpers';

export interface RenderTableOptions {
  /** absolute = fixed box (single page); flow = document flow for multi-page */
  layout?: 'absolute' | 'flow';
  /** CSS left margin when flowing */
  marginLeft?: number;
  width?: number;
  /** Preview mode: emit real rows instead of Handlebars placeholders. */
  rows?: Record<string, unknown>[];
  /** Preview mode: omit the header on continuation pages when repeatHeader is off. */
  showHeader?: boolean;
}

function cellStyle(el: EditorElement, col: TableColumn): string {
  const borderColor = el.styles.borderColor ?? '#e5e7eb';
  const extra = col.type === 'checkbox' ? 'text-align:center;' : '';
  return `padding:8px;border-bottom:1px solid ${borderColor};${extra}`;
}

function handlebarsCell(col: TableColumn): string {
  const path = (col.dataKey ?? col.key).trim() || col.key;
  if (col.type === 'checkbox') {
    return `<input type="checkbox" disabled {{#if ${path}}}checked{{/if}}>`;
  }
  return `{{${path}}}`;
}

function previewCell(row: Record<string, unknown>, col: TableColumn): string {
  const value = getCellValue(row, col);
  if (col.type === 'checkbox') {
    return `<input type="checkbox" disabled${isCellChecked(value) ? ' checked' : ''}>`;
  }
  return escapeHtml(formatCellValue(value, col));
}

export function renderTable(el: EditorElement, options: RenderTableOptions = {}): string {
  const layout = options.layout ?? 'absolute';
  const cols = getVisibleColumns(el);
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
        `<th style="padding:8px;text-align:${c.type === 'checkbox' ? 'center' : 'left'};border-bottom:1px solid ${borderColor};width:${c.width}px">${escapeHtml(c.label)}</th>`,
    )
    .join('');

  const bodyCells = cols.map((c) => `<td style="${cellStyle(el, c)}">${handlebarsCell(c)}</td>`).join('');

  const theadStyle = repeatHeader ? 'display:table-header-group;' : 'display:table-row-group;';
  const showHeader = options.showHeader ?? true;

  const headerHtml = showHeader
    ? `<thead style="${theadStyle}">
      <tr style="background:${headerBg};color:${headerColor};height:${rowHeight}px">${headerCells}</tr>
    </thead>`
    : '';

  const bodyHtml = options.rows
    ? options.rows
        .map(
          (row, i) =>
            `<tr style="height:${rowHeight}px;page-break-inside:avoid;break-inside:avoid;background:${
              i % 2 === 0 ? altRow : '#ffffff'
            }">${cols
              .map((c) => `<td style="${cellStyle(el, c)}">${previewCell(row, c)}</td>`)
              .join('')}</tr>`,
        )
        .join('\n')
    : `{{#each pdf.items}}
      <tr style="height:${rowHeight}px;page-break-inside:avoid;break-inside:avoid;background:{{#if @even}}${altRow}{{else}}#ffffff{{/if}}">${bodyCells}</tr>
      {{/each}}`;

  const tableHtml = `<table class="pdf-data-table" style="width:100%;border-collapse:collapse;font-family:${fontFamily};font-size:${fontSize}px;color:${color}">
    ${headerHtml}
    <tbody>
      ${bodyHtml}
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
