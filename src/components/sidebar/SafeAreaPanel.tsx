import { useAppDispatch, useAppSelector } from '../../hooks';
import { setSafeArea } from '../../store/editorSlice';
import type { SafeAreaSettings } from '../../types';

const FIELDS: { key: keyof SafeAreaSettings; label: string }[] = [
  { key: 'top', label: 'Top' },
  { key: 'right', label: 'Right' },
  { key: 'bottom', label: 'Bottom' },
  { key: 'left', label: 'Left' },
];

/** Body-only inset: Start / Table / Bottom never run into page chrome. */
export function SafeAreaPanel() {
  const dispatch = useAppDispatch();
  const safeArea = useAppSelector((s) => s.editor.page.safeArea);

  return (
    <div className="safe-area-panel">
      <h4 className="panel-title-small">Safe area</h4>
      <p className="panel-hint" style={{ margin: 0 }}>
        Keeps Start, Table and Bottom inside the page — above the footer and below the header.
      </p>
      <div className="safe-area-grid">
        {FIELDS.map(({ key, label }) => (
          <label key={key} className="safe-area-field">
            <span>{label}</span>
            <input
              className="field-input"
              type="number"
              min={0}
              max={400}
              value={safeArea[key]}
              onChange={(e) =>
                dispatch(setSafeArea({ [key]: Math.max(0, Number(e.target.value) || 0) }))
              }
            />
            <small>px</small>
          </label>
        ))}
      </div>
    </div>
  );
}
