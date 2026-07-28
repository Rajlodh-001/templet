import type { EditorElement, TableColumn } from '../types';

export const MIN_COL_WIDTH = 36;

export function getVisibleColumns(el: EditorElement): TableColumn[] {
  return (el.columns ?? []).filter(
    (c) => !el.styles.visibleColumns || el.styles.visibleColumns.includes(c.key),
  );
}

/** Height is always derived from header + sample rows. */
export function getTableAutoHeight(el: Pick<EditorElement, 'styles' | 'sampleRows'>): number {
  const rowH = el.styles.rowHeight ?? 36;
  const rows = el.sampleRows ?? 3;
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
