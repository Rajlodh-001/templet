import { useRef } from 'react';
import { useAppDispatch } from '../../hooks';
import { addElementOfType } from '../../store/editorSlice';
import { readFileAsDataUrl, readFileAsText } from '../../utils/media';

const HANDLEBARS_ASSETS = [
  { id: 'a1', name: 'Logo (Handlebars)', type: 'logo' as const, hint: '{{org.logoUrl}}' },
  { id: 'a2', name: 'QR Code (Handlebars)', type: 'qrCode' as const, hint: '{{invoice.invoiceNumber}}' },
  { id: 'a3', name: 'Signature (Handlebars)', type: 'signature' as const, hint: '{{invoice.signature.data}}' },
];

export function AssetsPanel() {
  const dispatch = useAppDispatch();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const svgInputRef = useRef<HTMLInputElement>(null);

  const addPermanentImage = async (file: File | undefined) => {
    if (!file) return;
    const isSvg = file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');
    if (isSvg) {
      const svgContent = await readFileAsText(file);
      dispatch(
        addElementOfType({
          type: 'image',
          overrides: {
            mediaMode: 'permanent',
            mediaType: 'svg',
            svgContent,
            label: file.name,
            placeholder: undefined,
          },
        }),
      );
      return;
    }
    const src = await readFileAsDataUrl(file);
    dispatch(
      addElementOfType({
        type: 'image',
        overrides: {
          mediaMode: 'permanent',
          mediaType: 'image',
          src,
          label: file.name,
          placeholder: undefined,
        },
      }),
    );
  };

  const addPermanentSvg = async (file: File | undefined) => {
    if (!file) return;
    const svgContent = await readFileAsText(file);
    dispatch(
      addElementOfType({
        type: 'image',
        overrides: {
          mediaMode: 'permanent',
          mediaType: 'svg',
          svgContent,
          label: file.name,
          placeholder: undefined,
        },
      }),
    );
  };

  return (
    <div className="p-5 flex-1 overflow-auto flex flex-col">
      <h3 className="text-sm font-bold text-slate-900 mb-1 tracking-tight">Assets</h3>
      <p className="text-[11px] text-slate-500 leading-normal mb-4">
        Add dynamic Handlebars media, or upload a permanent image/SVG that stays in the template.
      </p>

      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 block">Permanent</h4>
      <div className="flex flex-col gap-2 mb-5">
        <button className="w-full flex items-center gap-3 p-2 bg-slate-50 hover:bg-white border border-slate-200/70 hover:border-slate-350 rounded-lg cursor-pointer text-left transition-all" type="button" onClick={() => imageInputRef.current?.click()}>
          <div className="w-9 h-9 bg-slate-200/60 text-slate-650 flex items-center justify-center font-bold text-[10px] rounded-md">IMG</div>
          <div>
            <div className="text-[11px] font-semibold text-slate-800 leading-tight">Upload permanent image</div>
            <div className="text-[9px] text-slate-400 mt-0.5">PNG, JPG, WebP, GIF</div>
          </div>
        </button>
        <button className="w-full flex items-center gap-3 p-2 bg-slate-50 hover:bg-white border border-slate-200/70 hover:border-slate-350 rounded-lg cursor-pointer text-left transition-all" type="button" onClick={() => svgInputRef.current?.click()}>
          <div className="w-9 h-9 bg-slate-200/60 text-slate-650 flex items-center justify-center font-bold text-[10px] rounded-md">SVG</div>
          <div>
            <div className="text-[11px] font-semibold text-slate-800 leading-tight">Upload permanent SVG</div>
            <div className="text-[9px] text-slate-400 mt-0.5">Fixed vector in HTML output</div>
          </div>
        </button>
        <button
          className="w-full flex items-center gap-3 p-2 bg-slate-50 hover:bg-white border border-slate-200/70 hover:border-slate-350 rounded-lg cursor-pointer text-left transition-all"
          type="button"
          onClick={() =>
            dispatch(
              addElementOfType({
                type: 'image',
                overrides: {
                  mediaMode: 'permanent',
                  mediaType: 'image',
                  src: '',
                  label: 'Permanent Image',
                  placeholder: undefined,
                },
              }),
            )
          }
        >
          <div className="w-9 h-9 bg-slate-200/60 text-slate-650 flex items-center justify-center font-bold text-[10px] rounded-md">+</div>
          <div>
            <div className="text-[11px] font-semibold text-slate-800 leading-tight">Blank permanent image</div>
            <div className="text-[9px] text-slate-400 mt-0.5">Set URL in properties</div>
          </div>
        </button>
      </div>

      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        hidden
        onChange={(e) => {
          void addPermanentImage(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={svgInputRef}
        type="file"
        accept=".svg,image/svg+xml"
        hidden
        onChange={(e) => {
          void addPermanentSvg(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 block">Handlebars</h4>
      <div className="flex flex-col gap-2">
        {HANDLEBARS_ASSETS.map((a) => (
          <button
            key={a.id}
            className="w-full flex items-center gap-3 p-2 bg-slate-50 hover:bg-white border border-slate-200/70 hover:border-slate-350 rounded-lg cursor-pointer text-left transition-all"
            type="button"
            onClick={() =>
              dispatch(
                addElementOfType({
                  type: a.type,
                  overrides: {
                    mediaMode: 'handlebars',
                    placeholder: a.hint,
                  },
                }),
              )
            }
          >
            <div className="w-9 h-9 bg-slate-200/60 text-slate-650 flex items-center justify-center font-bold text-[10px] rounded-md">{a.name.charAt(0)}</div>
            <div>
              <div className="text-[11px] font-semibold text-slate-800 leading-tight">{a.name}</div>
              <div className="text-[9px] text-slate-450 mt-0.5 font-mono truncate w-44">{a.hint}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
