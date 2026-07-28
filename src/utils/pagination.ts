import type { EditorElement, PageSettings, SectionId } from '../types';
import { DEFAULT_SECTION_HEIGHTS, normalizeSectionId } from '../architecture/sections';
import { getTableAutoHeight, getVisibleColumns, sumColumnWidths } from './table';

export function resolveSection(el: EditorElement): SectionId {
  const normalized = normalizeSectionId(el.section);
  if (normalized) return normalized;
  if (el.type === 'table') return 'table';
  if (el.type === 'footer' || el.type === 'header') return 'page';
  if (el.type === 'signature') return 'end';
  return 'start';
}

export function elementsInSection(
  elements: EditorElement[],
  section: SectionId,
): EditorElement[] {
  return elements
    .filter((e) => e.visible && resolveSection(e) === section)
    .sort((a, b) => a.zIndex - b.zIndex);
}

/**
 * Page-section elements near the top → header band.
 * Near the bottom → footer band.
 * Middle (watermark) → full-page overlay height uses defaults for margins.
 */
export function measurePageBands(
  elements: EditorElement[],
  page: PageSettings,
): { headerBand: number; footerBand: number; watermarks: EditorElement[] } {
  const pageEls = elementsInSection(elements, 'page');
  const headerEls: EditorElement[] = [];
  const footerEls: EditorElement[] = [];
  const watermarks: EditorElement[] = [];

  const topZone = page.height * 0.2;
  const bottomZone = page.height * 0.8;

  for (const el of pageEls) {
    if (el.y + el.height <= topZone || el.y < topZone) {
      headerEls.push(el);
    } else if (el.y >= bottomZone) {
      footerEls.push(el);
    } else {
      watermarks.push(el);
    }
  }

  const headerBand = headerEls.length
    ? Math.max(
        DEFAULT_SECTION_HEIGHTS.pageHeader,
        Math.ceil(Math.max(...headerEls.map((e) => e.y + e.height))),
      )
    : DEFAULT_SECTION_HEIGHTS.pageHeader;

  const footerBand = footerEls.length
    ? Math.max(
        DEFAULT_SECTION_HEIGHTS.pageFooter,
        Math.ceil(page.height - Math.min(...footerEls.map((e) => e.y))),
      )
    : DEFAULT_SECTION_HEIGHTS.pageFooter;

  return { headerBand, footerBand, watermarks };
}

export function measureSectionBandHeight(
  elements: EditorElement[],
  which: 'pageHeader' | 'pageFooter',
  page: PageSettings,
): number {
  const bands = measurePageBands(elements, page);
  return which === 'pageHeader' ? bands.headerBand : bands.footerBand;
}

export function getFlowTable(elements: EditorElement[]): EditorElement | undefined {
  return elementsInSection(elements, 'table').find((e) => e.type === 'table');
}

export function getRowsFittingOnFirstPage(
  table: EditorElement,
  page: PageSettings,
  headerBand: number,
  footerBand: number,
  startHeight: number,
): number {
  const rowH = table.styles.rowHeight ?? 36;
  const available = page.height - headerBand - footerBand - startHeight - rowH;
  return Math.max(1, Math.floor(Math.max(0, available) / rowH));
}

export function getRowsFittingOnContinuationPage(
  table: EditorElement,
  page: PageSettings,
  headerBand: number,
  footerBand: number,
): number {
  const rowH = table.styles.rowHeight ?? 36;
  const available = page.height - headerBand - footerBand - rowH;
  return Math.max(1, Math.floor(Math.max(0, available) / rowH));
}

export function estimatePageCount(
  table: EditorElement,
  page: PageSettings,
  totalRows: number,
  headerBand: number,
  footerBand: number,
  startHeight: number,
): number {
  const first = getRowsFittingOnFirstPage(
    table,
    page,
    headerBand,
    footerBand,
    startHeight,
  );
  if (totalRows <= first) return 1;
  const per = getRowsFittingOnContinuationPage(table, page, headerBand, footerBand);
  return 1 + Math.ceil((totalRows - first) / per);
}

/** Height of Start block below the page-header band. */
export function measureStartHeight(
  elements: EditorElement[],
  headerBand: number,
): number {
  const list = elementsInSection(elements, 'start');
  if (!list.length) return 0;
  const bottom = Math.max(...list.map((e) => e.y + e.height), headerBand);
  return Math.max(0, bottom - headerBand);
}

/** @deprecated alias */
export const measureFirstPageTopHeight = measureStartHeight;

export function getTableDisplayWidth(table: EditorElement): number {
  const cols = getVisibleColumns(table);
  return sumColumnWidths(cols) || table.width;
}

export function getTableDesignBottom(table: EditorElement): number {
  return table.y + (table.height || getTableAutoHeight(table));
}

export { defaultSectionForType } from '../architecture/sections';
