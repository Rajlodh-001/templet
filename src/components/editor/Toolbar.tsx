import { useState } from 'react';
import {
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Eye,
  Code2,
  Download,
  Grid3x3,
  Ruler,
  Magnet,
  RotateCcw,
  Paintbrush,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import {
  redo,
  setGeneratedHtml,
  setOrientation,
  setPaperSize,
  setPreviewMode,
  setZoom,
  undo,
  updatePageSettings,
  resetTemplate,
  setEditorMode,
} from '../../store/editorSlice';
import { PAPER_SIZES } from '../../utils/pageSizes';
import type { PaperSize } from '../../types';
import { generateHandlebarsHtml, exportTemplateJson } from '../../renderer';
import { downloadTextFile } from '../../utils/elements';
import { GenerateModal } from './GenerateModal';
import { ResetConfirmModal } from './ResetConfirmModal';
import { ThemeModal } from './ThemeModal';

export function Toolbar() {
  const dispatch = useAppDispatch();
  const { page, background, elements, zoom, previewMode, history, future, editorMode } = useAppSelector(
    (s) => s.editor,
  );
  const [showGenerate, setShowGenerate] = useState(false);
  const [showTheme, setShowTheme] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [html, setHtml] = useState('');
  const [themeJson, setThemeJson] = useState('');

  const onGenerate = () => {
    const result = generateHandlebarsHtml(elements, page, background, editorMode);
    setHtml(result);
    dispatch(setGeneratedHtml(result));
    setShowGenerate(true);
  };

  const onGenerateTheme = () => {
    const table = elements.find((e) => e.type === 'table');
    const headerBg = table?.styles?.headerBackgroundColor || '#0f766e';
    const headerText = table?.styles?.headerTextColor || '#ffffff';
    const borderColor = table?.styles?.borderColor || '#e2e8f0';
    const mainFont = elements.find((e) => e.styles?.fontFamily)?.styles?.fontFamily || 'Inter, Arial, sans-serif';

    const themeConfig = {
      colors: {
        primary: headerBg,
        secondary: '#64748b',
        text: '#0f172a',
        background: background.color || '#ffffff',
        border: borderColor,
        rowBorder: borderColor,
        strongBorder: borderColor,
        tableHeaderBg: headerBg,
        tableHeaderText: headerText,
        muted: '#64748b'
      },
      fonts: {
        body: mainFont
      },
      layout: {
        showHeader: true,
        compact: false
      }
    };
    
    setThemeJson(JSON.stringify(themeConfig, null, 2));
    setShowTheme(true);
  };

  const onDownloadJson = () => {
    const json = exportTemplateJson(elements, page, background);
    downloadTextFile('pdf-template.json', json, 'application/json');
  };

  return (
    <>
      <header className="flex items-center gap-4 px-6 h-14 bg-white border-b border-slate-200 shadow-sm z-30 select-none">
        <div className="flex items-center gap-2 mr-2">
          <span className="px-1.5 py-0.5 bg-slate-950 text-white rounded text-[10px] font-black uppercase tracking-wider">PDF</span>
          <span className="text-sm font-semibold text-slate-800 tracking-tight">Template Designer</span>
        </div>

        <div className="flex bg-slate-100 p-0.5 rounded-md border border-slate-200/50">
          <button
            onClick={() => dispatch(setEditorMode('absolute'))}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              editorMode === 'absolute'
                ? 'bg-white text-indigo-600 shadow-xs border border-slate-200/60'
                : 'text-slate-500 hover:text-slate-850'
            }`}
          >
            Absolute
          </button>
          <button
            onClick={() => dispatch(setEditorMode('flow'))}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              editorMode === 'flow'
                ? 'bg-white text-indigo-600 shadow-xs border border-slate-200/60'
                : 'text-slate-500 hover:text-slate-850'
            }`}
          >
            Flow
          </button>
        </div>

        <div className="flex items-center gap-1.5 border-r border-slate-200 pr-4">
          <button
            title="Undo"
            disabled={!history.length}
            onClick={() => dispatch(undo())}
            className={`p-1.5 rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed ${
              !history.length
                ? 'text-slate-300'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            <Undo2 size={16} />
          </button>
          <button
            title="Redo"
            disabled={!future.length}
            onClick={() => dispatch(redo())}
            className={`p-1.5 rounded-md transition-colors cursor-pointer disabled:cursor-not-allowed ${
              !future.length
                ? 'text-slate-300'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            <Redo2 size={16} />
          </button>
        </div>

        <div className="flex items-center gap-2 border-r border-slate-200 pr-4">
          <select
            className="px-2 py-1 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md outline-none hover:bg-slate-100 focus:border-slate-400 focus:bg-white transition-all cursor-pointer"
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
            className="px-2 py-1 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md outline-none hover:bg-slate-100 focus:border-slate-400 focus:bg-white transition-all cursor-pointer"
            value={page.orientation}
            onChange={(e) =>
              dispatch(setOrientation(e.target.value as 'portrait' | 'landscape'))
            }
          >
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
          {page.paperSize === 'Custom' && (
            <div className="flex items-center gap-1">
              <input
                type="number"
                className="w-14 px-1.5 py-1 text-xs text-center font-medium bg-slate-50 border border-slate-200 rounded-md outline-none focus:border-slate-400 focus:bg-white"
                value={page.width}
                onChange={(e) =>
                  dispatch(updatePageSettings({ width: Number(e.target.value) }))
                }
                title="Width"
              />
              <span className="text-slate-400 text-xs">×</span>
              <input
                type="number"
                className="w-14 px-1.5 py-1 text-xs text-center font-medium bg-slate-50 border border-slate-200 rounded-md outline-none focus:border-slate-400 focus:bg-white"
                value={page.height}
                onChange={(e) =>
                  dispatch(updatePageSettings({ height: Number(e.target.value) }))
                }
                title="Height"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 border-r border-slate-200 pr-4">
          <button
            title="Zoom Out"
            onClick={() => dispatch(setZoom(zoom - 0.1))}
            className="p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-950 rounded-md cursor-pointer"
          >
            <ZoomOut size={16} />
          </button>
          <span className="text-xs font-semibold text-slate-600 w-10 text-center select-none">{Math.round(zoom * 100)}%</span>
          <button
            title="Zoom In"
            onClick={() => dispatch(setZoom(zoom + 0.1))}
            className="p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-950 rounded-md cursor-pointer"
          >
            <ZoomIn size={16} />
          </button>
          <button
            title="Toggle Grid"
            onClick={() => dispatch(updatePageSettings({ showGrid: !page.showGrid }))}
            className={`p-1.5 rounded-md cursor-pointer ${
              page.showGrid
                ? 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            <Grid3x3 size={16} />
          </button>
          <button
            title="Toggle Rulers"
            onClick={() => dispatch(updatePageSettings({ showRulers: !page.showRulers }))}
            className={`p-1.5 rounded-md cursor-pointer ${
              page.showRulers
                ? 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            <Ruler size={16} />
          </button>
          <button
            title="Snap"
            onClick={() =>
              dispatch(
                updatePageSettings({
                  snapToGrid: !page.snapToGrid,
                  snapToObjects: !page.snapToObjects,
                }),
              )
            }
            className={`p-1.5 rounded-md cursor-pointer ${
              page.snapToGrid || page.snapToObjects
                ? 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            <Magnet size={16} />
          </button>
          <button
            title="Preview with sample data"
            onClick={() => dispatch(setPreviewMode(!previewMode))}
            className={`p-1.5 rounded-md cursor-pointer ${
              previewMode
                ? 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
            }`}
          >
            <Eye size={16} />
          </button>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium cursor-pointer transition-all shadow-xs"
            onClick={() => setShowReset(true)}
            title="Reset Template"
          >
            <RotateCcw size={14} />
            Reset
          </button>
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium cursor-pointer transition-all shadow-xs"
            onClick={onGenerateTheme}
            title="Generate Theme Config JSON"
          >
            <Paintbrush size={14} />
            Theme
          </button>
          <button
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 rounded-md text-xs font-medium cursor-pointer transition-all shadow-xs"
            onClick={onDownloadJson}
            title="Download JSON"
          >
            <Download size={14} />
            JSON
          </button>
          <button
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-xs font-semibold cursor-pointer transition-all shadow-xs"
            onClick={onGenerate}
          >
            <Code2 size={14} />
            Generate Handlebars Template
          </button>
        </div>
      </header>

      {showGenerate && (
        <GenerateModal html={html} onClose={() => setShowGenerate(false)} />
      )}

      {showTheme && (
        <ThemeModal json={themeJson} onClose={() => setShowTheme(false)} />
      )}

      <ResetConfirmModal
        isOpen={showReset}
        onConfirm={() => dispatch(resetTemplate())}
        onClose={() => setShowReset(false)}
      />
    </>
  );
}
