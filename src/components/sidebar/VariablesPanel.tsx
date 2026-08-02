import { useMemo } from 'react';
import { useAppDispatch } from '../../hooks';
import { addElementOfType } from '../../store/editorSlice';
import placeholders from '../../data/placeholders.json';
import type { PlaceholderVariable } from '../../types';

export function VariablesPanel() {
  const dispatch = useAppDispatch();
  const variables = placeholders.variables as PlaceholderVariable[];

  const grouped = useMemo(() => {
    const map = new Map<string, PlaceholderVariable[]>();
    for (const v of variables) {
      const list = map.get(v.category) ?? [];
      list.push(v);
      map.set(v.category, list);
    }
    return map;
  }, [variables]);

  return (
    <div className="p-5 flex-1 overflow-auto flex flex-col">
      <h3 className="text-sm font-bold text-slate-900 mb-1 tracking-tight">Variables</h3>
      <p className="text-[11px] text-slate-500 leading-normal mb-4">Drag placeholders onto the page. Labels show in the editor; Handlebars are used in generated HTML.</p>
      {[...grouped.entries()].map(([category, vars]) => (
        <div key={category} className="mb-5 last:mb-0">
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 block">{category}</h4>
          {vars.map((v) => (
            <button
              key={v.id}
              className="w-full text-left p-2.5 bg-slate-50 border border-slate-200/70 hover:border-slate-300 hover:bg-white rounded-lg cursor-pointer transition-all flex flex-col mb-1.5 last:mb-0"
              draggable
              onDragEnd={() => {
                dispatch(
                  addElementOfType({
                    type: v.defaultType,
                    overrides: {
                      placeholder: v.handlebars,
                      label: v.label,
                      width: v.defaultWidth,
                      height: v.defaultHeight,
                    },
                  }),
                );
              }}
              onClick={() => {
                dispatch(
                  addElementOfType({
                    type: v.defaultType,
                    overrides: {
                      placeholder: v.handlebars,
                      label: v.label,
                      width: v.defaultWidth,
                      height: v.defaultHeight,
                    },
                  }),
                );
              }}
            >
              <span className="text-[11px] font-semibold text-slate-800">{v.label}</span>
              <code className="text-[9px] font-mono text-slate-400 mt-0.5 truncate w-full">{v.handlebars}</code>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
