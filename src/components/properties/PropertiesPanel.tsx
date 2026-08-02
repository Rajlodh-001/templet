import { useForm } from 'react-hook-form';
import { useEffect } from 'react';
import { HexColorPicker } from 'react-colorful';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { FONT_FAMILIES } from '../../utils/pageSizes';
import type { EditorElement, ElementStyles } from '../../types';
import {
  Copy,
  Trash2,
  Lock,
  Unlock,
  BringToFront,
  SendToBack,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import {
  bringForward,
  bringToFront,
  deleteSelected,
  duplicateSelected,
  lockSelected,
  sendBackward,
  sendToBack,
  unlockSelected,
  updateElement,
  updatePageSettings,
} from '../../store/editorSlice';
import {
  getTableAutoHeight,
  getVisibleColumns,
  scaleColumnsToWidth,
  sumColumnWidths,
} from '../../utils/table';
import { readFileAsDataUrl, readFileAsText } from '../../utils/media';
import {
  estimatePageCount,
  getRowsFittingOnContinuationPage,
  getRowsFittingOnFirstPage,
  measurePageBands,
  measureStartHeight,
} from '../../utils/pagination';
import sampleData from '../../data/sample-data.json';

export function PropertiesPanel() {
  const { elements, selection } = useAppSelector((s) => s.editor);
  const selected =
    selection.length === 1 ? elements.find((e) => e.id === selection[0]) : undefined;

  if (selection.length === 0) {
    return (
      <aside className="sidebar sidebar-right">
        <div className="panel">
          <h3 className="panel-title">Properties</h3>
          <p className="panel-hint">Select an element to edit its properties.</p>
          <PageProperties />
        </div>
      </aside>
    );
  }

  if (selection.length > 1) {
    return (
      <aside className="sidebar sidebar-right">
        <div className="panel">
          <h3 className="panel-title">Multi-select</h3>
          <p className="panel-hint">{selection.length} elements selected</p>
          <ActionButtons multi />
        </div>
      </aside>
    );
  }

  if (!selected) return null;

  return (
    <aside className="sidebar sidebar-right">
      <div className="panel">
        <h3 className="panel-title">{selected.label || selected.type}</h3>
        <p className="panel-hint type-badge">{selected.type}</p>
        <ActionButtons />
        <CommonFields element={selected} />
        {(selected.type === 'text' ||
          selected.type === 'richText' ||
          selected.type === 'header' ||
          selected.type === 'footer' ||
          selected.type === 'variable') && <TextFields element={selected} />}
        {(selected.type === 'rectangle' ||
          selected.type === 'circle' ||
          selected.type === 'line' ||
          selected.type === 'divider') && <ShapeFields element={selected} />}
        {selected.type === 'table' && <TableFields element={selected} />}
        {(selected.type === 'logo' ||
          selected.type === 'qrCode' ||
          selected.type === 'barcode' ||
          selected.type === 'signature' ||
          selected.type === 'image') && <MediaSourceFields element={selected} />}
      </div>
    </aside>
  );
}

function ActionButtons({ multi }: { multi?: boolean }) {
  const dispatch = useAppDispatch();
  const selection = useAppSelector((s) => s.editor.selection);
  const elements = useAppSelector((s) => s.editor.elements);
  const allLocked =
    selection.length > 0 &&
    selection.every((id) => elements.find((e) => e.id === id)?.locked);

  return (
    <div className="action-row">
      <button title="Duplicate" onClick={() => dispatch(duplicateSelected())}>
        <Copy size={14} />
      </button>
      <button title="Delete" onClick={() => dispatch(deleteSelected())}>
        <Trash2 size={14} />
      </button>
      <button
        title={allLocked ? 'Unlock' : 'Lock'}
        onClick={() => dispatch(allLocked ? unlockSelected() : lockSelected())}
      >
        {allLocked ? <Unlock size={14} /> : <Lock size={14} />}
      </button>
      {!multi && (
        <>
          <button title="Bring Forward" onClick={() => dispatch(bringForward())}>
            <ChevronUp size={14} />
          </button>
          <button title="Send Backward" onClick={() => dispatch(sendBackward())}>
            <ChevronDown size={14} />
          </button>
          <button title="Bring to Front" onClick={() => dispatch(bringToFront())}>
            <BringToFront size={14} />
          </button>
          <button title="Send to Back" onClick={() => dispatch(sendToBack())}>
            <SendToBack size={14} />
          </button>
        </>
      )}
    </div>
  );
}

function CommonFields({ element }: { element: EditorElement }) {
  const dispatch = useAppDispatch();
  const isTable = element.type === 'table';
  const { register, watch, reset } = useForm({
    values: {
      x: Math.round(element.x),
      y: Math.round(element.y),
      width: Math.round(element.width),
      height: Math.round(isTable ? getTableAutoHeight(element) : element.height),
      rotation: Math.round(element.rotation),
      opacity: element.styles.opacity ?? 1,
    },
  });

  useEffect(() => {
    const sub = watch((vals) => {
      if (isTable) {
        const width = Math.max(48, Number(vals.width));
        const visible = getVisibleColumns(element);
        const columns = scaleColumnsToWidth(
          element.columns ?? [],
          visible.map((c) => c.key),
          width,
        );
        dispatch(
          updateElement({
            id: element.id,
            changes: {
              x: Number(vals.x),
              y: Number(vals.y),
              width,
              height: getTableAutoHeight(element),
              rotation: Number(vals.rotation),
              columns,
              styles: { opacity: Number(vals.opacity) },
            },
            skipHistory: true,
          }),
        );
        return;
      }

      dispatch(
        updateElement({
          id: element.id,
          changes: {
            x: Number(vals.x),
            y: Number(vals.y),
            width: Number(vals.width),
            height: Number(vals.height),
            rotation: Number(vals.rotation),
            styles: { opacity: Number(vals.opacity) },
          },
          skipHistory: true,
        }),
      );
    });
    return () => sub.unsubscribe();
  }, [watch, dispatch, element, isTable]);

  useEffect(() => {
    reset({
      x: Math.round(element.x),
      y: Math.round(element.y),
      width: Math.round(element.width),
      height: Math.round(isTable ? getTableAutoHeight(element) : element.height),
      rotation: Math.round(element.rotation),
      opacity: element.styles.opacity ?? 1,
    });
  }, [
    element.id,
    element.x,
    element.y,
    element.width,
    element.height,
    element.rotation,
    element.styles.opacity,
    element.styles.rowHeight,
    element.sampleRows,
    isTable,
    reset,
  ]);

  return (
    <div className="props-section">
      <h4>Position & Size</h4>
      <div className="field-grid">
        <label>
          X
          <input type="number" className="field-input" {...register('x', { valueAsNumber: true })} />
        </label>
        <label>
          Y
          <input type="number" className="field-input" {...register('y', { valueAsNumber: true })} />
        </label>
        <label>
          W
          <input type="number" className="field-input" {...register('width', { valueAsNumber: true })} />
        </label>
        <label>
          H {isTable ? '(auto)' : ''}
          <input
            type="number"
            className="field-input"
            disabled={isTable}
            {...register('height', { valueAsNumber: true })}
          />
        </label>
        <label>
          Rotate
          <input
            type="number"
            className="field-input"
            disabled={isTable}
            {...register('rotation', { valueAsNumber: true })}
          />
        </label>
        <label>
          Opacity
          <input
            type="number"
            step={0.05}
            min={0}
            max={1}
            className="field-input"
            {...register('opacity', { valueAsNumber: true })}
          />
        </label>
      </div>
    </div>
  );
}

function patchStyles(dispatch: ReturnType<typeof useAppDispatch>, id: string, styles: Partial<ElementStyles>) {
  dispatch(updateElement({ id, changes: { styles }, skipHistory: true }));
}

function TextFields({ element }: { element: EditorElement }) {
  const dispatch = useAppDispatch();
  const s = element.styles;

  return (
    <div className="props-section">
      <h4>Typography</h4>
      {element.type === 'text' || element.type === 'richText' || element.type === 'header' ? (
        <>
          <label className="field-label">Content</label>
          <textarea
            className="field-input field-textarea"
            rows={3}
            value={element.content ?? ''}
            onChange={(e) =>
              dispatch(updateElement({ id: element.id, changes: { content: e.target.value }, skipHistory: true }))
            }
          />
        </>
      ) : null}
      {element.placeholder && (
        <>
          <label className="field-label">Placeholder Label</label>
          <input
            className="field-input"
            value={element.label ?? ''}
            onChange={(e) =>
              dispatch(updateElement({ id: element.id, changes: { label: e.target.value }, skipHistory: true }))
            }
          />
          <label className="field-label">Handlebars</label>
          <input className="field-input" value={element.placeholder} readOnly />
        </>
      )}
      <label className="field-label">Font Family</label>
      <select
        className="field-input"
        value={s.fontFamily ?? FONT_FAMILIES[0]}
        onChange={(e) => patchStyles(dispatch, element.id, { fontFamily: e.target.value })}
      >
        {FONT_FAMILIES.map((f) => (
          <option key={f} value={f}>
            {f.split(',')[0]}
          </option>
        ))}
      </select>
      <div className="field-grid">
        <label>
          Size
          <input
            type="number"
            className="field-input"
            value={s.fontSize ?? 14}
            onChange={(e) => patchStyles(dispatch, element.id, { fontSize: Number(e.target.value) })}
          />
        </label>
        <label>
          Spacing
          <input
            type="number"
            className="field-input"
            value={s.letterSpacing ?? 0}
            onChange={(e) => patchStyles(dispatch, element.id, { letterSpacing: Number(e.target.value) })}
          />
        </label>
        <label>
          Line H
          <input
            type="number"
            step={0.1}
            className="field-input"
            value={s.lineHeight ?? 1.4}
            onChange={(e) => patchStyles(dispatch, element.id, { lineHeight: Number(e.target.value) })}
          />
        </label>
      </div>
      <div className="style-toggles">
        <button
          className={s.fontWeight === '700' || s.fontWeight === 'bold' ? 'active' : ''}
          onClick={() =>
            patchStyles(dispatch, element.id, {
              fontWeight: s.fontWeight === '700' || s.fontWeight === 'bold' ? '400' : '700',
            })
          }
        >
          B
        </button>
        <button
          className={s.fontStyle === 'italic' ? 'active' : ''}
          onClick={() =>
            patchStyles(dispatch, element.id, {
              fontStyle: s.fontStyle === 'italic' ? 'normal' : 'italic',
            })
          }
        >
          I
        </button>
        <button
          className={s.textDecoration === 'underline' ? 'active' : ''}
          onClick={() =>
            patchStyles(dispatch, element.id, {
              textDecoration: s.textDecoration === 'underline' ? 'none' : 'underline',
            })
          }
        >
          U
        </button>
      </div>
      <label className="field-label">Alignment</label>
      <select
        className="field-input"
        value={s.align ?? 'left'}
        onChange={(e) =>
          patchStyles(dispatch, element.id, {
            align: e.target.value as ElementStyles['align'],
          })
        }
      >
        <option value="left">Left</option>
        <option value="center">Center</option>
        <option value="right">Right</option>
        <option value="justify">Justify</option>
      </select>
      <label className="field-label">Colour</label>
      <ColorField
        color={s.color ?? '#111827'}
        onChange={(color) => patchStyles(dispatch, element.id, { color })}
      />
    </div>
  );
}

function ShapeFields({ element }: { element: EditorElement }) {
  const dispatch = useAppDispatch();
  const s = element.styles;
  return (
    <div className="props-section">
      <h4>Shape</h4>
      <label className="field-label">Fill</label>
      <ColorField
        color={s.fill ?? '#e5e7eb'}
        onChange={(fill) => patchStyles(dispatch, element.id, { fill })}
      />
      <label className="field-label">Stroke</label>
      <ColorField
        color={s.stroke ?? '#9ca3af'}
        onChange={(stroke) => patchStyles(dispatch, element.id, { stroke })}
      />
      <div className="field-grid">
        <label>
          Border W
          <input
            type="number"
            className="field-input"
            value={s.strokeWidth ?? 1}
            onChange={(e) => patchStyles(dispatch, element.id, { strokeWidth: Number(e.target.value) })}
          />
        </label>
        {element.type === 'rectangle' && (
          <label>
            Radius
            <input
              type="number"
              className="field-input"
              value={s.borderRadius ?? 0}
              onChange={(e) =>
                patchStyles(dispatch, element.id, { borderRadius: Number(e.target.value) })
              }
            />
          </label>
        )}
      </div>
    </div>
  );
}

function TableFields({ element }: { element: EditorElement }) {
  const dispatch = useAppDispatch();
  const page = useAppSelector((s) => s.editor.page);
  const allElements = useAppSelector((s) => s.editor.elements);
  const s = element.styles;
  const cols = element.columns ?? [];
  const visible = getVisibleColumns(element);
  const autoHeight = getTableAutoHeight(element);
  const paginate = element.paginate !== false;
  const repeatHeader = element.repeatHeader !== false;
  const headerBand = measurePageBands(allElements, page).headerBand;
  const footerBand = measurePageBands(allElements, page).footerBand;
  const firstTopH = measureStartHeight(allElements, headerBand);
  const sampleItemCount = Array.isArray((sampleData as any).invoice?.items)
    ? ((sampleData as any).invoice.items.length)
    : (element.sampleRows ?? 3);
  const rowsFirst = getRowsFittingOnFirstPage(
    element,
    page,
    headerBand,
    footerBand,
    firstTopH,
  );
  const rowsCont = getRowsFittingOnContinuationPage(element, page, headerBand, footerBand);
  const pagesEst = estimatePageCount(
    element,
    page,
    sampleItemCount,
    headerBand,
    footerBand,
    firstTopH,
  );

  const updateColumnWidth = (key: string, width: number) => {
    const next = cols.map((c) =>
      c.key === key ? { ...c, width: Math.max(48, width) } : c,
    );
    const vis = next.filter(
      (c) => !s.visibleColumns || s.visibleColumns.includes(c.key),
    );
    const tableWidth = sumColumnWidths(vis);
    dispatch(
      updateElement({
        id: element.id,
        changes: {
          columns: next,
          width: tableWidth || element.width,
          height: autoHeight,
        },
        skipHistory: true,
      }),
    );
  };

  const updateColumnLabel = (key: string, label: string) => {
    const next = cols.map((c) =>
      c.key === key ? { ...c, label } : c
    );
    dispatch(
      updateElement({
        id: element.id,
        changes: { columns: next },
        skipHistory: true,
      }),
    );
  };

  const setTableWidth = (width: number) => {
    const w = Math.max(visible.length * 48, width);
    const keys = visible.map((c) => c.key);
    const columns = scaleColumnsToWidth(cols, keys, w);
    dispatch(
      updateElement({
        id: element.id,
        changes: { columns, width: w, height: autoHeight },
        skipHistory: true,
      }),
    );
  };

  return (
    <div className="props-section">
      <h4>Table</h4>
      <p className="panel-hint">
        One component. Extra rows flow to the next page when pagination is on. Totals below the
        table stay after all rows.
      </p>

      <h4 style={{ marginTop: 12 }}>Pagination</h4>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={paginate}
          onChange={(e) =>
            dispatch(
              updateElement({
                id: element.id,
                changes: { paginate: e.target.checked },
              }),
            )
          }
        />
        Auto page break when rows overflow
      </label>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={repeatHeader}
          disabled={!paginate}
          onChange={(e) =>
            dispatch(
              updateElement({
                id: element.id,
                changes: { repeatHeader: e.target.checked },
              }),
            )
          }
        />
        Repeat header on each page
      </label>

      <h4 style={{ marginTop: 12 }}>Column Stacking (Clubbing)</h4>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={!!s.clubTax}
          onChange={(e) =>
            patchStyles(dispatch, element.id, { clubTax: e.target.checked })
          }
        />
        Club Tax & Tax % (Stack Rate/Percentage)
      </label>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={!!s.clubQty}
          onChange={(e) =>
            patchStyles(dispatch, element.id, { clubQty: e.target.checked })
          }
        />
        Club Qty & Unit (Inline Unit)
      </label>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={!!s.clubHsn}
          onChange={(e) =>
            patchStyles(dispatch, element.id, { clubHsn: e.target.checked })
          }
        />
        Club Item & HSN/SAC (Inline HSN/SAC)
      </label>

      {paginate && (
        <div className="panel-hint" style={{ marginTop: 8 }}>
          ~{rowsFirst} rows fit on page 1 · ~{rowsCont} on later pages
          <br />
          Sample data ({sampleItemCount} rows) ≈ {pagesEst} page{pagesEst === 1 ? '' : 's'}
        </div>
      )}

      <label className="field-label">Bottom reserve (px)</label>
      <input
        type="number"
        className="field-input"
        disabled={!paginate}
        value={element.paginationBottomReserve ?? 40}
        onChange={(e) =>
          dispatch(
            updateElement({
              id: element.id,
              changes: { paginationBottomReserve: Number(e.target.value) },
              skipHistory: true,
            }),
          )
        }
      />

      <label className="field-label">Table Width</label>
      <input
        type="number"
        min={48}
        className="field-input"
        value={Math.round(element.width)}
        onChange={(e) => setTableWidth(Number(e.target.value))}
      />

      <label className="field-label">Height (auto)</label>
      <input className="field-input" value={autoHeight} readOnly disabled />

      <label className="field-label">Column Headers & Widths</label>
      {cols.map((c) => {
        const isVisible = !s.visibleColumns || s.visibleColumns.includes(c.key);
        if (!isVisible) return null;
        return (
          <div key={c.key} className="col-prop-row" style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <label style={{ flex: 2, display: 'block', fontSize: 11 }}>
              Header Name ({c.key})
              <input
                type="text"
                className="field-input"
                value={c.label}
                onChange={(e) => updateColumnLabel(c.key, e.target.value)}
              />
            </label>
            <label style={{ flex: 1, display: 'block', fontSize: 11 }}>
              Width (px)
              <input
                type="number"
                min={30}
                className="field-input"
                value={c.width}
                onChange={(e) => updateColumnWidth(c.key, Number(e.target.value))}
              />
            </label>
          </div>
        );
      })}

      <label className="field-label">Header Colour</label>
      <ColorField
        color={s.headerBackgroundColor ?? '#111827'}
        onChange={(headerBackgroundColor) =>
          patchStyles(dispatch, element.id, { headerBackgroundColor })
        }
      />
      <label className="field-label">Header Text Colour</label>
      <ColorField
        color={s.headerTextColor ?? '#ffffff'}
        onChange={(headerTextColor) => patchStyles(dispatch, element.id, { headerTextColor })}
      />
      <label className="field-label">Border Colour</label>
      <ColorField
        color={s.borderColor ?? '#e5e7eb'}
        onChange={(borderColor) => patchStyles(dispatch, element.id, { borderColor })}
      />
      <label className="field-label">Alternate Row Colour</label>
      <ColorField
        color={s.alternateRowColor ?? '#f9fafb'}
        onChange={(alternateRowColor) => patchStyles(dispatch, element.id, { alternateRowColor })}
      />
      <label className="field-label">Row Height</label>
      <input
        type="number"
        className="field-input"
        value={s.rowHeight ?? 36}
        onChange={(e) => {
          const rowHeight = Number(e.target.value);
          dispatch(
            updateElement({
              id: element.id,
              changes: {
                styles: { rowHeight },
                height: rowHeight * (1 + (element.sampleRows ?? 3)),
              },
              skipHistory: true,
            }),
          );
        }}
      />
      <label className="field-label">Sample Rows (editor preview)</label>
      <input
        type="number"
        min={1}
        max={20}
        className="field-input"
        value={element.sampleRows ?? 3}
        onChange={(e) => {
          const sampleRows = Number(e.target.value);
          const rowHeight = s.rowHeight ?? 36;
          dispatch(
            updateElement({
              id: element.id,
              changes: {
                sampleRows,
                height: rowHeight * (1 + sampleRows),
              },
              skipHistory: true,
            }),
          );
        }}
      />
      <label className="field-label">Visible Columns</label>
      {cols.map((c) => {
        const isVisible = !s.visibleColumns || s.visibleColumns.includes(c.key);
        return (
          <label key={c.key} className="checkbox-row">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={() => {
                const currentCols = s.visibleColumns ?? cols.map((x) => x.key);
                const nextKeys = isVisible
                  ? currentCols.filter((k) => k !== c.key)
                  : [...currentCols, c.key];
                const visibleCols = cols.filter((col) => nextKeys.includes(col.key));
                const tableWidth = sumColumnWidths(visibleCols);
                const rowHeight = s.rowHeight ?? 36;
                dispatch(
                  updateElement({
                    id: element.id,
                    changes: {
                      styles: { visibleColumns: nextKeys },
                      width: tableWidth || element.width,
                      height: rowHeight * (1 + (element.sampleRows ?? 3)),
                    },
                    skipHistory: true,
                  }),
                );
              }}
            />
            {c.label}
          </label>
        );
      })}
    </div>
  );
}

function MediaSourceFields({ element }: { element: EditorElement }) {
  const dispatch = useAppDispatch();
  const mode = element.mediaMode ?? 'handlebars';
  const mediaType = element.mediaType ?? 'image';

  const setMode = (mediaMode: 'handlebars' | 'permanent') => {
    dispatch(
      updateElement({
        id: element.id,
        changes: {
          mediaMode,
          ...(mediaMode === 'handlebars'
            ? {}
            : {
                mediaType: element.mediaType ?? 'image',
                placeholder: undefined,
              }),
          ...(mediaMode === 'handlebars' && !element.placeholder
            ? {
                placeholder:
                  element.type === 'logo'
                    ? '{{org.logoUrl}}'
                    : element.type === 'qrCode'
                      ? '{{invoice.invoiceNumber}}'
                      : element.type === 'signature'
                        ? '{{invoice.signature.data}}'
                        : element.placeholder,
              }
            : {}),
        },
      }),
    );
  };

  const onUploadImage = async (file: File | undefined) => {
    if (!file) return;
    const src = await readFileAsDataUrl(file);
    dispatch(
      updateElement({
        id: element.id,
        changes: {
          mediaMode: 'permanent',
          mediaType: 'image',
          src,
          svgContent: undefined,
          placeholder: undefined,
          label: file.name,
        },
      }),
    );
  };

  const onUploadSvg = async (file: File | undefined) => {
    if (!file) return;
    const svgContent = await readFileAsText(file);
    dispatch(
      updateElement({
        id: element.id,
        changes: {
          mediaMode: 'permanent',
          mediaType: 'svg',
          svgContent,
          src: undefined,
          placeholder: undefined,
          label: file.name,
        },
      }),
    );
  };

  return (
    <div className="props-section">
      <h4>Media Source</h4>
      <p className="panel-hint">
        Use Handlebars for dynamic values, or a permanent image/SVG baked into the template.
      </p>

      <label className="field-label">Source type</label>
      <select
        className="field-input"
        value={mode}
        onChange={(e) => setMode(e.target.value as 'handlebars' | 'permanent')}
      >
        <option value="handlebars">Handlebars placeholder (dynamic)</option>
        <option value="permanent">Permanent image / SVG (fixed)</option>
      </select>

      <label className="field-label">Display Label</label>
      <input
        className="field-input"
        value={element.label ?? ''}
        onChange={(e) =>
          dispatch(
            updateElement({
              id: element.id,
              changes: { label: e.target.value },
              skipHistory: true,
            }),
          )
        }
      />

      {mode === 'handlebars' && (
        <>
          <label className="field-label">Handlebars</label>
          <input
            className="field-input"
            value={element.placeholder ?? ''}
            placeholder="{{org.logoUrl}}"
            onChange={(e) =>
              dispatch(
                updateElement({
                  id: element.id,
                  changes: { placeholder: e.target.value, mediaMode: 'handlebars' },
                  skipHistory: true,
                }),
              )
            }
          />
        </>
      )}

      {mode === 'permanent' && (
        <>
          <label className="field-label">Permanent type</label>
          <select
            className="field-input"
            value={mediaType}
            onChange={(e) =>
              dispatch(
                updateElement({
                  id: element.id,
                  changes: { mediaType: e.target.value as 'image' | 'svg' },
                  skipHistory: true,
                }),
              )
            }
          >
            <option value="image">Image (PNG / JPG / WebP / Data URL)</option>
            <option value="svg">SVG markup</option>
          </select>

          {mediaType === 'image' && (
            <>
              <label className="field-label">Image URL or data URL</label>
              <input
                className="field-input"
                value={element.src ?? ''}
                placeholder="https://... or data:image/..."
                onChange={(e) =>
                  dispatch(
                    updateElement({
                      id: element.id,
                      changes: { src: e.target.value, svgContent: undefined },
                      skipHistory: true,
                    }),
                  )
                }
              />
              <label className="field-label">Upload image</label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                className="field-input"
                onChange={(e) => onUploadImage(e.target.files?.[0])}
              />
            </>
          )}

          {mediaType === 'svg' && (
            <>
              <label className="field-label">SVG content</label>
              <textarea
                className="field-input field-textarea"
                rows={6}
                placeholder="<svg>...</svg>"
                value={element.svgContent ?? ''}
                onChange={(e) =>
                  dispatch(
                    updateElement({
                      id: element.id,
                      changes: { svgContent: e.target.value, src: undefined },
                      skipHistory: true,
                    }),
                  )
                }
              />
              <label className="field-label">Upload .svg file</label>
              <input
                type="file"
                accept=".svg,image/svg+xml"
                className="field-input"
                onChange={(e) => onUploadSvg(e.target.files?.[0])}
              />
            </>
          )}
        </>
      )}

      {(element.type === 'logo' || element.type === 'image') && (
        <>
          <label className="field-label">Object fit</label>
          <select
            className="field-input"
            value={element.styles.objectFit ?? 'contain'}
            onChange={(e) =>
              patchStyles(dispatch, element.id, {
                objectFit: e.target.value as 'contain' | 'cover' | 'fill',
              })
            }
          >
            <option value="contain">Contain</option>
            <option value="cover">Cover</option>
            <option value="fill">Fill</option>
          </select>
        </>
      )}
    </div>
  );
}

function ColorField({ color, onChange }: { color: string; onChange: (c: string) => void }) {
  return (
    <div className="color-field">
      <HexColorPicker color={color.startsWith('#') ? color : '#111827'} onChange={onChange} />
      <input className="field-input" value={color} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function PageProperties() {
  const dispatch = useAppDispatch();
  const page = useAppSelector((s) => s.editor.page);
  return (
    <div className="props-section">
      <h4>Page</h4>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={page.showGrid}
          onChange={(e) => dispatch(updatePageSettings({ showGrid: e.target.checked }))}
        />
        Show Grid
      </label>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={page.showRulers}
          onChange={(e) => dispatch(updatePageSettings({ showRulers: e.target.checked }))}
        />
        Show Rulers
      </label>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={page.snapToGrid}
          onChange={(e) => dispatch(updatePageSettings({ snapToGrid: e.target.checked }))}
        />
        Snap to Grid
      </label>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={page.snapToObjects}
          onChange={(e) => dispatch(updatePageSettings({ snapToObjects: e.target.checked }))}
        />
        Snap to Objects
      </label>
    </div>
  );
}
