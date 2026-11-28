import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight, Eye, EyeOff, GripVertical } from 'lucide-react';
import { getSectionAccent, useAppDispatch, useAppSelector, useResolvedTheme } from '../../hooks';
import {
  moveElementsToSection,
  reorderSections,
  setActiveSection,
  setDemoMode,
  setLeftPanel,
  toggleSection,
  updateSection,
} from '../../store/editorSlice';
import type { DemoLength, SectionConfig, SectionId } from '../../types';
import { resolveSection } from '../../utils/pagination';
import { ContinuationOptions } from './ContinuationOptions';
import { SafeAreaPanel } from './SafeAreaPanel';

const BADGES: Record<SectionConfig['printRule'], string> = {
  everyPage: 'Every page',
  once: 'Once at top',
  flow: 'Flows pages',
  afterFlow: 'After all rows',
};

export function SectionsPanel() {
  const dispatch = useAppDispatch();
  const { elements, sections, selection, activeSection, demoMode } = useAppSelector(
    (s) => s.editor,
  );
  const resolvedTheme = useResolvedTheme();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({
    page: true,
    start: true,
    table: false,
    bottom: true,
  });
  const [dragId, setDragId] = useState<SectionId | null>(null);

  const handleDrop = (target: SectionId) => {
    if (!dragId || dragId === target || dragId === 'page' || target === 'page') {
      setDragId(null);
      return;
    }
    const body = sections
      .filter((s) => s.id !== 'page')
      .sort((a, b) => a.order - b.order)
      .map((s) => s.id);
    const from = body.indexOf(dragId);
    const to = body.indexOf(target);
    if (from >= 0 && to >= 0) {
      const next = [...body];
      next.splice(to, 0, next.splice(from, 1)[0]);
      dispatch(reorderSections(next));
    }
    setDragId(null);
  };

  return (
    <div className="panel">
      <h3 className="panel-title">Document Flow</h3>
      <p className="panel-hint">
        Four configurable sections. Pick a section to focus it, drag to reorder, or move selected
        items into it.
      </p>

      <div className="section-architecture">
        {sections.map((sec) => {
          const count = elements.filter((e) => resolveSection(e) === sec.id).length;
          const active = activeSection === sec.id;
          const expanded = !collapsed[sec.id];
          return (
            <div
              key={sec.id}
              className={`section-card ${active ? 'active' : ''} ${sec.enabled ? '' : 'disabled'} ${
                dragId === sec.id ? 'dragging' : ''
              }`}
              style={{
                ['--section-accent' as string]: getSectionAccent(
                  sec.id,
                  sec.accent,
                  resolvedTheme,
                ),
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(sec.id)}
            >
              <div className="section-card-main">
                <button
                  type="button"
                  className="section-card-select"
                  onClick={() => dispatch(setActiveSection(sec.id))}
                >
                  <span className="section-dot" />
                  <span className="section-card-label">{sec.label}</span>
                  <span className="section-card-count">{count}</span>
                </button>
                <div className="section-card-tools">
                  <button
                    type="button"
                    title={sec.enabled ? 'Disable section' : 'Enable section'}
                    onClick={() => dispatch(toggleSection(sec.id))}
                  >
                    {sec.enabled ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                  <button
                    type="button"
                    title={expanded ? 'Collapse' : 'Expand'}
                    onClick={() =>
                      setCollapsed((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))
                    }
                  >
                    {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                  {sec.id !== 'page' && (
                    <span
                      className="section-drag"
                      title="Drag to reorder"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/x-section-id', sec.id);
                        e.dataTransfer.effectAllowed = 'move';
                        setDragId(sec.id);
                      }}
                      onDragEnd={() => setDragId(null)}
                    >
                      <GripVertical size={14} />
                    </span>
                  )}
                </div>
              </div>
              <p className="section-card-desc">{sec.description}</p>
              <span className="section-badge">{BADGES[sec.printRule]}</span>

              {expanded && (
                <div className="section-card-body">
                  <label className="field-label">Section name</label>
                  <input
                    key={`${sec.id}-${sec.label}`}
                    className="field-input"
                    defaultValue={sec.label}
                    onBlur={(e) => {
                      const label = e.target.value.trim();
                      if (label && label !== sec.label) {
                        dispatch(updateSection({ id: sec.id, changes: { label } }));
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ marginTop: 8 }}
                    disabled={!selection.length}
                    onClick={() =>
                      dispatch(
                        moveElementsToSection({ ids: selection, section: sec.id }),
                      )
                    }
                  >
                    <ArrowRight size={13} />
                    Move selection here
                  </button>
                  {sec.id === 'table' && <ContinuationOptions />}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <SafeAreaPanel />

      <div className="demo-data-panel">
        <h4 className="panel-title-small">See it with content</h4>
        <p className="panel-hint" style={{ margin: 0 }}>
          Fill the template with dummy data of different lengths to see how each element grows.
        </p>
        <div className="demo-data-buttons">
          {(['short', 'medium', 'long'] as DemoLength[]).map((length) => (
            <button
              key={length}
              type="button"
              className={demoMode === length ? 'active' : ''}
              onClick={() => dispatch(setDemoMode(demoMode === length ? null : length))}
            >
              {length}
            </button>
          ))}
          <button
            type="button"
            className={demoMode === null ? 'active' : ''}
            onClick={() => dispatch(setDemoMode(null))}
          >
            Clear
          </button>
        </div>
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
