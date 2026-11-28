import type {
  EditorElement,
  PageSettings,
  SectionConfig,
  SectionContinuationOptions,
  SectionId,
} from '../types';
import {
  DEFAULT_CONTINUATION,
  DEFAULT_SAFE_AREA,
  DEFAULT_SECTION_HEIGHTS,
  getSectionConfig,
  isSectionEnabled,
  normalizeSectionId,
} from '../architecture/sections';
import { getTableAutoHeight, getVisibleColumns, sumColumnWidths } from './table';

export interface PageReserves {
  top?: number;
  bottom?: number;
}

/** Body sections never use the full bleed — keep their configured inset. */
function safeAreaOf(page: PageSettings) {
  return page.safeArea ?? DEFAULT_SAFE_AREA;
}

export function resolveSection(el: EditorElement): SectionId {
  const normalized = normalizeSectionId(el.section);
  if (normalized) return normalized;
  if (el.type === 'table') return 'table';
  if (el.type === 'footer' || el.type === 'header') return 'page';
  if (el.type === 'signature') return 'bottom';
  return 'start';
}

export function elementsInSection(
  elements: EditorElement[],
  section: SectionId,
  sections?: SectionConfig[],
  respectEnabled = false,
): EditorElement[] {
  return elements
    .filter(
      (e) =>
        e.visible &&
        resolveSection(e) === section &&
        (!respectEnabled || isSectionEnabled(sections, section)),
    )
    .sort((a, b) => a.zIndex - b.zIndex);
}

/** Effective continuation options: section config wins, table flags are the fallback. */
export function getContinuationOptions(
  sections: SectionConfig[] | undefined,
  table?: EditorElement,
): SectionContinuationOptions {
  const fallback: SectionContinuationOptions = {
    enabled: table?.paginate ?? DEFAULT_CONTINUATION.enabled,
    repeatHeader: table?.repeatHeader ?? DEFAULT_CONTINUATION.repeatHeader,
    topReserve: table?.paginationTopReserve ?? DEFAULT_CONTINUATION.topReserve,
    bottomReserve: table?.paginationBottomReserve ?? DEFAULT_CONTINUATION.bottomReserve,
  };
  const configured = getSectionConfig(sections, 'table')?.continuation;
  return configured ? { ...configured } : fallback;
}

/**
 * Page-section elements near the top → header band.
 * Near the bottom → footer band.
 * Middle (watermark) → full-page overlay height uses defaults for margins.
 */
export function measurePageBands(
  elements: EditorElement[],
  page: PageSettings,
  sections?: SectionConfig[],
): { headerBand: number; footerBand: number; watermarks: EditorElement[] } {
  const pageEls = elementsInSection(elements, 'page', sections, true);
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
  sections?: SectionConfig[],
): number {
  const bands = measurePageBands(elements, page, sections);
  return which === 'pageHeader' ? bands.headerBand : bands.footerBand;
}

export function getFlowTable(
  elements: EditorElement[],
  sections?: SectionConfig[],
): EditorElement | undefined {
  if (!isSectionEnabled(sections, 'table')) return undefined;
  return elementsInSection(elements, 'table', sections, true).find((e) => e.type === 'table');
}

export function getRowsFittingOnFirstPage(
  table: EditorElement,
  page: PageSettings,
  headerBand: number,
  footerBand: number,
  startHeight: number,
  reserves: PageReserves = {},
): number {
  const rowH = table.styles.rowHeight ?? 36;
  const safe = safeAreaOf(page);
  const available =
    page.height -
    headerBand -
    footerBand -
    safe.top -
    safe.bottom -
    startHeight -
    rowH -
    (reserves.bottom ?? 0);
  return Math.max(1, Math.floor(Math.max(0, available) / rowH));
}

export function getRowsFittingOnContinuationPage(
  table: EditorElement,
  page: PageSettings,
  headerBand: number,
  footerBand: number,
  reserves: PageReserves = {},
): number {
  const rowH = table.styles.rowHeight ?? 36;
  const safe = safeAreaOf(page);
  const available =
    page.height -
    headerBand -
    footerBand -
    safe.top -
    safe.bottom -
    rowH -
    (reserves.top ?? 0) -
    (reserves.bottom ?? 0);
  return Math.max(1, Math.floor(Math.max(0, available) / rowH));
}

export interface FlowLayout {
  /** Rows that fit on page 1 (including the Start block). */
  rowsFirst: number;
  /** Rows per continuation page. */
  rowsPerPage: number;
  /** Pages occupied by the flowing table itself. */
  tablePages: number;
  /** Page on which the Bottom block lands after all table rows. */
  bottomPage: number;
  /** True when Bottom fits on the same page as the final table rows. */
  bottomFitsOnLastTablePage: boolean;
  /** Total document pages, including a Bottom-only page when it is pushed over. */
  totalPages: number;
}

/**
 * Derives where the Bottom block lands once the table has flowed. This mirrors
 * the export: table rows stay in document flow and Bottom is a break-inside
 * block immediately after them, so it moves wholesale to the next page when
 * the remaining space on the last table page is too small.
 */
export function getFlowLayout(
  table: EditorElement,
  page: PageSettings,
  totalRows: number,
  headerBand: number,
  footerBand: number,
  startHeight: number,
  reserves: PageReserves = {},
  bottomHeight = 0,
): FlowLayout {
  const rowH = table.styles.rowHeight ?? 36;
  const rowsFirst = getRowsFittingOnFirstPage(
    table,
    page,
    headerBand,
    footerBand,
    startHeight,
    reserves,
  );
  const rowsPerPage = getRowsFittingOnContinuationPage(
    table,
    page,
    headerBand,
    footerBand,
    reserves,
  );
  const tablePages = totalRows <= rowsFirst ? 1 : 1 + Math.ceil((totalRows - rowsFirst) / rowsPerPage);
  const rowsOnLastPage =
    tablePages === 1 ? totalRows : totalRows - rowsFirst - (tablePages - 2) * rowsPerPage;

  // Space consumed on the last table page. Page 1 also carries Start; continuation
  // pages carry the table's top reserve. Both carry the bottom reserve padding.
  const safe = safeAreaOf(page);
  const tableHeight = rowH * (1 + rowsOnLastPage);
  const usedOnLastPage =
    headerBand +
    safe.top +
    safe.bottom +
    (tablePages === 1 ? startHeight : (reserves.top ?? 0)) +
    tableHeight +
    (reserves.bottom ?? 0);
  const remaining = page.height - footerBand - usedOnLastPage;
  const bottomFitsOnLastTablePage = bottomHeight <= 0 || remaining >= bottomHeight;
  const bottomPage = bottomFitsOnLastTablePage ? tablePages : tablePages + 1;

  return {
    rowsFirst,
    rowsPerPage,
    tablePages,
    bottomPage,
    bottomFitsOnLastTablePage,
    totalPages: bottomPage,
  };
}

export function estimatePageCount(
  table: EditorElement,
  page: PageSettings,
  totalRows: number,
  headerBand: number,
  footerBand: number,
  startHeight: number,
  reserves: PageReserves = {},
  bottomHeight = 0,
): number {
  return getFlowLayout(
    table,
    page,
    totalRows,
    headerBand,
    footerBand,
    startHeight,
    reserves,
    bottomHeight,
  ).totalPages;
}

/** Height of Start block below the page-header band. */
export function measureStartHeight(
  elements: EditorElement[],
  headerBand: number,
  sections?: SectionConfig[],
): number {
  const list = elementsInSection(elements, 'start', sections, true);
  if (!list.length) return 0;
  const bottom = Math.max(...list.map((e) => e.y + e.height), headerBand);
  return Math.max(0, bottom - headerBand);
}

/** Relative height of the Bottom block, used as a minimum block height in export. */
export function measureBottomHeight(
  elements: EditorElement[],
  sections?: SectionConfig[],
): number {
  const list = elementsInSection(elements, 'bottom', sections, true);
  if (!list.length) return 0;
  const top = Math.min(...list.map((e) => e.y));
  return Math.max(0, Math.max(...list.map((e) => e.y + e.height)) - top);
}

/** @deprecated alias */
export const measureFirstPageTopHeight = measureStartHeight;

export function getTableDisplayWidth(table: EditorElement): number {
  const cols = getVisibleColumns(table);
  return sumColumnWidths(cols) || table.width;
}

/** Width available to Start / Table / Bottom between the left/right safe insets. */
export function getSafeContentWidth(page: PageSettings): number {
  const safe = safeAreaOf(page);
  return Math.max(1, page.width - safe.left - safe.right);
}

export function getTableDesignBottom(table: EditorElement): number {
  return table.y + (table.height || getTableAutoHeight(table));
}

export { defaultSectionForType } from '../architecture/sections';
