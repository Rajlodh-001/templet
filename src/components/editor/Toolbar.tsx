import { useState } from 'react';
import {
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Eye,
  FileText,
  Code2,
  Download,
  Grid3x3,
  Ruler,
  Magnet,
  Sun,
  Moon,
  Monitor,
  Braces,
} from 'lucide-react';
import { useAppDispatch, useAppSelector, useResolvedTheme } from '../../hooks';
import {
  redo,
  setDemoMode,
  setTheme,
  setGeneratedHtml,
  setOrientation,
  setPaperSize,
  setPreviewMode,
  setZoom,
  undo,
  updatePageSettings,
} from '../../store/editorSlice';
import { PAPER_SIZES } from '../../utils/pageSizes';
import type { PaperSize } from '../../types';
import { generateHandlebarsHtml, exportTemplateJson } from '../../renderer';
import { downloadTextFile } from '../../utils/elements';
import { GenerateModal } from './GenerateModal';
import { HtmlPreviewModal } from './HtmlPreviewModal';

export function Toolbar() {
  const dispatch = useAppDispatch();
  const {
    page,
    background,
    elements,
    sections,
    zoom,
    previewMode,
    history,
    future,
    theme,
    demoMode,
  } = useAppSelector((s) => s.editor);
  const resolvedTheme = useResolvedTheme();
  const [showGenerate, setShowGenerate] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [html, setHtml] = useState('');

  const demoOrder = [null, 'short', 'medium', 'long'] as const;
  const cycleDemo = () => {
    const next = demoOrder[(demoOrder.indexOf(demoMode) + 1) % demoOrder.length];
    dispatch(setDemoMode(next));
  };

  const onGenerate = () => {
    const result = generateHandlebarsHtml(elements, page, background, sections);
    setHtml(result);
    dispatch(setGeneratedHtml(result));
    setShowGenerate(true);
  };

  const onDownloadJson = () => {
    const json = exportTemplateJson(elements, page, background, sections);
    downloadTextFile('pdf-template.json', json, 'application/json');
  };

  return (
    <>
      <header className="toolbar">
        <div className="toolbar-brand">
          <span className="brand-mark">PDF</span>
          <span className="brand-name">Template Designer</span>
        </div>

        <div className="toolbar-group">
          <button title="Undo" disabled={!history.length} onClick={() => dispatch(undo())}>
            <Undo2 size={16} />
          </button>
          <button title="Redo" disabled={!future.length} onClick={() => dispatch(redo())}>
            <Redo2 size={16} />
          </button>
        </div>

        <div className="toolbar-group">
          <select
            className="toolbar-select"
            value={page.paperSize}
            onChange={(e) => dispatch(setPaperSize(e.target.value as PaperSize))}
          >
            {(Object.keys(PAPER_SIZES) as PaperSize[]).map((key) => (
              <option key={key} value={key}>
                {PAPER_SIZES[key].label}
              </option>
            ))}
          </select>
          <select
            className="toolbar-select"
            value={page.orientation}
            onChange={(e) =>
              dispatch(setOrientation(e.target.value as 'portrait' | 'landscape'))
            }
          >
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
          {page.paperSize === 'Custom' && (
            <>
              <input
                type="number"
                className="toolbar-input"
                value={page.width}
                onChange={(e) =>
                  dispatch(updatePageSettings({ width: Number(e.target.value) }))
                }
                title="Width"
              />
              <span>×</span>
              <input
                type="number"
                className="toolbar-input"
                value={page.height}
                onChange={(e) =>
                  dispatch(updatePageSettings({ height: Number(e.target.value) }))
                }
                title="Height"
              />
            </>
          )}
        </div>

        <div className="toolbar-group">
          <button title="Zoom Out" onClick={() => dispatch(setZoom(zoom - 0.1))}>
            <ZoomOut size={16} />
          </button>
          <span className="zoom-label">{Math.round(zoom * 100)}%</span>
          <button title="Zoom In" onClick={() => dispatch(setZoom(zoom + 0.1))}>
            <ZoomIn size={16} />
          </button>
          <button
            title="Toggle Grid"
            className={page.showGrid ? 'active' : ''}
            onClick={() => dispatch(updatePageSettings({ showGrid: !page.showGrid }))}
          >
            <Grid3x3 size={16} />
          </button>
          <button
            title="Toggle Rulers"
            className={page.showRulers ? 'active' : ''}
            onClick={() => dispatch(updatePageSettings({ showRulers: !page.showRulers }))}
          >
            <Ruler size={16} />
          </button>
          <button
            title="Snap"
            className={page.snapToGrid || page.snapToObjects ? 'active' : ''}
            onClick={() =>
              dispatch(
                updatePageSettings({
                  snapToGrid: !page.snapToGrid,
                  snapToObjects: !page.snapToObjects,
                }),
              )
            }
          >
            <Magnet size={16} />
          </button>
          <button
            title="Preview with sample data"
            className={previewMode ? 'active' : ''}
            onClick={() => dispatch(setPreviewMode(!previewMode))}
          >
            <Eye size={16} />
          </button>
          <button
            title={`Fill template with dummy data — currently ${demoMode ?? 'off'}. Click to cycle short → medium → long → off.`}
            className={demoMode ? 'active demo-toggle' : 'demo-toggle'}
            onClick={cycleDemo}
          >
            <Braces size={16} />
            <span className="demo-label">{demoMode ? demoMode : 'Dummy'}</span>
          </button>
        </div>

        <div className="toolbar-group theme-group" title={`Theme: ${theme} (resolved: ${resolvedTheme})`}>
          <button
            title="Light theme"
            className={theme === 'light' ? 'active theme-toggle' : 'theme-toggle'}
            onClick={() => dispatch(setTheme('light'))}
          >
            <Sun size={16} />
          </button>
          <button
            title="Dark theme"
            className={theme === 'dark' ? 'active theme-toggle' : 'theme-toggle'}
            onClick={() => dispatch(setTheme('dark'))}
          >
            <Moon size={16} />
          </button>
          <button
            title="System theme"
            className={theme === 'system' ? 'active theme-toggle' : 'theme-toggle'}
            onClick={() => dispatch(setTheme('system'))}
          >
            <Monitor size={16} />
          </button>
        </div>

        <div className="toolbar-group toolbar-end">
          <button
            className="btn-secondary"
            onClick={() => setShowPreview(true)}
            title="Preview rendered pages with the selected dummy data"
          >
            <FileText size={16} />
            HTML Preview
          </button>
          <button className="btn-secondary" onClick={onDownloadJson} title="Download JSON">
            <Download size={16} />
            JSON
          </button>
          <button className="btn-primary" onClick={onGenerate}>
            <Code2 size={16} />
            Generate Handlebars Template
          </button>
        </div>
      </header>

      {showGenerate && (
        <GenerateModal html={html} onClose={() => setShowGenerate(false)} />
      )}
      {showPreview && <HtmlPreviewModal onClose={() => setShowPreview(false)} />}
    </>
  );
}
