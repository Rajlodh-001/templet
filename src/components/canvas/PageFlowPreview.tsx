import { getSectionAccent, useAppDispatch, useAppSelector, useResolvedTheme } from '../../hooks';
import { setActiveSection } from '../../store/editorSlice';
import {
  getContinuationOptions,
  getFlowLayout,
  getFlowTable,
  measureBottomHeight,
  measurePageBands,
  measureStartHeight,
} from '../../utils/pagination';
import sampleData from '../../data/sample-data.json';
import { DUMMY_DATASETS } from '../../data/dummy-data';

/** Live, derived page cards that replace the old static continuation hint. */
export function PageFlowPreview() {
  const dispatch = useAppDispatch();
  const { elements, sections, page, demoMode } = useAppSelector((s) => s.editor);
  const resolvedTheme = useResolvedTheme();
  const sectionById = (id: string) => sections.find((s) => s.id === id);
  const table = getFlowTable(elements, sections);
  const continuation = getContinuationOptions(sections, table);
  const reserves = {
    top: continuation.topReserve,
    bottom: continuation.bottomReserve,
  };
  const bands = measurePageBands(elements, page, sections);
  const startH = measureStartHeight(elements, bands.headerBand, sections);
  const bottomHeight = measureBottomHeight(elements, sections);
  const items = (sampleData as { pdf?: { items?: unknown[] } }).pdf?.items;
  const sampleCount = demoMode
    ? DUMMY_DATASETS[demoMode].rows
    : Array.isArray(items)
      ? items.length
      : (table?.sampleRows ?? 3);
  const layout = table
    ? getFlowLayout(
        table,
        page,
        sampleCount,
        bands.headerBand,
        bands.footerBand,
        startH,
        reserves,
        bottomHeight,
      )
    : null;
  const pages = layout?.totalPages ?? 1;

  return (
    <div className="flow-preview">
      <div className="flow-preview-head">
        <span>Live page flow</span>
        <span className="flow-preview-count">
          {pages} page{pages === 1 ? '' : 's'} ({demoMode ? `dummy ${demoMode}` : 'sample'})
        </span>
      </div>
      <div className="flow-preview-cards">
        <button
          type="button"
          className="flow-card"
          style={{
            ['--section-accent' as string]: getSectionAccent(
              'start',
              sectionById('start')?.accent ?? '#2563eb',
              resolvedTheme,
            ),
          }}
          onClick={() => dispatch(setActiveSection('start'))}
        >
          <span className="flow-card-title">Page 1 · Start</span>
          <span className="flow-card-detail">
            {table ? `+ ~${layout?.rowsFirst ?? 0} rows` : 'start block'}
          </span>
        </button>

        {continuation.enabled && table && (
          <button
            type="button"
            className="flow-card"
            style={{
              ['--section-accent' as string]: getSectionAccent(
                'table',
                sectionById('table')?.accent ?? '#7c3aed',
                resolvedTheme,
              ),
            }}
            onClick={() => dispatch(setActiveSection('table'))}
          >
            <span className="flow-card-title">Continuation</span>
            <span className="flow-card-detail">
              ~{layout?.rowsPerPage ?? 0} rows/page ·{' '}
              {continuation.repeatHeader ? 'header repeats' : 'no repeat'}
            </span>
          </button>
        )}

        <button
          type="button"
          className="flow-card"
          style={{
            ['--section-accent' as string]: getSectionAccent(
              'bottom',
              sectionById('bottom')?.accent ?? '#ea580c',
              resolvedTheme,
            ),
          }}
          onClick={() => dispatch(setActiveSection('bottom'))}
        >
          <span className="flow-card-title">
            {bottomHeight > 0 ? `Page ${layout?.bottomPage ?? 1} · Bottom` : 'No bottom block'}
          </span>
          <span className="flow-card-detail">
            {bottomHeight === 0
              ? 'Add totals / signature elements'
              : layout && !layout.bottomFitsOnLastTablePage
                ? `Pushed past ${layout.tablePages} table page${layout.tablePages === 1 ? '' : 's'}`
                : 'Totals / signature · after all rows'}
          </span>
        </button>
      </div>
    </div>
  );
}
