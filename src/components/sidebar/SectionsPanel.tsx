import { DOCUMENT_SECTIONS } from '../../architecture/sections';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { setActiveSection, setLeftPanel } from '../../store/editorSlice';
import { resolveSection } from '../../utils/pagination';

export function SectionsPanel() {
  const dispatch = useAppDispatch();
  const { elements, activeSection } = useAppSelector((s) => s.editor);

  return (
    <div className="p-5 flex-1 overflow-auto flex flex-col">
      <h3 className="text-sm font-bold text-slate-900 mb-1 tracking-tight">Bill Components</h3>
      <p className="text-[11px] text-slate-500 leading-normal mb-4">
        Pick which part you are designing. Manage items under <strong className="text-slate-700">Layers</strong> — not in
        Properties.
      </p>

      <div className="flex flex-col gap-2.5">
        {DOCUMENT_SECTIONS.map((sec) => {
          const count = elements.filter((e) => resolveSection(e) === sec.id).length;
          const active = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              className={`w-full text-left p-3.5 bg-slate-50 border rounded-lg cursor-pointer transition-all flex flex-col relative ${
                active 
                  ? 'border-indigo-600 bg-indigo-50/20 shadow-xs' 
                  : 'border-slate-200/70 hover:border-slate-300 hover:bg-white'
              }`}
              onClick={() => dispatch(setActiveSection(sec.id))}
            >
              <div className="w-full flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-800">{sec.label}</span>
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                  active ? 'text-indigo-700 bg-indigo-100' : 'text-slate-500 bg-slate-200/60'
                }`}>{count}</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-normal mb-2">{sec.description}</p>
              {sec.id === 'page' && <span className={`self-start text-[9px] font-semibold px-1.5 py-0.5 rounded-md ${active ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200/60 text-slate-600'}`}>Every page</span>}
              {sec.id === 'start' && <span className={`self-start text-[9px] font-semibold px-1.5 py-0.5 rounded-md ${active ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200/60 text-slate-600'}`}>Once at top</span>}
              {sec.id === 'table' && <span className={`self-start text-[9px] font-semibold px-1.5 py-0.5 rounded-md ${active ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200/60 text-slate-600'}`}>Flows pages</span>}
              {sec.id === 'end' && <span className={`self-start text-[9px] font-semibold px-1.5 py-0.5 rounded-md ${active ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200/60 text-slate-600'}`}>After all rows</span>}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="w-full mt-4 flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 rounded-md text-xs font-semibold cursor-pointer transition-all shadow-xs"
        onClick={() => dispatch(setLeftPanel('layers'))}
      >
        Open Layers
      </button>
    </div>
  );
}
