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
    <div className="p-5 flex-1 overflow-auto flex flex-col">
      <h3 className="text-sm font-bold text-slate-900 mb-4 tracking-tight">Background</h3>

      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Type</label>
      <select
        className="w-full px-2.5 py-1.5 text-xs text-slate-850 bg-slate-50 border border-slate-200 rounded-md outline-none hover:bg-slate-100/50 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:shadow-xs transition-all mb-4 cursor-pointer"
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
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Colour</label>
          <div className="flex flex-col gap-2.5 mb-4">
            <div className="w-full flex justify-center py-2 bg-slate-50 border border-slate-200/50 rounded-lg shadow-inner">
              <HexColorPicker
                color={background.color}
                onChange={(color) => set({ color })}
              />
            </div>
            <input
              className="w-full px-2.5 py-1.5 text-xs text-slate-850 bg-slate-50 border border-slate-200 rounded-md outline-none hover:bg-slate-100/50 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:shadow-xs transition-all"
              value={background.color}
              onChange={(e) => set({ color: e.target.value })}
            />
          </div>
        </>
      )}

      {background.type === 'image' && (
        <>
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Image URL</label>
          <input
            className="w-full px-2.5 py-1.5 text-xs text-slate-850 bg-slate-50 border border-slate-200 rounded-md outline-none hover:bg-slate-100/50 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:shadow-xs transition-all mb-4"
            placeholder="https://..."
            value={background.imageUrl ?? ''}
            onChange={(e) => set({ imageUrl: e.target.value })}
          />
        </>
      )}

      {background.type === 'svg' && (
        <>
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">SVG Content</label>
          <textarea
            className="w-full px-2.5 py-1.5 text-xs font-mono text-slate-850 bg-slate-50 border border-slate-200 rounded-md outline-none hover:bg-slate-100/50 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:shadow-xs transition-all mb-4"
            rows={5}
            placeholder="<svg>...</svg>"
            value={background.svgContent ?? ''}
            onChange={(e) => set({ svgContent: e.target.value })}
          />
        </>
      )}

      {background.type === 'pdf' && (
        <>
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">PDF Preview URL</label>
          <input
            className="w-full px-2.5 py-1.5 text-xs text-slate-850 bg-slate-50 border border-slate-200 rounded-md outline-none hover:bg-slate-100/50 hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:shadow-xs transition-all mb-1"
            placeholder="https://.../preview.png"
            value={background.pdfPreviewUrl ?? ''}
            onChange={(e) => set({ pdfPreviewUrl: e.target.value })}
          />
          <p className="text-[10px] text-slate-500 leading-normal mb-4">Use a rendered page image as a design guide.</p>
        </>
      )}

      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Opacity</label>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={background.opacity}
        onChange={(e) => set({ opacity: Number(e.target.value) })}
        className="w-full h-1 bg-slate-100 hover:bg-slate-200 rounded-lg appearance-none cursor-pointer focus:outline-none accent-indigo-650 mb-4"
      />
    </div>
  );
}
