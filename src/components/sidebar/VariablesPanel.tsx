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
    <div className="panel">
      <h3 className="panel-title">Variables</h3>
      <p className="panel-hint">Drag placeholders onto the page. Labels show in the editor; Handlebars are used in generated HTML.</p>
      {[...grouped.entries()].map(([category, vars]) => (
        <div key={category} className="var-group">
          <h4 className="var-group-title">{category}</h4>
          {vars.map((v) => (
            <button
              key={v.id}
              className="var-item"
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
              <span className="var-label">{v.label}</span>
              <code className="var-key">{v.handlebars}</code>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
