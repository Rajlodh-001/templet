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
  const isClubTax = !!el.styles.clubTax;
  const isClubQty = !!el.styles.clubQty;
  const isClubHsn = !!el.styles.clubHsn;
  const baseCols = (el.columns ?? []).filter(
    (c) => !el.styles.visibleColumns || el.styles.visibleColumns.includes(c.key),
  );
  const cols = baseCols.filter(col => {
    if (col.key === 'taxRate' && isClubTax) return false;
    if (col.key === 'unit' && isClubQty) return false;
    const isHsnKey = ['hsnsac', 'hsn', 'hsn_sac'].includes(col.key.toLowerCase());
    if (isHsnKey && isClubHsn) return false;
    return true;
  });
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
    .map((c) => {
      let cellContent = '';
      if (c.key === 'index') {
        cellContent = '{{add @index 1}}';
      } else if (c.key === 'name') {
        if (isClubHsn) {
          cellContent = '<div><strong>{{name}}</strong>{{#if description}}<br/><span style="color:#6b7280;font-size:11px;font-weight:normal;display:inline-block;margin-top:2px;">{{description}}</span>{{/if}}{{#if hsnSac}}<br/><span style="color:#6b7280;font-size:10px;font-weight:normal;display:inline-block;margin-top:2px;">HSN/SAC: {{hsnSac}}</span>{{else}}{{#if hsn}}<br/><span style="color:#6b7280;font-size:10px;font-weight:normal;display:inline-block;margin-top:2px;">HSN/SAC: {{hsn}}</span>{{else}}{{#if hsn_sac}}<br/><span style="color:#6b7280;font-size:10px;font-weight:normal;display:inline-block;margin-top:2px;">HSN/SAC: {{hsn_sac}}</span>{{/if}}{{/if}}{{/if}}</div>';
        } else {
          cellContent = '<div><strong>{{name}}</strong>{{#if description}}<br/><span style="color:#6b7280;font-size:11px;font-weight:normal;display:inline-block;margin-top:2px;">{{description}}</span>{{/if}}</div>';
        }
      } else if (c.key === 'taxRate') {
        cellContent = '{{taxRate}}%';
      } else if (c.key === 'taxAmount') {
        if (isClubTax) {
          cellContent = '<div><strong>{{money taxAmount ../invoice.currency}}</strong><br/><span style="color:#6b7280;font-size:10px;font-weight:normal;">({{taxRate}}%)</span></div>';
        } else {
          cellContent = '{{money taxAmount ../invoice.currency}}';
        }
      } else if (c.key === 'quantity') {
        if (isClubQty) {
          cellContent = '<div><strong>{{quantity}}</strong><br/><span style="color:#6b7280;font-size:10px;font-weight:normal;">{{unit}}</span></div>';
        } else {
          cellContent = '{{quantity}}';
        }
      } else if (['unitPrice', 'lineSubTotal', 'lineTotal'].includes(c.key)) {
        cellContent = `{{money ${c.key} ../invoice.currency}}`;
      } else {
        cellContent = `{{${c.key}}}`;
      }
      return `<td style="padding:8px;border-bottom:1px solid ${borderColor}">${cellContent}</td>`;
    })
    .join('');

  const theadStyle = repeatHeader ? 'display:table-header-group;' : 'display:table-row-group;';

  const tableHtml = `<table class="pdf-data-table" style="width:100%;border-collapse:collapse;font-family:${fontFamily};font-size:${fontSize}px;color:${color}">
    <thead style="${theadStyle}">
      <tr style="background:${headerBg};color:${headerColor};height:${rowHeight}px">${headerCells}</tr>
    </thead>
    <tbody>
      {{#each invoice.items}}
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
