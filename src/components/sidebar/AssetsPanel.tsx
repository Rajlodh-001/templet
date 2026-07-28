import { useRef } from 'react';
import { useAppDispatch } from '../../hooks';
import { addElementOfType } from '../../store/editorSlice';
import { readFileAsDataUrl, readFileAsText } from '../../utils/media';

const HANDLEBARS_ASSETS = [
  { id: 'a1', name: 'Logo (Handlebars)', type: 'logo' as const, hint: '{{pdf.logo}}' },
  { id: 'a2', name: 'QR Code (Handlebars)', type: 'qrCode' as const, hint: '{{pdf.qrCode}}' },
  { id: 'a3', name: 'Signature (Handlebars)', type: 'signature' as const, hint: '{{pdf.signature.data}}' },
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
    <div className="panel">
      <h3 className="panel-title">Assets</h3>
      <p className="panel-hint">
        Add dynamic Handlebars media, or upload a permanent image/SVG that stays in the template.
      </p>

      <h4 className="var-group-title">Permanent</h4>
      <div className="assets-list" style={{ marginBottom: 16 }}>
        <button className="asset-item" type="button" onClick={() => imageInputRef.current?.click()}>
          <div className="asset-thumb">IMG</div>
          <div>
            <div className="asset-name">Upload permanent image</div>
            <div className="asset-hint">PNG, JPG, WebP, GIF</div>
          </div>
        </button>
        <button className="asset-item" type="button" onClick={() => svgInputRef.current?.click()}>
          <div className="asset-thumb">SVG</div>
          <div>
            <div className="asset-name">Upload permanent SVG</div>
            <div className="asset-hint">Fixed vector in HTML output</div>
          </div>
        </button>
        <button
          className="asset-item"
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
          <div className="asset-thumb">+</div>
          <div>
            <div className="asset-name">Blank permanent image</div>
            <div className="asset-hint">Set URL in properties</div>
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

      <h4 className="var-group-title">Handlebars</h4>
      <div className="assets-list">
        {HANDLEBARS_ASSETS.map((a) => (
          <button
            key={a.id}
            className="asset-item"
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
            <div className="asset-thumb">{a.name.charAt(0)}</div>
            <div>
              <div className="asset-name">{a.name}</div>
              <div className="asset-hint">{a.hint}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
