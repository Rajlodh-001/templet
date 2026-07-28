import { HexColorPicker } from 'react-colorful';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { updateBackground } from '../../store/editorSlice';
import type { BackgroundSettings } from '../../types';

export function BackgroundPanel() {
  const dispatch = useAppDispatch();
  const background = useAppSelector((s) => s.editor.background);

  const set = (changes: Partial<BackgroundSettings>) =>
    dispatch(updateBackground(changes));

  return (
    <div className="panel">
      <h3 className="panel-title">Background</h3>

      <label className="field-label">Type</label>
      <select
        className="field-input"
        value={background.type}
        onChange={(e) => set({ type: e.target.value as BackgroundSettings['type'] })}
      >
        <option value="color">Background Colour</option>
        <option value="image">Background Image</option>
        <option value="svg">Background SVG</option>
        <option value="pdf">Background PDF Preview</option>
      </select>

      {(background.type === 'color' || background.type === 'image') && (
        <>
          <label className="field-label">Colour</label>
          <div className="color-picker-wrap">
            <HexColorPicker
              color={background.color}
              onChange={(color) => set({ color })}
            />
            <input
              className="field-input"
              value={background.color}
              onChange={(e) => set({ color: e.target.value })}
            />
          </div>
        </>
      )}

      {background.type === 'image' && (
        <>
          <label className="field-label">Image URL</label>
          <input
            className="field-input"
            placeholder="https://..."
            value={background.imageUrl ?? ''}
            onChange={(e) => set({ imageUrl: e.target.value })}
          />
        </>
      )}

      {background.type === 'svg' && (
        <>
          <label className="field-label">SVG Content</label>
          <textarea
            className="field-input field-textarea"
            rows={5}
            placeholder="<svg>...</svg>"
            value={background.svgContent ?? ''}
            onChange={(e) => set({ svgContent: e.target.value })}
          />
        </>
      )}

      {background.type === 'pdf' && (
        <>
          <label className="field-label">PDF Preview URL</label>
          <input
            className="field-input"
            placeholder="https://.../preview.png"
            value={background.pdfPreviewUrl ?? ''}
            onChange={(e) => set({ pdfPreviewUrl: e.target.value })}
          />
          <p className="panel-hint">Use a rendered page image as a design guide.</p>
        </>
      )}

      <label className="field-label">Opacity</label>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={background.opacity}
        onChange={(e) => set({ opacity: Number(e.target.value) })}
      />
    </div>
  );
}
