import type { DemoLength } from '../types';
import sampleData from '../data/sample-data.json';
import { DUMMY_DATASETS } from '../data/dummy-data';

export type TableDataMode = DemoLength | null;

/**
 * Single source of truth for the rows shown on canvas and in the HTML preview.
 * Both must resolve the same dataset for a given mode or the two views drift.
 */
export function getTableRows(mode: TableDataMode): Record<string, unknown>[] {
  const source =
    mode === null
      ? (sampleData as { pdf: { items?: unknown[] } }).pdf
      : DUMMY_DATASETS[mode].pdf;
  return Array.isArray(source.items) ? (source.items as Record<string, unknown>[]) : [];
}

/** Label used in both the panel estimate and the preview modal. */
export function getTableDataLabel(mode: TableDataMode): string {
  return mode === null ? 'sample' : `dummy ${mode}`;
}
