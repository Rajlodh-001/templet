import { useForm } from 'react-hook-form';
import { useEffect, useRef } from 'react';
import { HexColorPicker } from 'react-colorful';
import { useAppDispatch, useAppSelector } from '../../hooks';
import { FONT_FAMILIES } from '../../utils/pageSizes';
import type { EditorElement, ElementStyles, SectionId, TableColumn } from '../../types';
import {
  Copy,
  Trash2,
  Lock,
  Unlock,
  BringToFront,
  SendToBack,
  ChevronUp,
  ChevronDown,
  Plus,
} from 'lucide-react';
import {
  bringForward,
  bringToFront,
  deleteSelected,
  duplicateSelected,
  lockSelected,
  sendBackward,
  sendToBack,
  setContinuationOption,
  unlockSelected,
  updateElement,
  updatePageSettings,
} from '../../store/editorSlice';
import { getElementAutoHeight } from '../../utils/autoHeight';
import {
  createColumnFromPreset,
  getTableAutoHeight,
  getVisibleColumns,
  moveColumn,
  scaleColumnsToWidth,
  sumColumnWidths,
  TABLE_COLUMN_PRESETS,
} from '../../utils/table';
import { getTableRows } from '../../utils/tableData';
import { readFileAsDataUrl, readFileAsText } from '../../utils/media';
import {
  estimatePageCount,
  getContinuationOptions,
  getRowsFittingOnContinuationPage,
  getRowsFittingOnFirstPage,
  measureBottomHeight,
  measurePageBands,
  measureStartHeight,
  resolveSection,
} from '../../utils/pagination';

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
  const sections = useAppSelector((s) => s.editor.sections);
  const isTable = element.type === 'table';
  const autoHeight = element.autoHeight !== false;
  const { register, watch, reset } = useForm({
    values: {
      x: Math.round(element.x),
      y: Math.round(element.y),
      width: Math.round(element.width),
      height: Math.round(
        isTable
          ? getTableAutoHeight(element)
          : element.autoHeight === false
            ? element.height
            : getElementAutoHeight(element),
      ),
      autoHeight: element.autoHeight !== false,
      rotation: Math.round(element.rotation),
      opacity: element.styles.opacity ?? 1,
    },
  });

  // `reset` is a new function on every render — keep it in a ref so the sync
  // effect only runs when the element's form values actually change.
  const resetRef = useRef(reset);
  resetRef.current = reset;
  const elementRef = useRef(element);
  elementRef.current = element;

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
              autoHeight: true,
              rotation: Number(vals.rotation),
              columns,
              styles: { opacity: Number(vals.opacity) },
            },
            skipHistory: true,
          }),
        );
        return;
      }

      const autoHeight = vals.autoHeight !== false;
      const height = autoHeight
        ? Math.round(getElementAutoHeight({ ...element, autoHeight: true }))
        : Number(vals.height);
      dispatch(
        updateElement({
          id: element.id,
          changes: {
            x: Number(vals.x),
            y: Number(vals.y),
            width: Number(vals.width),
            height,
            autoHeight,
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
    // Calling reset emits a `values` event that the watcher above hears, so
    // keep this effect keyed only on the values we actually display.
    const el = elementRef.current;
    resetRef.current({
      x: Math.round(el.x),
      y: Math.round(el.y),
      width: Math.round(el.width),
      height: Math.round(
        isTable
          ? getTableAutoHeight(el)
          : el.autoHeight === false
            ? el.height
            : getElementAutoHeight(el),
      ),
      autoHeight: el.autoHeight !== false,
      rotation: Math.round(el.rotation),
      opacity: el.styles.opacity ?? 1,
    });
  }, [
    element.id,
    element.type,
    element.x,
    element.y,
    element.width,
    element.height,
    element.rotation,
    element.autoHeight,
    element.content,
    element.placeholder,
    element.label,
    element.sampleRows,
    element.styles.opacity,
    element.styles.fontSize,
    element.styles.fontFamily,
    element.styles.lineHeight,
    element.styles.rowHeight,
    isTable,
  ]);

  return (
    <>
    <div className="props-section">
      <h4>Section</h4>
      <select
        className="field-input"
        value={resolveSection(element)}
        onChange={(e) =>
          dispatch(
            updateElement({
              id: element.id,
              changes: { section: e.target.value as SectionId },
            }),
          )
        }
      >
        {sections.map((sec) => (
          <option key={sec.id} value={sec.id}>
            {sec.label}
          </option>
        ))}
      </select>
      <p className="panel-hint" style={{ margin: '6px 0 0' }}>
        Determines where this element prints in the document flow.
      </p>
    </div>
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
          H {autoHeight ? '(auto)' : ''}
          <input
            type="number"
            className="field-input"
            disabled={autoHeight}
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
      <label className="auto-height-toggle" title="Height follows content; width stays fixed.">
        <input
          type="checkbox"
          disabled={isTable}
          {...register('autoHeight')}
        />
        {isTable ? 'Auto height (rows)' : 'Auto height — fixed width'}
      </label>
    </div>
    </>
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
  const sections = useAppSelector((s) => s.editor.sections);
  const demoMode = useAppSelector((s) => s.editor.demoMode);
  const s = element.styles;
  const cols = element.columns ?? [];
  const visible = getVisibleColumns(element);
  const sampleItemCount = getTableRows(demoMode).length || element.sampleRows || 3;
  const autoHeight = getTableAutoHeight(element, sampleItemCount);
  const options = getContinuationOptions(sections, element);
  const paginate = options.enabled;
  const repeatHeader = options.repeatHeader;
  const reserves = { top: options.topReserve, bottom: options.bottomReserve };
  const bands = measurePageBands(allElements, page, sections);
  const firstTopH = measureStartHeight(allElements, bands.headerBand, sections);
  const rowsFirst = getRowsFittingOnFirstPage(
    element,
    page,
    bands.headerBand,
    bands.footerBand,
    firstTopH,
    reserves,
  );
  const rowsCont = getRowsFittingOnContinuationPage(
    element,
    page,
    bands.headerBand,
    bands.footerBand,
    reserves,
  );
  const pagesEst = estimatePageCount(
    element,
    page,
    sampleItemCount,
    bands.headerBand,
    bands.footerBand,
    firstTopH,
    reserves,
    measureBottomHeight(allElements, sections),
  );

  const isColumnVisible = (col: TableColumn) =>
    !s.visibleColumns || s.visibleColumns.includes(col.key);
  const visibleKeys = () => cols.filter(isColumnVisible).map((c) => c.key);
  const heightFor = (nextStyles: EditorElement['styles'], _nextCols: TableColumn[]) =>
    getTableAutoHeight(
      { styles: nextStyles, sampleRows: element.sampleRows },
      sampleItemCount,
    );

  const applyColumns = (nextCols: TableColumn[], nextVisibleKeys?: string[]) => {
    const styles = nextVisibleKeys ? { ...s, visibleColumns: nextVisibleKeys } : s;
    const vis = nextCols.filter(
      (c) => !styles.visibleColumns || styles.visibleColumns.includes(c.key),
    );
    dispatch(
      updateElement({
        id: element.id,
        changes: {
          columns: nextCols,
          styles,
          width: sumColumnWidths(vis) || element.width,
          height: heightFor(styles, nextCols),
        },
        skipHistory: true,
      }),
    );
  };

  const updateColumn = (key: string, patch: Partial<TableColumn>) =>
    applyColumns(cols.map((c) => (c.key === key ? { ...c, ...patch } : c)));
  const updateColumnWidth = (key: string, width: number) =>
    updateColumn(key, { width: Math.max(48, width) });

  const toggleColumn = (key: string) => {
    const keys = visibleKeys();
    const next = keys.includes(key)
      ? keys.filter((k) => k !== key)
      : cols.filter((c) => keys.includes(c.key) || c.key === key).map((c) => c.key);
    if (!next.length) return;
    applyColumns(cols, next);
  };

  const addColumn = (key: string) => {
    const column = createColumnFromPreset(key, cols);
    applyColumns([...cols, column], [...visibleKeys(), column.key]);
  };

  const removeColumn = (key: string) => {
    if (cols.length <= 1) return;
    applyColumns(
      cols.filter((c) => c.key !== key),
      visibleKeys().filter((k) => k !== key),
    );
  };

  const shiftColumn = (key: string, direction: -1 | 1) => {
    const from = cols.findIndex((c) => c.key === key);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= cols.length) return;
    applyColumns(moveColumn(cols, from, to));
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

      <h4 style={{ marginTop: 12 }}>Continuation (table section)</h4>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={paginate}
          onChange={(e) => dispatch(setContinuationOption({ enabled: e.target.checked }))}
        />
        Continue rows onto later pages
      </label>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={repeatHeader}
          disabled={!paginate}
          onChange={(e) => dispatch(setContinuationOption({ repeatHeader: e.target.checked }))}
        />
        Repeat header on each page
      </label>

      {paginate && (
        <div className="panel-hint" style={{ marginTop: 8 }}>
          ~{rowsFirst} rows fit on page 1 · ~{rowsCont} on later pages
          <br />
          {demoMode ? `Dummy ${demoMode}` : 'Sample data'} ({sampleItemCount} rows) ≈ {pagesEst} page{pagesEst === 1 ? '' : 's'}
        </div>
      )}

      <div className="field-grid">
        <label>
          Top reserve (px)
          <input
            type="number"
            min={0}
            className="field-input"
            disabled={!paginate}
            value={options.topReserve}
            onChange={(e) =>
              dispatch(setContinuationOption({ topReserve: Math.max(0, Number(e.target.value)) }))
            }
          />
        </label>
        <label>
          Bottom reserve (px)
          <input
            type="number"
            min={0}
            className="field-input"
            disabled={!paginate}
            value={options.bottomReserve}
            onChange={(e) =>
              dispatch(
                setContinuationOption({ bottomReserve: Math.max(0, Number(e.target.value)) }),
              )
            }
          />
        </label>
      </div>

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

      <div className="table-columns-head">
        <label className="field-label" style={{ marginBottom: 0 }}>
          Columns &amp; data
        </label>
        <span className="panel-hint">This order is the HTML order.</span>
      </div>
      <div className="table-columns-editor">
        {cols.map((c, index) => {
          const isVisible = isColumnVisible(c);
          return (
            <div key={c.key} className={`table-column-row${isVisible ? '' : ' hidden'}`}>
              <div className="table-column-top">
                <label className="column-visible" title={isVisible ? 'Hide column' : 'Show column'}>
                  <input
                    type="checkbox"
                    checked={isVisible}
                    onChange={() => toggleColumn(c.key)}
                    aria-label={`Show ${c.label}`}
                  />
                </label>
                <input
                  className="field-input column-label"
                  value={c.label}
                  onChange={(e) => updateColumn(c.key, { label: e.target.value })}
                  aria-label="Column label"
                />
                <button
                  type="button"
                  className="icon-btn tiny"
                  title="Move column earlier"
                  disabled={index === 0}
                  onClick={() => shiftColumn(c.key, -1)}
                >
                  <ChevronUp size={13} />
                </button>
                <button
                  type="button"
                  className="icon-btn tiny"
                  title="Move column later"
                  disabled={index === cols.length - 1}
                  onClick={() => shiftColumn(c.key, 1)}
                >
                  <ChevronDown size={13} />
                </button>
                <button
                  type="button"
                  className="icon-btn tiny"
                  title="Remove column"
                  disabled={cols.length <= 1}
                  onClick={() => removeColumn(c.key)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <div className="table-column-grid">
                <label>
                  <span>Data field</span>
                  <input
                    className="field-input"
                    value={c.dataKey ?? c.key}
                    onChange={(e) =>
                      updateColumn(c.key, { dataKey: e.target.value.trim() || undefined })
                    }
                    aria-label={`${c.label} data field`}
                  />
                </label>
                <label>
                  <span>Type</span>
                  <select
                    className="field-input"
                    value={c.type ?? 'text'}
                    onChange={(e) =>
                      updateColumn(c.key, { type: e.target.value as TableColumn['type'] })
                    }
                    aria-label={`${c.label} type`}
                  >
                    <option value="text">Text</option>
                    <option value="number">Number</option>
                    <option value="currency">Currency</option>
                    <option value="percent">Percent</option>
                    <option value="checkbox">Checkbox</option>
                  </select>
                </label>
                <label>
                  <span>Width</span>
                  <input
                    type="number"
                    min={48}
                    className="field-input"
                    value={c.width}
                    onChange={(e) => updateColumnWidth(c.key, Number(e.target.value))}
                    aria-label={`${c.label} width`}
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>
      <div className="preset-add">
        <Plus size={14} />
        <select
          className="field-input"
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) addColumn(e.target.value);
            e.target.value = '';
          }}
          aria-label="Add a preset column"
        >
          <option value="">Add column...</option>
          {TABLE_COLUMN_PRESETS.map((p) => (
            <option key={p.key} value={p.key}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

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
                height: rowHeight * (1 + sampleItemCount),
              },
              skipHistory: true,
            }),
          );
        }}
      />
      <label className="field-label">Fallback rows (no data)</label>
      <p className="panel-hint" style={{ marginTop: -4 }}>
        Canvas and HTML preview use the selected dataset's row count.
      </p>
      <input
        type="number"
        min={1}
        max={100}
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
                height: rowHeight * (1 + sampleItemCount),
              },
              skipHistory: true,
            }),
          );
        }}
      />
      <p className="panel-hint">Show / hide columns in the Columns &amp; data list above.</p>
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
                    ? '{{pdf.logo}}'
                    : element.type === 'qrCode'
                      ? '{{pdf.qrCode}}'
                      : element.type === 'signature'
                        ? '{{pdf.signature.data}}'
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
            placeholder="{{pdf.logo}}"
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
