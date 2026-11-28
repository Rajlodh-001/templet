import type { BackgroundSettings, EditorElement, PageSettings, SectionConfig } from '../types';
import { createDefaultSections, DEFAULT_SAFE_AREA, isSectionEnabled } from '../architecture/sections';
import { renderLogo } from './renderLogo';
import { renderImage } from './renderImage';
import {
  renderText,
  renderRichText,
  renderHeader,
  renderFooter,
  renderVariable,
  renderSignature,
} from './renderText';
import { renderRectangle, renderCircle, renderLine, renderDivider } from './renderShapes';
import { renderQRCode, renderBarcode } from './renderQRCode';
import { renderTable } from './renderTable';
import {
  elementsInSection,
  getContinuationOptions,
  getFlowTable,
  getRowsFittingOnContinuationPage,
  getSafeContentWidth,
  getRowsFittingOnFirstPage,
  getTableDisplayWidth,
  measureBottomHeight,
  measurePageBands,
  measureStartHeight,
  resolveSection,
} from '../utils/pagination';

export {
  renderLogo,
  renderImage,
  renderText,
  renderRichText,
  renderHeader,
  renderFooter,
  renderVariable,
  renderSignature,
  renderRectangle,
  renderCircle,
  renderLine,
  renderDivider,
  renderQRCode,
  renderBarcode,
  renderTable,
};

export function renderElement(el: EditorElement): string {
  if (!el.visible) return '';
  switch (el.type) {
    case 'logo':
      return renderLogo(el);
    case 'image':
      return renderImage(el);
    case 'text':
      return renderText(el);
    case 'richText':
      return renderRichText(el);
    case 'header':
      return renderHeader(el);
    case 'footer':
      return renderFooter(el);
    case 'rectangle':
      return renderRectangle(el);
    case 'circle':
      return renderCircle(el);
    case 'line':
      return renderLine(el);
    case 'divider':
      return renderDivider(el);
    case 'qrCode':
      return renderQRCode(el);
    case 'barcode':
      return renderBarcode(el);
    case 'table':
      return renderTable(el);
    case 'signature':
      return renderSignature(el);
    case 'variable':
      return renderVariable(el);
    default:
      return '';
  }
}

function offsetElement(el: EditorElement, dx: number, dy: number): EditorElement {
  return { ...el, x: el.x + dx, y: el.y + dy };
}

function renderAbsoluteList(list: EditorElement[]): string {
  return list.map(renderElement).filter(Boolean).join('\n    ');
}

function bgCss(bg: BackgroundSettings): string {
  const parts: string[] = [];
  if (bg.type === 'color' || bg.color) parts.push(`background-color:${bg.color};`);
  if (bg.type === 'image' && bg.imageUrl) {
    parts.push(
      `background-image:url('${bg.imageUrl}');background-size:cover;background-position:center;`,
    );
  }
  if (bg.opacity !== undefined && bg.opacity !== 1) parts.push(`opacity:${bg.opacity};`);
  return parts.join('');
}

/**
 * Bill HTML for Puppeteer:
 *   PAGE  → fixed every page (header band / footer band / watermark)
 *   START → once (logo, parties)
 *   TABLE → flowing items
 *   BOTTOM → after all rows (totals, signature)
 */
function generateBillHtml(
  elements: EditorElement[],
  page: PageSettings,
  background: BackgroundSettings,
  sections?: SectionConfig[],
): string {
  const { headerBand, footerBand, watermarks } = measurePageBands(elements, page, sections);
  const startH = measureStartHeight(elements, headerBand, sections);
  const safe = page.safeArea ?? DEFAULT_SAFE_AREA;

  const pageEls = elementsInSection(elements, 'page', sections, true);
  const topZone = page.height * 0.2;
  const bottomZone = page.height * 0.8;
  const headers = pageEls.filter((el) => el.y + el.height <= topZone || el.y < topZone);
  const footers = pageEls
    .filter((el) => el.y >= bottomZone)
    .map((el) => offsetElement(el, 0, -(page.height - footerBand)));

  const startEls = elementsInSection(elements, 'start', sections, true).map((el) =>
    offsetElement(el, -safe.left, -headerBand),
  );
  const bottomEls = elementsInSection(elements, 'bottom', sections, true);
  const table = getFlowTable(elements, sections);
  const continuation = getContinuationOptions(sections, table);
  const reserves = {
    top: continuation.topReserve,
    bottom: continuation.bottomReserve,
  };

  const firstRows = table
    ? getRowsFittingOnFirstPage(table, page, headerBand, footerBand, startH, reserves)
    : 0;
  const contRows = table
    ? getRowsFittingOnContinuationPage(table, page, headerBand, footerBand, reserves)
    : 0;

  const tableHtml = table
    ? renderTable(table, {
        layout: 'flow',
        marginLeft: Math.max(0, table.x - safe.left),
        width: Math.min(getTableDisplayWidth(table), getSafeContentWidth(page)),
      })
    : '';

  const bottomAnchor = bottomEls.length ? Math.min(...bottomEls.map((e) => e.y)) : 0;
  const bottomHtml = bottomEls.length
    ? renderAbsoluteList(
        bottomEls.map((el) => offsetElement(el, -safe.left, -bottomAnchor)),
      )
    : '';
  const bottomMinH = bottomEls.length
    ? Math.max(measureBottomHeight(elements, sections), 60)
    : 0;

  // Body sections follow the configured order; page chrome is always emitted first.
  // An empty Bottom section must not emit a 60px spacer on its own.
  const fragments: Record<string, string> = {
    start: `<div class="bill-start">\n    ${renderAbsoluteList(startEls)}\n  </div>`,
    table: tableHtml,
    bottom: bottomEls.length ? `<div class="bill-end">\n    ${bottomHtml}\n  </div>` : '',
  };
  const bodyHtml = (sections?.length ? sections : createDefaultSections())
    .filter((s) => s.id !== 'page')
    .sort((a, b) => a.order - b.order)
    .map((s) => fragments[s.id] ?? '')
    .filter(Boolean)
    .join('\n\n  ');
  const safeBodyHtml = `<div class="bill-safe">\n  ${bodyHtml}\n</div>`;

  const watermarkHtml = watermarks
    .map((el) => {
      const html = renderElement(el);
      // Soften watermark feel via wrapper opacity if not already set
      return `<div class="bill-watermark">${html}</div>`;
    })
    .filter(Boolean)
    .join('\n    ');

  const repeatHeader = continuation.repeatHeader;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Bill Template</title>
  <!--
    Bill components:
      PAGE  → every page (footer / watermark / running header)
      START → once (logo, parties, meta)
      TABLE → items; continues on next pages (${continuation.enabled ? 'on' : 'off'})
      BOTTOM → totals + signature AFTER all rows
    Safe area: top ${safe.top}px, right ${safe.right}px, bottom ${safe.bottom}px, left ${safe.left}px.
    Est. rows: ~${firstRows} page 1, ~${contRows} later pages.
    Reserves: top ${reserves.top}px, bottom ${reserves.bottom}px.
  -->
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }

    @page {
      size: ${page.width}px ${page.height}px;
      margin: ${headerBand}px 0 ${footerBand}px 0;
    }

    html, body {
      width: ${page.width}px;
      font-family: Inter, Arial, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      color: #111827;
      ${bgCss(background)}
    }

    .bill-page-header {
      position: fixed;
      top: 0;
      left: 0;
      width: ${page.width}px;
      height: ${headerBand}px;
      overflow: hidden;
      z-index: 1000;
    }

    .bill-page-footer {
      position: fixed;
      bottom: 0;
      left: 0;
      width: ${page.width}px;
      height: ${footerBand}px;
      overflow: hidden;
      z-index: 1000;
    }

    .bill-watermark {
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
      opacity: 0.12;
    }

    /* Body-only inset: page chrome stays full bleed, data stays inside this box. */
    .bill-safe {
      width: ${page.width}px;
      padding: ${safe.top}px ${safe.right}px ${safe.bottom}px ${safe.left}px;
      box-sizing: border-box;
    }

    .bill-start {
      position: relative;
      width: 100%;
      min-height: ${Math.max(startH, 1)}px;
      z-index: 1;
    }

    .pdf-table-flow {
      page-break-inside: auto;
      z-index: 1;
      position: relative;
      padding-bottom: ${reserves.bottom}px;
    }
    .pdf-data-table { width: 100%; border-collapse: collapse; }
    .pdf-data-table thead {
      ${repeatHeader ? 'display: table-header-group;' : 'display: table-row-group;'}
    }
    .pdf-data-table thead th { padding-top: ${reserves.top}px; }
    .pdf-data-table tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .bill-end {
      position: relative;
      width: 100%;
      min-height: ${bottomMinH}px;
      page-break-inside: avoid;
      break-inside: avoid;
      z-index: 1;
    }
  </style>
</head>
<body>
  <div class="bill-page-header">
    ${renderAbsoluteList(headers)}
  </div>

  <div class="bill-page-footer">
    ${renderAbsoluteList(footers)}
  </div>

  ${watermarkHtml}

  ${safeBodyHtml}
</body>
</html>`;
}

function generateSinglePageHtml(
  elements: EditorElement[],
  page: PageSettings,
  background: BackgroundSettings,
  sections?: SectionConfig[],
): string {
  const sorted = [...elements]
    .filter((e) => e.visible && isSectionEnabled(sections, resolveSection(e)))
    .sort((a, b) => a.zIndex - b.zIndex);
  const safe = page.safeArea ?? DEFAULT_SAFE_AREA;
  const chrome = sorted.filter((e) => resolveSection(e) === 'page').map(renderElement);
  const bodyEls = sorted
    .filter((e) => resolveSection(e) !== 'page')
    .map((el) => offsetElement(el, -safe.left, 0));
  const body = [
    ...chrome,
    `<div style="width:${page.width}px;padding:${safe.top}px ${safe.right}px ${safe.bottom}px ${safe.left}px;box-sizing:border-box">${bodyEls
      .map(renderElement)
      .filter(Boolean)
      .join('\n  ')}</div>`,
  ]
    .filter(Boolean)
    .join('\n  ');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Bill Template</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      width: ${page.width}px;
      height: ${page.height}px;
      overflow: hidden;
      position: relative;
      font-family: Inter, Arial, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      ${bgCss(background)}
    }
  </style>
</head>
<body>
  ${body}
</body>
</html>`;
}

export function generateHandlebarsHtml(
  elements: EditorElement[],
  page: PageSettings,
  background: BackgroundSettings,
  sections?: SectionConfig[],
): string {
  const table = getFlowTable(elements, sections);
  const continuation = getContinuationOptions(sections, table);
  if (table && continuation.enabled) {
    return generateBillHtml(elements, page, background, sections);
  }
  return generateSinglePageHtml(elements, page, background, sections);
}

export function exportTemplateJson(
  elements: EditorElement[],
  page: PageSettings,
  background: BackgroundSettings,
  sections?: SectionConfig[],
): string {
  return JSON.stringify(
    {
      version: 2,
      page,
      background,
      sections: sections?.length ? sections : createDefaultSections(),
      elements,
    },
    null,
    2,
  );
}
