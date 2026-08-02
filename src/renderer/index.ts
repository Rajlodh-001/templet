import type { BackgroundSettings, EditorElement, PageSettings } from '../types';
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
  getFlowTable,
  getRowsFittingOnContinuationPage,
  getRowsFittingOnFirstPage,
  getTableDisplayWidth,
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
 *   END   → after all rows (totals, signature)
 */
function generateBillHtml(
  elements: EditorElement[],
  page: PageSettings,
  background: BackgroundSettings,
): string {
  const { headerBand, footerBand, watermarks } = measurePageBands(elements, page);
  const startH = measureStartHeight(elements, headerBand);

  const pageEls = elementsInSection(elements, 'page');
  const topZone = page.height * 0.2;
  const bottomZone = page.height * 0.8;
  const headers = pageEls.filter((el) => el.y + el.height <= topZone || el.y < topZone);
  const footers = pageEls
    .filter((el) => el.y >= bottomZone)
    .map((el) => offsetElement(el, 0, -(page.height - footerBand)));

  const startEls = elementsInSection(elements, 'start').map((el) =>
    offsetElement(el, 0, -headerBand),
  );
  const endEls = elementsInSection(elements, 'end');
  const table = getFlowTable(elements);

  const firstRows = table
    ? getRowsFittingOnFirstPage(table, page, headerBand, footerBand, startH)
    : 0;
  const contRows = table
    ? getRowsFittingOnContinuationPage(table, page, headerBand, footerBand)
    : 0;

  const tableHtml = table
    ? renderTable(table, {
        layout: 'flow',
        marginLeft: table.x,
        width: getTableDisplayWidth(table),
      })
    : '';

  const endAnchor = endEls.length ? Math.min(...endEls.map((e) => e.y)) : 0;
  const endHtml = renderAbsoluteList(endEls.map((el) => offsetElement(el, 0, -endAnchor)));
  const endMinH = endEls.reduce((m, el) => Math.max(m, el.y - endAnchor + el.height), 60);

  const watermarkHtml = watermarks
    .map((el) => {
      const html = renderElement(el);
      // Soften watermark feel via wrapper opacity if not already set
      return `<div class="bill-watermark">${html}</div>`;
    })
    .filter(Boolean)
    .join('\n    ');

  const repeatHeader = table?.repeatHeader !== false;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Bill Template</title>
  <!--
    Bill components:
      PAGE  → every page (footer / watermark / running header)
      START → once (logo, parties, meta)
      TABLE → items; continues on next pages
      END   → totals + signature AFTER all rows
    Est. rows: ~${firstRows} page 1, ~${contRows} later pages.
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

    .bill-start {
      position: relative;
      width: ${page.width}px;
      min-height: ${Math.max(startH, 1)}px;
      z-index: 1;
    }

    .pdf-table-flow { page-break-inside: auto; z-index: 1; position: relative; }
    .pdf-data-table { width: 100%; border-collapse: collapse; }
    .pdf-data-table thead {
      ${repeatHeader ? 'display: table-header-group;' : 'display: table-row-group;'}
    }
    .pdf-data-table tr {
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .bill-end {
      position: relative;
      width: ${page.width}px;
      min-height: ${endMinH}px;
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

  <div class="bill-start">
    ${renderAbsoluteList(startEls)}
  </div>

  ${tableHtml}

  <div class="bill-end">
    ${endHtml}
  </div>
</body>
</html>`;
}

function generateSinglePageHtml(
  elements: EditorElement[],
  page: PageSettings,
  background: BackgroundSettings,
): string {
  const sorted = [...elements]
    .filter((e) => e.visible)
    .sort((a, b) => a.zIndex - b.zIndex);
  const body = sorted.map(renderElement).filter(Boolean).join('\n  ');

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

function renderFlowElementHtml(el: EditorElement): string {
  if (!el.visible) return '';
  
  const align = el.styles?.align || 'left';
  const fontWeight = el.styles?.fontWeight || 'normal';
  const color = el.styles?.color || '#111827';
  const fontSize = el.styles?.fontSize || 12;
  const fontFamily = el.styles?.fontFamily || 'Inter, Arial, sans-serif';

  const styleStr = `font-family:${fontFamily};font-size:${fontSize}px;font-weight:${fontWeight};color:${color};text-align:${align};margin-bottom:12px;`;

  switch (el.type) {
    case 'text':
    case 'variable':
    case 'header':
    case 'footer':
      return `<div style="${styleStr}line-height:1.5;">${el.placeholder || el.content || el.label || ''}</div>`;
    case 'logo':
    case 'image':
      if (el.mediaMode === 'handlebars') {
        return `<div style="text-align:${align};margin-bottom:12px;"><img src="${el.placeholder || ''}" style="max-height:48px;max-width:160px;object-fit:contain;" alt="image"></div>`;
      }
      if (el.mediaType === 'svg' && el.svgContent) {
        return `<div style="text-align:${align};margin-bottom:12px;">${el.svgContent}</div>`;
      }
      return `<div style="text-align:${align};margin-bottom:12px;"><img src="${el.src || ''}" style="max-height:48px;max-width:160px;object-fit:contain;" alt="image"></div>`;
    case 'divider':
    case 'line':
      return `<hr style="border:none;border-top:1px solid ${color};margin:16px 0;width:100%;">`;
    case 'table':
      return renderTable(el, { layout: 'flow', width: 800 });
    default:
      return '';
  }
}

function generateFlowBillHtml(
  elements: EditorElement[],
  page: PageSettings,
  background: BackgroundSettings,
): string {
  const headerEls = elements.filter((e) => resolveSection(e) === 'page' && (e.type === 'header' || e.id.includes('header'))).sort((a, b) => a.zIndex - b.zIndex);
  const startEls = elements.filter((e) => resolveSection(e) === 'start').sort((a, b) => a.zIndex - b.zIndex);
  const tableEls = elements.filter((e) => resolveSection(e) === 'table').sort((a, b) => a.zIndex - b.zIndex);
  const endEls = elements.filter((e) => resolveSection(e) === 'end').sort((a, b) => a.zIndex - b.zIndex);
  const footerEls = elements.filter((e) => resolveSection(e) === 'page' && (e.type === 'footer' || e.id.includes('footer'))).sort((a, b) => a.zIndex - b.zIndex);

  const headerHtml = headerEls.map(renderFlowElementHtml).filter(Boolean).join('\n  ');
  const startHtml = startEls.map(renderFlowElementHtml).filter(Boolean).join('\n  ');
  const tableHtml = tableEls.map(renderFlowElementHtml).filter(Boolean).join('\n  ');
  const endHtml = endEls.map(renderFlowElementHtml).filter(Boolean).join('\n  ');
  const footerHtml = footerEls.map(renderFlowElementHtml).filter(Boolean).join('\n  ');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Bill Template</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    @page {
      size: ${page.width}px ${page.height}px;
      margin: 40px;
    }
    html, body {
      font-family: Inter, Arial, sans-serif;
      color: #111827;
      line-height: 1.5;
      padding: 20px;
      ${bgCss(background)}
    }
    .bill-header { margin-bottom: 24px; border-bottom: 1px dashed #e2e8f0; padding-bottom: 12px; }
    .bill-start { margin-bottom: 24px; }
    .bill-table { margin-bottom: 24px; }
    .bill-end { margin-bottom: 24px; page-break-inside: avoid; }
    .bill-footer { margin-top: 32px; border-top: 1px dashed #e2e8f0; padding-top: 12px; }
    .pdf-data-table { width: 100%; border-collapse: collapse; }
    .pdf-data-table th { padding: 8px; text-align: left; font-weight: bold; }
    .pdf-data-table td { padding: 8px; }
  </style>
</head>
<body>

  ${headerHtml ? `<div class="bill-header">\n    ${headerHtml}\n  </div>` : ''}

  <div class="bill-start">
    ${startHtml}
  </div>

  <div class="bill-table">
    ${tableHtml}
  </div>

  <div class="bill-end">
    ${endHtml}
  </div>

  ${footerHtml ? `<div class="bill-footer">\n    ${footerHtml}\n  </div>` : ''}

</body>
</html>`;
}

export function generateHandlebarsHtml(
  elements: EditorElement[],
  page: PageSettings,
  background: BackgroundSettings,
  editorMode?: 'absolute' | 'flow',
): string {
  if (editorMode === 'flow') {
    return generateFlowBillHtml(elements, page, background);
  }
  const table = getFlowTable(elements);
  if (table && table.paginate !== false) {
    return generateBillHtml(elements, page, background);
  }
  return generateSinglePageHtml(elements, page, background);
}

export function exportTemplateJson(
  elements: EditorElement[],
  page: PageSettings,
  background: BackgroundSettings,
): string {
  return JSON.stringify({ page, background, elements }, null, 2);
}
