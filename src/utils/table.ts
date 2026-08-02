import type { EditorElement, TableColumn } from '../types';
import sampleData from '../data/sample-data.json';

export const MIN_COL_WIDTH = 36;

export function getVisibleColumns(el: EditorElement): TableColumn[] {
  return (el.columns ?? []).filter(
    (c) => !el.styles.visibleColumns || el.styles.visibleColumns.includes(c.key),
  );
}

function estimateLineCount(text: string, colWidth: number, fontSize: number): number {
  const lines = text.split('\n');
  let totalLines = 0;
  const avgCharWidth = fontSize * 0.55;
  const maxCharsPerLine = Math.max(5, Math.floor((colWidth - 16) / avgCharWidth));
  
  for (const line of lines) {
    if (line.length === 0) {
      totalLines += 1;
    } else {
      totalLines += Math.ceil(line.length / maxCharsPerLine);
    }
  }
  return totalLines;
}

function getSampleCellValue(colKey: string, index: number, isClubTax: boolean, isClubQty: boolean, isClubHsn: boolean): string {
  const items = (sampleData as any).invoice?.items ?? [];
  const item = items[index];
  if (colKey === 'index') return String(index + 1);
  if (!item) return '—';
  
  if (colKey === 'name') {
    let val = item.name + (item.description ? `\n${item.description}` : '');
    if (isClubHsn) {
      const hsnVal = item.hsnSac ?? item.hsn ?? item.hsn_sac;
      if (hsnVal) {
        val += `\nHSN/SAC: ${hsnVal}`;
      }
    }
    return val;
  }
  if (colKey === 'taxRate') {
    return item.taxRate ? `${parseFloat(item.taxRate)}%` : '0%';
  }
  if (colKey === 'taxAmount') {
    const base = item.taxAmount ? `₹ ${parseFloat(item.taxAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '₹ 0.00';
    if (isClubTax && item.taxRate) {
      return `${base}\n(${parseFloat(item.taxRate)}%)`;
    }
    return base;
  }
  if (colKey === 'quantity') {
    const qty = item.quantity ? parseFloat(item.quantity) : 0;
    if (isClubQty && item.unit) {
      return `${qty}\n${item.unit}`;
    }
    return String(qty);
  }
  if (colKey === 'unitPrice') {
    return item.unitPrice ? `₹ ${parseFloat(item.unitPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '₹ 0.00';
  }
  if (colKey === 'lineSubTotal') {
    return item.lineSubTotal ? `₹ ${parseFloat(item.lineSubTotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '₹ 0.00';
  }
  if (colKey === 'lineTotal') {
    return item.lineTotal ? `₹ ${parseFloat(item.lineTotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '₹ 0.00';
  }
  
  return String(item[colKey] ?? '—');
}

export function getTableAutoHeight(el: EditorElement): number {
  const rowH = el.styles.rowHeight ?? 36;
  const sampleRows = el.sampleRows ?? 3;
  const isClubTax = !!el.styles.clubTax;
  const isClubQty = !!el.styles.clubQty;
  const isClubHsn = !!el.styles.clubHsn;
  
  const baseCols = getVisibleColumns(el);
  const cols = baseCols.filter(col => {
    if (col.key === 'taxRate' && isClubTax) return false;
    if (col.key === 'unit' && isClubQty) return false;
    const isHsnKey = ['hsnsac', 'hsn', 'hsn_sac'].includes(col.key.toLowerCase());
    if (isHsnKey && isClubHsn) return false;
    return true;
  });
  
  const fontSize = el.styles.fontSize ?? 11;
  let totalH = rowH; // Header row
  
  for (let ri = 0; ri < sampleRows; ri++) {
    let maxH = rowH;
    cols.forEach((col) => {
      const text = getSampleCellValue(col.key, ri, isClubTax, isClubQty, isClubHsn);
      const lines = estimateLineCount(text, col.width, fontSize);
      const cellH = lines * fontSize * 1.35 + 12;
      if (cellH > maxH) {
        maxH = cellH;
      }
    });
    totalH += Math.round(maxH);
  }
  
  return totalH;
}

export function sumColumnWidths(columns: TableColumn[]): number {
  return columns.reduce((s, c) => s + c.width, 0);
}

/** Scale all visible column widths so they sum to `targetWidth`. */
export function scaleColumnsToWidth(
  allColumns: TableColumn[],
  visibleKeys: string[],
  targetWidth: number,
): TableColumn[] {
  const visible = allColumns.filter((c) => visibleKeys.includes(c.key));
  const current = sumColumnWidths(visible) || 1;
  const scale = targetWidth / current;

  return allColumns.map((c) => {
    if (!visibleKeys.includes(c.key)) return c;
    return { ...c, width: Math.max(MIN_COL_WIDTH, Math.round(c.width * scale)) };
  });
}

/**
 * Resize the divider between column `index` and the next visible column.
 * Left column gets `newLeftWidth`; right column absorbs the remainder so table width stays fixed.
 */
export function resizeColumnDivider(
  allColumns: TableColumn[],
  visible: TableColumn[],
  index: number,
  newLeftWidth: number,
): TableColumn[] {
  if (index < 0 || index >= visible.length - 1) return allColumns;

  const left = visible[index];
  const right = visible[index + 1];
  const pairTotal = left.width + right.width;
  const leftW = Math.max(MIN_COL_WIDTH, Math.min(newLeftWidth, pairTotal - MIN_COL_WIDTH));
  const rightW = pairTotal - leftW;

  return allColumns.map((c) => {
    if (c.key === left.key) return { ...c, width: leftW };
    if (c.key === right.key) return { ...c, width: rightW };
    return c;
  });
}

/** Resize the last column (and thus table width) by dragging its right edge. */
export function resizeLastColumn(
  allColumns: TableColumn[],
  visible: TableColumn[],
  newLastWidth: number,
): { columns: TableColumn[]; width: number } {
  if (!visible.length) {
    return { columns: allColumns, width: sumColumnWidths(allColumns) };
  }
  const last = visible[visible.length - 1];
  const lastW = Math.max(MIN_COL_WIDTH, newLastWidth);
  const columns = allColumns.map((c) => (c.key === last.key ? { ...c, width: lastW } : c));
  const width = sumColumnWidths(
    columns.filter((c) => visible.some((v) => v.key === c.key)),
  );
  return { columns, width };
}

export function normalizeTableLayout(el: EditorElement): Partial<EditorElement> {
  const visible = getVisibleColumns(el);
  const keys = visible.map((c) => c.key);
  let columns = el.columns ?? [];
  const currentSum = sumColumnWidths(visible);

  // Keep columns summing to table width
  if (visible.length && Math.abs(currentSum - el.width) > 1) {
    columns = scaleColumnsToWidth(columns, keys, el.width);
  }

  const height = getTableAutoHeight(el);
  return {
    columns,
    height,
    width: sumColumnWidths(getVisibleColumns({ ...el, columns })) || el.width,
  };
}
