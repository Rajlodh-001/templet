import { Eye, EyeOff, Lock, Unlock } from 'lucide-react';
import { DOCUMENT_SECTIONS } from '../../architecture/sections';
import { useAppDispatch, useAppSelector } from '../../hooks';
import {
  setActiveSection,
  setSelection,
  toggleLock,
  toggleVisibility,
  updateElement,
} from '../../store/editorSlice';
import type { SectionId } from '../../types';
import { resolveSection } from '../../utils/pagination';

export function LayersPanel() {
  const dispatch = useAppDispatch();
  const { elements, selection, activeSection } = useAppSelector((s) => s.editor);

  return (
    <div className="p-5 flex-1 overflow-auto flex flex-col">
      <h3 className="text-sm font-bold text-slate-900 mb-1 tracking-tight">Layers</h3>
      <p className="text-[11px] text-slate-500 leading-normal mb-4">
        Grouped by bill part. Move items between <strong className="text-slate-700">Page</strong>, <strong className="text-slate-700">Start</strong>,{' '}
        <strong className="text-slate-700">Table</strong>, and <strong className="text-slate-700">End</strong> here.
      </p>

      <div className="flex flex-col gap-2">
        {DOCUMENT_SECTIONS.map((sec) => {
          const list = elements
            .filter((e) => resolveSection(e) === sec.id)
            .sort((a, b) => b.zIndex - a.zIndex);
          const open = activeSection === sec.id;

          return (
            <div key={sec.id} className={`border rounded-lg overflow-hidden transition-all ${
              open ? 'border-slate-300 shadow-xs' : 'border-slate-200/60'
            }`}>
              <button
                type="button"
                className={`w-full flex items-center justify-between px-3.5 py-2.5 cursor-pointer text-left transition-all ${
                  open ? 'bg-indigo-50/20 text-indigo-700' : 'bg-slate-50 hover:bg-slate-100/50'
                }`}
                onClick={() => dispatch(setActiveSection(sec.id))}
              >
                <span className="text-xs font-bold text-slate-800">{sec.label}</span>
                <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider ml-auto mr-3">{sec.shortLabel}</span>
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                  open ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200/60 text-slate-500'
                }`}>{list.length}</span>
              </button>
              <p className="text-[10px] text-slate-400 leading-relaxed px-3.5 py-1.5 bg-slate-50/40 border-b border-slate-100">{sec.description}</p>

              {open && (
                <div className="p-2 flex flex-col gap-1 bg-white">
                  {list.map((el) => {
                    const isSelected = selection.includes(el.id);
                    return (
                      <div
                        key={el.id}
                        className={`flex flex-col p-2 hover:bg-slate-50 rounded-md cursor-pointer transition-all border ${
                          isSelected 
                            ? 'bg-indigo-50/50 border-indigo-200 hover:bg-indigo-50/50' 
                            : 'border-transparent'
                        }`}
                        onClick={() => dispatch(setSelection([el.id]))}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="text-[11px] font-semibold text-slate-700 truncate flex-1 min-w-0 pr-2">
                            {el.label || el.content || el.type}
                          </span>
                          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                            <button
                              title={el.visible ? 'Hide' : 'Show'}
                              onClick={() => dispatch(toggleVisibility(el.id))}
                              className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-all cursor-pointer"
                            >
                              {el.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                            </button>
                            <button
                              title={el.locked ? 'Unlock' : 'Lock'}
                              onClick={() => dispatch(toggleLock(el.id))}
                              className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-all cursor-pointer"
                            >
                              {el.locked ? <Lock size={13} /> : <Unlock size={13} />}
                            </button>
                          </div>
                        </div>
                        
                        {isSelected && (
                          <div className="flex items-center gap-1.5 mt-1.5 pt-1.5 border-t border-indigo-100/50" onClick={(e) => e.stopPropagation()}>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Move to:</span>
                            <select
                              className="text-[10px] bg-white border border-slate-200 rounded px-1.5 py-0.5 outline-none hover:border-slate-300 cursor-pointer flex-1"
                              title="Move to bill part"
                              value={resolveSection(el)}
                              onChange={(e) =>
                                dispatch(
                                  updateElement({
                                    id: el.id,
                                    changes: { section: e.target.value as SectionId },
                                  }),
                                )
                              }
                            >
                              {DOCUMENT_SECTIONS.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {!list.length && (
                    <p className="text-[10px] text-slate-400 text-center py-2">Empty — add components above.</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
