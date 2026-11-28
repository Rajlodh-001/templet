import type {
  BackgroundSettings,
  DemoLength,
  EditorElement,
  PageSettings,
  SectionConfig,
} from '../types';
import sampleData from '../data/sample-data.json';
import { DUMMY_DATASETS } from '../data/dummy-data';
import { DEFAULT_SAFE_AREA } from '../architecture/sections';
import { getTableRows } from '../utils/tableData';
import { escapeHtml } from './helpers';
import { renderElement, renderTable } from './index';
import {
  elementsInSection,
  getContinuationOptions,
  getFlowLayout,
  getFlowTable,
  getSafeContentWidth,
  getTableDisplayWidth,
  measureBottomHeight,
  measurePageBands,
  measureStartHeight,
} from '../utils/pagination';

export interface PreviewPage {
  number: number;
  /** Table rows drawn on this page. */
  rows: number;
  /** Short description shown under the thumbnail. */
  note: string;
  /** Inner HTML of one paper sheet. */
  html: string;
}

export type PreviewSource = DemoLength | null;

function resolvePath(path: string, context: Record<string, unknown>): unknown {
  const parts = path
    .replace(/[{}]/g, '')
    .trim()
    .split('.');
  if (parts[0] === 'pdf') parts.shift();
  let current: unknown = context;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return current;
}

/** Substitute the simple `{{pdf.x}}` placeholders emitted by the renderer. */
export function fillPlaceholders(html: string, context: Record<string, unknown>): string {
  return html.replace(/{{\s*([\w.]+)\s*}}/g, (_match, path: string) => {
    const value = resolvePath(path, context);
    if (value === undefined || value === null) return '';
    return escapeHtml(String(value));
  });
}

export function getPreviewContext(mode: PreviewSource): Record<string, unknown> {
  if (mode) return DUMMY_DATASETS[mode].pdf as Record<string, unknown>;
  return (sampleData as { pdf: Record<string, unknown> }).pdf;
}

function pageBackgroundStyle(background: BackgroundSettings): string {
  const parts = [`background-color:${background.color}`];
  if (background.type === 'image' && background.imageUrl) {
    parts.push(
      `background-image:url('${background.imageUrl}')`,
      'background-size:cover',
      'background-position:center',
    );
  }
  if (background.opacity !== undefined && background.opacity !== 1) {
    parts.push(`opacity:${background.opacity}`);
  }
  return parts.join(';');
}

/**
 * Builds one HTML fragment per printed page. Page composition mirrors the
 * export renderer: page chrome repeats, Start is once on page 1, table rows
 * flow across pages, and Bottom stays with the last table page or moves whole
 * to its own page.
 */
export function generatePreviewPages(
  elements: EditorElement[],
  page: PageSettings,
  background: BackgroundSettings,
  sections: SectionConfig[] | undefined,
  mode: PreviewSource,
): PreviewPage[] {
  const context = getPreviewContext(mode);
  // Same dataset as the canvas table — never derive table rows separately.
  const rows = getTableRows(mode);

  const { headerBand, footerBand, watermarks } = measurePageBands(elements, page, sections);
  const startH = measureStartHeight(elements, headerBand, sections);
  const bottomH = measureBottomHeight(elements, sections);
  const safe = page.safeArea ?? DEFAULT_SAFE_AREA;
  const table = getFlowTable(elements, sections);
  const continuation = getContinuationOptions(sections, table);
  const reserves = {
    top: continuation.topReserve,
    bottom: continuation.bottomReserve,
  };
  const layout = table
    ? getFlowLayout(
        table,
        page,
        rows.length,
        headerBand,
        footerBand,
        startH,
        reserves,
        bottomH,
      )
    : null;
  const pageCount = layout?.totalPages ?? 1;

  const pageEls = elementsInSection(elements, 'page', sections, true);
  const topZone = page.height * 0.2;
  const bottomZone = page.height * 0.8;
  const headers = pageEls.filter((el) => el.y + el.height <= topZone || el.y < topZone);
  const footers = pageEls
    .filter((el) => el.y >= bottomZone)
    .map((el) => ({ ...el, y: el.y - (page.height - footerBand) }));
  const startEls = elementsInSection(elements, 'start', sections, true).map((el) => ({
    ...el,
    x: el.x - safe.left,
    y: el.y - headerBand,
  }));
  const bottomEls = elementsInSection(elements, 'bottom', sections, true);

  const fill = (el: EditorElement) => fillPlaceholders(renderElement(el), context);
  const headerHtml = headers.map(fill).join('\n');
  const footerHtml = footers.map(fill).join('\n');
  const watermarkHtml = watermarks.map(fill).join('\n');
  const startHtml = `<div style="position:absolute;left:${safe.left}px;top:${headerBand + safe.top}px;width:${getSafeContentWidth(page)}px">${startEls
    .map(fill)
    .join('\n')}</div>`;

  const rowsForPage = (pageNo: number) => {
    if (!layout) return [];
    const from =
      pageNo === 1 ? 0 : layout.rowsFirst + (pageNo - 2) * layout.rowsPerPage;
    const count = pageNo === 1 ? layout.rowsFirst : layout.rowsPerPage;
    return rows.slice(from, from + count);
  };

  const tableHtmlForPage = (pageNo: number) => {
    if (!table || !layout || pageNo > layout.tablePages) return '';
    const pageRows = rowsForPage(pageNo);
    const top = headerBand + safe.top + (pageNo === 1 ? startH : 0);
    const width = Math.min(getTableDisplayWidth(table), getSafeContentWidth(page));
    const markup = renderTable(table, {
      layout: 'flow',
      marginLeft: 0,
      width,
      rows: pageRows,
      showHeader: continuation.repeatHeader || pageNo === 1,
    });
    const left = Math.max(safe.left, table.x);
    return `<div style="position:absolute;left:${left}px;top:${top}px;width:${width}px">${markup}</div>`;
  };

  const bottomHtmlForPage = (pageNo: number) => {
    if (!bottomEls.length) return '';
    const isBottomPage = pageNo === (layout?.bottomPage ?? 1);
    if (!isBottomPage) return '';

    // Without a flowing table, keep the designer's original coordinates.
    if (!table || !layout) {
      return `<div style="position:absolute;left:${safe.left}px;top:${safe.top}px;width:${getSafeContentWidth(page)}px">${bottomEls
        .map((el) => fill({ ...el, x: el.x - safe.left }))
        .join('\n')}</div>`;
    }

    const anchor = Math.min(...bottomEls.map((el) => el.y));
    const inner = bottomEls
      .map((el) => fill({ ...el, x: el.x - safe.left, y: el.y - anchor }))
      .join('\n');

    let top: number;
    if (layout.bottomFitsOnLastTablePage && pageNo === layout.tablePages) {
      const rowH = table.styles.rowHeight ?? 36;
      const rowsOnLast = rowsForPage(pageNo).length;
      const tableTop = headerBand + safe.top + (pageNo === 1 ? startH : 0);
      top = tableTop + rowH * (1 + rowsOnLast) + (reserves.bottom ?? 0);
    } else {
      top = headerBand + safe.top;
    }
    const minTop = headerBand + safe.top;
    const maxTop = Math.max(minTop, page.height - footerBand - safe.bottom - bottomH);
    top = Math.min(Math.max(top, minTop), maxTop);

    return `<div style="position:absolute;left:${safe.left}px;top:${top}px;width:${getSafeContentWidth(page)}px">${inner}</div>`;
  };

  const pages: PreviewPage[] = [];
  for (let pageNo = 1; pageNo <= pageCount; pageNo += 1) {
    const pageRows = rowsForPage(pageNo).length;
    const html = [
      `<div style="position:absolute;inset:0;${pageBackgroundStyle(background)}"></div>`,
      watermarkHtml ? `<div style="position:absolute;inset:0">${watermarkHtml}</div>` : '',
      pageNo === 1 ? startHtml : '',
      tableHtmlForPage(pageNo),
      bottomHtmlForPage(pageNo),
      headerHtml ? `<div style="position:absolute;inset:0;z-index:10">${headerHtml}</div>` : '',
      footerHtml ? `<div style="position:absolute;inset:0;z-index:10">${footerHtml}</div>` : '',
    ]
      .filter(Boolean)
      .join('\n');

    let note: string;
    if (layout && pageNo === layout.bottomPage && !layout.bottomFitsOnLastTablePage) {
      note = 'Bottom moved here';
    } else if (pageNo === 1) {
      note = 'Start + first rows';
    } else if (layout && pageNo === layout.tablePages) {
      note = 'Last table rows';
    } else {
      note = 'Continuation rows';
    }

    pages.push({ number: pageNo, rows: pageRows, note, html });
  }
  return pages;
}
