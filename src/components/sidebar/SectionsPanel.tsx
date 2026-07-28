import { DOCUMENT_SECTIONS } from '../../architecture/sections';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { setActiveSection, setLeftPanel } from '../../store/editorSlice';
import { resolveSection } from '../../utils/pagination';

export function SectionsPanel() {
  const dispatch = useAppDispatch();
  const { elements, activeSection } = useAppSelector((s) => s.editor);

  return (
    <div className="panel">
      <h3 className="panel-title">Bill Components</h3>
      <p className="panel-hint">
        Pick which part you are designing. Manage items under <strong>Layers</strong> — not in
        Properties.
      </p>

      <div className="section-architecture">
        {DOCUMENT_SECTIONS.map((sec) => {
          const count = elements.filter((e) => resolveSection(e) === sec.id).length;
          const active = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              className={`section-card ${active ? 'active' : ''}`}
              onClick={() => dispatch(setActiveSection(sec.id))}
            >
              <div className="section-card-top">
                <span className="section-card-label">{sec.label}</span>
                <span className="section-card-count">{count}</span>
              </div>
              <p className="section-card-desc">{sec.description}</p>
              {sec.id === 'page' && <span className="section-badge">Every page</span>}
              {sec.id === 'start' && <span className="section-badge">Once at top</span>}
              {sec.id === 'table' && <span className="section-badge">Flows pages</span>}
              {sec.id === 'end' && <span className="section-badge">After all rows</span>}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="btn btn-secondary"
        style={{ width: '100%', marginTop: 12 }}
        onClick={() => dispatch(setLeftPanel('layers'))}
      >
        Open Layers
      </button>
    </div>
  );
}
