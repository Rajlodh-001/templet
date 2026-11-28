import type { EditorElement, TableColumn, TableColumnType } from '../types';

export const MIN_COL_WIDTH = 36;

export interface TableColumnPreset {
  key: string;
  label: string;
  width: number;
  type: TableColumnType;
}

/** Ready-made billing columns exposed in the table Properties panel. */
export const TABLE_COLUMN_PRESETS: TableColumnPreset[] = [
  { key: 'description', label: 'Description', width: 314, type: 'text' },
  { key: 'qty', label: 'Qty', width: 90, type: 'number' },
  { key: 'price', label: 'Price', width: 120, type: 'currency' },
  { key: 'gstRate', label: 'GST Rate (%)', width: 100, type: 'percent' },
  { key: 'taxAmount', label: 'Tax Amount', width: 120, type: 'currency' },
  { key: 'amount', label: 'Amount', width: 120, type: 'currency' },
  { key: 'total', label: 'Total', width: 130, type: 'currency' },
  { key: 'selected', label: 'Select', width: 64, type: 'checkbox' },
];

export function createColumnFromPreset(key: string, existing: TableColumn[]): TableColumn {
  const preset = TABLE_COLUMN_PRESETS.find((p) => p.key === key) ?? TABLE_COLUMN_PRESETS[0];
  const taken = new Set(existing.map((c) => c.key));
  let unique = preset.key;
  let n = 2;
  while (taken.has(unique)) {
    unique = `${preset.key}${n}`;
    n += 1;
  }
  return {
    key: unique,
    label: preset.label,
    width: preset.width,
    type: preset.type,
    dataKey: preset.key,
  };
}

/** Read a cell through the optional data path so custom columns work everywhere. */
export function getCellValue(
  row: Record<string, unknown>,
  column: TableColumn,
): unknown {
  const path = (column.dataKey ?? column.key).trim();
  if (!path) return undefined;
  if (!path.includes('.')) return row[path];
  return path.split('.').reduce<unknown>((value, part) => {
    if (value && typeof value === 'object' && part in (value as Record<string, unknown>)) {
      return (value as Record<string, unknown>)[part];
    }
    return undefined;
  }, row);
}

export function isCellChecked(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'true' || value === 'yes';
}

export function formatCellValue(value: unknown, column: TableColumn): string {
  if (column.type === 'checkbox') return isCellChecked(value) ? '✓' : '';
  if (value === undefined || value === null) return '';
  return String(value);
}

export function moveColumn(
  columns: TableColumn[],
  from: number,
  to: number,
): TableColumn[] {
  if (from < 0 || from >= columns.length || to < 0 || to >= columns.length || from === to) {
    return columns;
  }
  const next = [...columns];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}

export function getVisibleColumns(el: EditorElement): TableColumn[] {
  return (el.columns ?? []).filter(
    (c) => !el.styles.visibleColumns || el.styles.visibleColumns.includes(c.key),
  );
}

/** Height is always derived from header + sample rows. */
export function getTableAutoHeight(
  el: Pick<EditorElement, 'styles' | 'sampleRows'>,
  rowsOverride?: number,
): number {
  const rowH = el.styles.rowHeight ?? 36;
  const rows = rowsOverride ?? el.sampleRows ?? 3;
  return rowH * (1 + rows);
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
