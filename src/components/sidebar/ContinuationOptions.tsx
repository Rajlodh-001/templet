import { useAppDispatch, useAppSelector } from '../../hooks';
import { setContinuationOption } from '../../store/editorSlice';
import {
  estimatePageCount,
  getContinuationOptions,
  getFlowTable,
  getRowsFittingOnContinuationPage,
  getRowsFittingOnFirstPage,
  measureBottomHeight,
  measurePageBands,
  measureStartHeight,
} from '../../utils/pagination';
import sampleData from '../../data/sample-data.json';
import { DUMMY_DATASETS } from '../../data/dummy-data';

/** Continuation settings for the table section — every control affects the estimate. */
export function ContinuationOptions() {
  const dispatch = useAppDispatch();
  const { sections, elements, page, demoMode } = useAppSelector((s) => s.editor);
  const table = getFlowTable(elements, sections);
  const options = getContinuationOptions(sections, table);

  const reserves = { top: options.topReserve, bottom: options.bottomReserve };
  const bands = measurePageBands(elements, page, sections);
  const startH = measureStartHeight(elements, bands.headerBand, sections);
  const rowsFirst = table
    ? getRowsFittingOnFirstPage(table, page, bands.headerBand, bands.footerBand, startH, reserves)
    : 0;
  const rowsCont = table
    ? getRowsFittingOnContinuationPage(table, page, bands.headerBand, bands.footerBand, reserves)
    : 0;
  const items = (sampleData as { pdf?: { items?: unknown[] } }).pdf?.items;
  const sampleCount = demoMode
    ? DUMMY_DATASETS[demoMode].rows
    : Array.isArray(items)
      ? items.length
      : (table?.sampleRows ?? 3);
  const dataLabel = demoMode ? `dummy ${demoMode}` : 'sample';
  const pages = table
    ? estimatePageCount(
        table,
        page,
        sampleCount,
        bands.headerBand,
        bands.footerBand,
        startH,
        reserves,
        measureBottomHeight(elements, sections),
      )
    : 1;

  return (
    <div className="continuation-options">
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={options.enabled}
          onChange={(e) => dispatch(setContinuationOption({ enabled: e.target.checked }))}
        />
        Continue rows onto later pages
      </label>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={options.repeatHeader}
          disabled={!options.enabled}
          onChange={(e) => dispatch(setContinuationOption({ repeatHeader: e.target.checked }))}
        />
        Repeat table header on every page
      </label>
      <div className="field-grid">
        <label>
          Top reserve
          <input
            type="number"
            min={0}
            className="field-input"
            value={options.topReserve}
            disabled={!options.enabled}
            onChange={(e) =>
              dispatch(setContinuationOption({ topReserve: Math.max(0, Number(e.target.value)) }))
            }
          />
        </label>
        <label>
          Bottom reserve
          <input
            type="number"
            min={0}
            className="field-input"
            value={options.bottomReserve}
            disabled={!options.enabled}
            onChange={(e) =>
              dispatch(
                setContinuationOption({ bottomReserve: Math.max(0, Number(e.target.value)) }),
              )
            }
          />
        </label>
      </div>
      <p className="panel-hint" style={{ margin: '8px 0 0' }}>
        {options.enabled
          ? `~${rowsFirst} rows on page 1 · ~${rowsCont} later · ${sampleCount} ${dataLabel} rows ≈ ${pages} page${pages === 1 ? '' : 's'}`
          : 'All rows stay on one page. Bottom block follows the table directly.'}
      </p>
    </div>
  );
}
