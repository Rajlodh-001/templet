import { useAppDispatch, useAppSelector } from '../../hooks';
import {
  setSelection,
  deleteSelected,
  moveElementUp,
  moveElementDown,
} from '../../store/editorSlice';
import { ArrowUp, ArrowDown, Trash2, ShieldAlert } from 'lucide-react';
import type { EditorElement } from '../../types';
import { resolveSection } from '../../utils/pagination';

export function FlowCanvas() {
  const dispatch = useAppDispatch();
  const { elements, selection, background, page } = useAppSelector((s) => s.editor);

  // Group elements by their logical layout section
  const headerEls = elements.filter((e) => resolveSection(e) === 'page' && (e.type === 'header' || e.id.includes('header'))).sort((a, b) => a.zIndex - b.zIndex);
  const startEls = elements.filter((e) => resolveSection(e) === 'start').sort((a, b) => a.zIndex - b.zIndex);
  const tableEls = elements.filter((e) => resolveSection(e) === 'table').sort((a, b) => a.zIndex - b.zIndex);
  const endEls = elements.filter((e) => resolveSection(e) === 'end').sort((a, b) => a.zIndex - b.zIndex);
  const footerEls = elements.filter((e) => resolveSection(e) === 'page' && (e.type === 'footer' || e.id.includes('footer'))).sort((a, b) => a.zIndex - b.zIndex);

  const selectItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch(setSelection([id]));
  };

  const renderFlowElement = (el: EditorElement) => {
    const isSelected = selection.includes(el.id);
    
    // Style properties based on element state
    const textAlign = el.styles?.align || 'left';
    const fontWeight = el.styles?.fontWeight || 'normal';
    const color = el.styles?.color || '#0f172a';
    const fontSize = el.styles?.fontSize || 12;

    let contentJSX = null;

    if (el.type === 'text' || el.type === 'variable' || el.type === 'header' || el.type === 'footer') {
      contentJSX = (
        <div style={{ textAlign, fontWeight, color, fontSize }} className="w-full break-words leading-relaxed font-sans">
          {el.placeholder || el.content || el.label || el.type}
        </div>
      );
    } else if (el.type === 'logo' || el.type === 'image') {
      contentJSX = (
        <div className={`flex justify-start items-center ${textAlign === 'center' ? 'justify-center' : textAlign === 'right' ? 'justify-end' : ''}`}>
          {el.src || el.placeholder ? (
            <img 
              src={el.src || '/placeholder-logo.png'} 
              alt={el.label} 
              className="max-h-12 max-w-[160px] object-contain rounded"
            />
          ) : (
            <div className="px-4 py-2 border border-dashed border-slate-300 rounded text-xs font-semibold text-slate-400 bg-slate-50 uppercase tracking-wider">
              {el.label || 'Image Placeholder'}
            </div>
          )}
        </div>
      );
    } else if (el.type === 'divider' || el.type === 'line') {
      contentJSX = (
        <div className="w-full py-1">
          <hr style={{ borderColor: color }} className="border-t w-full" />
        </div>
      );
    } else if (el.type === 'table') {
      const isClubTax = !!el.styles?.clubTax;
      const isClubQty = !!el.styles?.clubQty;
      const isClubHsn = !!el.styles?.clubHsn;
      
      const baseCols = (el.columns ?? []).filter(
        (c) => !el.styles?.visibleColumns || el.styles.visibleColumns.includes(c.key),
      );
      const cols = baseCols.filter(col => {
        if (col.key === 'taxRate' && isClubTax) return false;
        if (col.key === 'unit' && isClubQty) return false;
        const isHsnKey = ['hsnsac', 'hsn', 'hsn_sac'].includes(col.key.toLowerCase());
        if (isHsnKey && isClubHsn) return false;
        return true;
      });

      const totalWidth = cols.reduce((sum, c) => sum + (c.width ?? 100), 0);

      const headerBg = el.styles?.headerBackgroundColor || '#111827';
      const headerColor = el.styles?.headerTextColor || '#ffffff';
      const borderColor = el.styles?.borderColor || '#e5e7eb';
      const altRow = el.styles?.alternateRowColor || '#f9fafb';
      const fontFamily = el.styles?.fontFamily || 'sans-serif';
      const fontSize = el.styles?.fontSize || 11;
      const textColor = el.styles?.color || '#111827';

      contentJSX = (
        <div className="w-full overflow-x-auto my-3 border rounded-lg" style={{ borderColor, fontFamily }}>
          <table className="w-full border-collapse" style={{ fontSize, color: textColor }}>
            <thead>
              <tr style={{ backgroundColor: headerBg, color: headerColor }}>
                {cols.map((c) => {
                  const pct = totalWidth > 0 ? `${((c.width ?? 100) / totalWidth) * 100}%` : 'auto';
                  return (
                    <th key={c.key} className="p-2.5 text-left font-bold" style={{ borderBottom: `1px solid ${borderColor}`, width: pct }}>
                      {c.label}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              <tr className="bg-white">
                {cols.map((c) => {
                  const pct = totalWidth > 0 ? `${((c.width ?? 100) / totalWidth) * 100}%` : 'auto';
                  return (
                    <td key={c.key} className="p-2.5" style={{ borderBottom: `1px solid ${borderColor}`, width: pct }}>
                      {c.key === 'index' ? '1' : `[${c.label}]`}
                    </td>
                  );
                })}
              </tr>
              <tr style={{ backgroundColor: altRow }}>
                {cols.map((c) => {
                  const pct = totalWidth > 0 ? `${((c.width ?? 100) / totalWidth) * 100}%` : 'auto';
                  return (
                    <td key={c.key} className="p-2.5" style={{ borderBottom: `1px solid ${borderColor}`, width: pct }}>
                      {c.key === 'index' ? '2' : `[${c.label}]`}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      );
    } else {
      contentJSX = (
        <div className="text-xs text-slate-500 font-semibold p-2 bg-slate-50 rounded border border-slate-150 flex items-center gap-1.5 w-full">
          <ShieldAlert size={14} className="text-amber-500" />
          {el.label || el.type}
        </div>
      );
    }

    return (
      <div
        key={el.id}
        onClick={(e) => selectItem(el.id, e)}
        className={`group relative p-3 my-1 rounded-lg border-2 transition-all duration-150 w-full ${
          isSelected 
            ? 'border-indigo-500 bg-indigo-50/10 shadow-xs' 
            : 'border-transparent hover:border-slate-200 hover:bg-slate-50/40'
        }`}
      >
        {/* Render Element Content */}
        {contentJSX}

        {/* Hover / Active Reordering Controls */}
        <div className="absolute right-2 top-2 hidden group-hover:flex items-center gap-1 bg-white border border-slate-200 rounded-md shadow-xs p-0.5 z-20 transition-all select-none" onClick={(e) => e.stopPropagation()}>
          <button
            title="Move Up"
            onClick={() => dispatch(moveElementUp(el.id))}
            className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded"
          >
            <ArrowUp size={12} />
          </button>
          <button
            title="Move Down"
            onClick={() => dispatch(moveElementDown(el.id))}
            className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded"
          >
            <ArrowDown size={12} />
          </button>
          <button
            title="Delete"
            onClick={() => {
              dispatch(setSelection([el.id]));
              dispatch(deleteSelected());
            }}
            className="p-1 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    );
  };

  const pageBgColor = background.color || '#ffffff';

  return (
    <div className="flex flex-col items-center w-full min-h-full py-4">
      {/* Flow Page Container */}
      <div 
        style={{ 
          width: `${page.width}px`, 
          backgroundColor: pageBgColor,
          minHeight: `${page.height}px` 
        }} 
        className="flex flex-col p-12 border border-slate-200 shadow-lg rounded-xl relative select-none transition-all duration-300 font-sans"
        onClick={() => dispatch(setSelection([]))}
      >
        {/* Page Header Band */}
        {headerEls.length > 0 && (
          <div className="w-full pb-4 mb-4 border-b border-dashed border-slate-200 flex flex-col gap-2">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Page Header</span>
            {headerEls.map(renderFlowElement)}
          </div>
        )}

        {/* Bill Start Section */}
        <div className="w-full flex flex-col gap-2 min-h-[80px]">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Bill Start</span>
          {startEls.map(renderFlowElement)}
          {startEls.length === 0 && (
            <div className="text-center py-4 text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
              Drag start elements here
            </div>
          )}
        </div>

        {/* Bill Table Section */}
        <div className="w-full flex flex-col gap-2 min-h-[80px] mt-6">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Bill Table</span>
          {tableEls.map(renderFlowElement)}
          {tableEls.length === 0 && (
            <div className="text-center py-4 text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
              Add table columns here
            </div>
          )}
        </div>

        {/* Bill End Section */}
        <div className="w-full flex flex-col gap-2 min-h-[80px] mt-6 flex-1">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Bill End (Totals & Signature)</span>
          {endEls.map(renderFlowElement)}
          {endEls.length === 0 && (
            <div className="text-center py-4 text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
              Place totals and signature here
            </div>
          )}
        </div>

        {/* Page Footer Band */}
        {footerEls.length > 0 && (
          <div className="w-full pt-4 mt-6 border-t border-dashed border-slate-200 flex flex-col gap-2">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Page Footer</span>
            {footerEls.map(renderFlowElement)}
          </div>
        )}
      </div>
    </div>
  );
}
