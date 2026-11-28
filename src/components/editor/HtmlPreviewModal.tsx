import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { setDemoMode, setPreviewMode } from '../../store/editorSlice';
import { generatePreviewPages } from '../../renderer/preview';
import type { PreviewSource } from '../../renderer/preview';

interface Props {
  onClose: () => void;
}

const MODES: { value: PreviewSource; label: string }[] = [
  { value: null, label: 'Sample' },
  { value: 'short', label: 'Short' },
  { value: 'medium', label: 'Medium' },
  { value: 'long', label: 'Long' },
];

export function HtmlPreviewModal({ onClose }: Props) {
  const dispatch = useAppDispatch();
  const { elements, page, background, sections, demoMode, previewMode } = useAppSelector(
    (s) => s.editor,
  );
  const [active, setActive] = useState(1);

  const pages = useMemo(
    () => generatePreviewPages(elements, page, background, sections, demoMode),
    [elements, page, background, sections, demoMode],
  );

  useEffect(() => {
    setActive(1);
  }, [demoMode]);

  const current = pages[Math.min(active, pages.length) - 1];
  const sourceLabel = demoMode ? `dummy ${demoMode}` : 'sample';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal preview-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>HTML Page Preview</h2>
          <button className="icon-btn" onClick={onClose} title="Close preview">
            <X size={18} />
          </button>
        </div>

        <div className="preview-toolbar">
          <span className="preview-toolbar-label">Data</span>
          <div className="preview-mode-switch">
            {MODES.map((mode) => (
              <button
                key={mode.label}
                type="button"
                className={demoMode === mode.value ? 'active' : ''}
                onClick={() => dispatch(setDemoMode(mode.value))}
              >
                {mode.label}
              </button>
            ))}
          </div>
          <span className="preview-summary">
            {pages.length} page{pages.length === 1 ? '' : 's'} · {sourceLabel}
          </span>
          <button
            type="button"
            className={`preview-sync-btn${previewMode ? ' active' : ''}`}
            title="Show the same resolved data on the template canvas"
            onClick={() => dispatch(setPreviewMode(true))}
          >
            <RefreshCw size={13} />
            {previewMode ? 'Canvas synced' : 'Sync canvas'}
          </button>
        </div>

        <div className="preview-body">
          <aside className="preview-thumbs">
            {pages.map((p) => (
              <button
                key={p.number}
                type="button"
                className={`preview-thumb${current?.number === p.number ? ' active' : ''}`}
                onClick={() => setActive(p.number)}
              >
                <span className="preview-thumb-sheet">
                  <span className="thumb-bar thumb-bar-head" />
                  <span className="thumb-bar" />
                  <span className="thumb-bar" />
                  <span className="thumb-bar thumb-bar-short" />
                  <span className="thumb-bar thumb-bar-foot" />
                </span>
                <span className="preview-thumb-meta">
                  <strong>Page {p.number}</strong>
                  <small>{p.note}</small>
                  {p.rows > 0 && <small>~{p.rows} rows</small>}
                </span>
              </button>
            ))}
          </aside>

          <div className="preview-canvas">
            {current && (
              <div className="preview-page-wrap">
                <span className="preview-page-label">
                  Page {current.number} of {pages.length} · {current.note}
                </span>
                <div
                  className="preview-sheet"
                  style={{ width: page.width, height: page.height }}
                  dangerouslySetInnerHTML={{ __html: current.html }}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
