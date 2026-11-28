import { Eye, EyeOff, Lock, Unlock } from 'lucide-react';
import { getSectionAccent, useAppDispatch, useAppSelector, useResolvedTheme } from '../../hooks';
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
  const { elements, sections, selection, activeSection } = useAppSelector((s) => s.editor);
  const resolvedTheme = useResolvedTheme();

  return (
    <div className="panel">
      <h3 className="panel-title">Layers</h3>
      <p className="panel-hint">
        Grouped by document flow section. Move items between sections here, or from the Flow panel.
      </p>

      <div className="layers-by-section">
        {sections.map((sec) => {
          const list = elements
            .filter((e) => resolveSection(e) === sec.id)
            .sort((a, b) => b.zIndex - a.zIndex);
          const open = activeSection === sec.id;

          return (
            <div
              key={sec.id}
              className={`layer-group ${open ? 'open' : ''} ${sec.enabled ? '' : 'disabled'}`}
              style={{
                ['--section-accent' as string]: getSectionAccent(
                  sec.id,
                  sec.accent,
                  resolvedTheme,
                ),
              }}
            >
              <button
                type="button"
                className="layer-group-header"
                onClick={() => dispatch(setActiveSection(sec.id))}
              >
                <span className="layer-group-label">{sec.label}</span>
                <span className="layer-group-meta">{sec.shortLabel}</span>
                <span className="section-card-count">{list.length}</span>
              </button>
              <p className="layer-group-desc">{sec.description}</p>

              {open && (
                <div className="layers-list">
                  {list.map((el) => (
                    <div
                      key={el.id}
                      className={`layer-item ${selection.includes(el.id) ? 'selected' : ''}`}
                      onClick={() => dispatch(setSelection([el.id]))}
                    >
                      <span className="layer-name">{el.label || el.content || el.type}</span>
                      <div className="layer-actions" onClick={(e) => e.stopPropagation()}>
                        <select
                          className="layer-section-select"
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
                          {sections.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                        <button
                          title={el.visible ? 'Hide' : 'Show'}
                          onClick={() => dispatch(toggleVisibility(el.id))}
                        >
                          {el.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                        </button>
                        <button
                          title={el.locked ? 'Unlock' : 'Lock'}
                          onClick={() => dispatch(toggleLock(el.id))}
                        >
                          {el.locked ? <Lock size={14} /> : <Unlock size={14} />}
                        </button>
                      </div>
                    </div>
                  ))}
                  {!list.length && (
                    <p className="panel-hint">Empty — add from Components into {sec.label}.</p>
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
