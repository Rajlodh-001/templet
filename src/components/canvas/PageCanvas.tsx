import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Stage, Layer, Rect, Line, Text, Transformer, Group } from 'react-konva';
import type Konva from 'konva';
import {
  getSectionAccent,
  useAppDispatch,
  useAppSelector,
  useCanvasPalette,
  useResolvedTheme,
} from '../../hooks';
import {
  clearSelection,
  setFocusMode,
  setGuides,
  setPan,
  setSelection,
  setZoom,
  toggleSelection,
  updateElement,
} from '../../store/editorSlice';
import { DEFAULT_SAFE_AREA, isSectionEnabled } from '../../architecture/sections';
import { snapPosition } from '../../utils/snap';
import { CanvasElement } from './CanvasElement';
import {
  getContinuationOptions,
  getFlowLayout,
  getFlowTable,
  getRowsFittingOnFirstPage,
  measureBottomHeight,
  measurePageBands,
  measureStartHeight,
  resolveSection,
} from '../../utils/pagination';
import { getTableAutoHeight } from '../../utils/table';
import sampleData from '../../data/sample-data.json';
import { DUMMY_DATASETS } from '../../data/dummy-data';
import { PageFlowPreview } from './PageFlowPreview';

const RULER = 24;

export function PageCanvas() {
  const dispatch = useAppDispatch();
  const {
    page,
    background,
    elements,
    sections,
    selection,
    zoom,
    pan,
    guides,
    previewMode,
    activeSection,
    focusMode,
    demoMode,
  } = useAppSelector((s) => s.editor);
  const palette = useCanvasPalette();
  const resolvedTheme = useResolvedTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const [size, setSize] = useState({ width: 800, height: 600 });
  const [isPanning, setIsPanning] = useState(false);
  const [columnResizeActive, setColumnResizeActive] = useState(false);
  // Full-colour canvas is the default. Dummy data previews the whole template,
  // so it suppresses focus dimming even if a section was focused beforehand.
  const showAllSections = !focusMode || !!demoMode;
  const panStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setSize({ width: el.clientWidth, height: el.clientHeight });
    });
    ro.observe(el);
    setSize({ width: el.clientWidth, height: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const sorted = useMemo(
    () => [...elements].sort((a, b) => a.zIndex - b.zIndex),
    [elements],
  );

  const bands = useMemo(
    () => measurePageBands(elements, page, sections),
    [elements, page, sections],
  );
  const startH = useMemo(
    () => measureStartHeight(elements, bands.headerBand, sections),
    [elements, bands.headerBand, sections],
  );
  const paginatingTable = useMemo(
    () => getFlowTable(elements, sections),
    [elements, sections],
  );

  const paginationMeta = useMemo(() => {
    if (!paginatingTable) return null;
    const continuation = getContinuationOptions(sections, paginatingTable);
    if (!continuation.enabled) return null;
    const rowH = paginatingTable.styles.rowHeight ?? 36;
    const reserves = {
      top: continuation.topReserve,
      bottom: continuation.bottomReserve,
    };
    const rowsFirst = getRowsFittingOnFirstPage(
      paginatingTable,
      page,
      bands.headerBand,
      bands.footerBand,
      startH,
      reserves,
    );
    const breakY =
      bands.headerBand + startH + reserves.top + rowH * (1 + rowsFirst);
    const items = (sampleData as { pdf?: { items?: unknown[] } }).pdf?.items;
    const totalRows = demoMode
      ? DUMMY_DATASETS[demoMode].rows
      : Array.isArray(items)
        ? items.length
        : (paginatingTable.sampleRows ?? 3);
    const layout = getFlowLayout(
      paginatingTable,
      page,
      Math.max(totalRows, rowsFirst + 1),
      bands.headerBand,
      bands.footerBand,
      startH,
      reserves,
      measureBottomHeight(elements, sections),
    );
    return {
      breakY,
      rowsFirst: layout.rowsFirst,
      bottomPage: layout.bottomPage,
      bottomPushed: !layout.bottomFitsOnLastTablePage,
      pages: layout.totalPages,
      repeatHeader: continuation.repeatHeader,
      reserves,
    };
  }, [paginatingTable, sections, elements, page, bands, startH, demoMode]);

  /** Highlighted band for the focused section; page chrome uses its own band overlays. */
  const focusBand = useMemo(() => {
    if (showAllSections || activeSection === 'page') return null;
    const sec = sections.find((s) => s.id === activeSection);
    if (!sec) return null;
    if (activeSection === 'start') {
      return {
        y: bands.headerBand,
        height: Math.max(40, startH),
        label: `${sec.label.toUpperCase()} · once at top`,
        accent: getSectionAccent(sec.id, sec.accent, resolvedTheme),
      };
    }
    if (activeSection === 'table') {
      const table = paginatingTable ?? elements.find((e) => e.type === 'table');
      return {
        y: table?.y ?? bands.headerBand + startH,
        height: table ? getTableAutoHeight(table) : 200,
        label: `${sec.label.toUpperCase()} · flows across pages`,
        accent: getSectionAccent(sec.id, sec.accent, resolvedTheme),
      };
    }
    const bottom = elements.filter((e) => e.visible && resolveSection(e) === 'bottom');
    if (!bottom.length) return null;
    const top = Math.min(...bottom.map((e) => e.y));
    return {
      y: top,
      height: Math.max(40, Math.max(...bottom.map((e) => e.y + e.height)) - top),
      label: `${sec.label.toUpperCase()} · after all rows`,
      accent: getSectionAccent(sec.id, sec.accent, resolvedTheme),
    };
  }, [
    showAllSections,
    activeSection,
    sections,
    bands.headerBand,
    startH,
    paginatingTable,
    elements,
    resolvedTheme,
  ]);

  const showPageBands =
    focusMode &&
    !demoMode &&
    sections.find((s) => s.id === 'page')?.enabled !== false;

  const safeArea = page.safeArea ?? DEFAULT_SAFE_AREA;
  const safeRect = {
    x: safeArea.left,
    y: bands.headerBand + safeArea.top,
    width: Math.max(0, page.width - safeArea.left - safeArea.right),
    height: Math.max(
      0,
      page.height - bands.footerBand - safeArea.bottom - (bands.headerBand + safeArea.top),
    ),
  };

  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;

    // Hide transformer while resizing columns — avoids snap/fight with handles
    if (columnResizeActive) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }

    const nodes = selection
      .map((id) => stage.findOne(`#${id}`))
      .filter(Boolean) as Konva.Node[];
    const unlocked = nodes.filter((n) => {
      const el = elements.find((e) => e.id === n.id());
      return el && !el.locked;
    });
    tr.nodes(unlocked);

    const onlyTable =
      unlocked.length === 1 &&
      elements.find((e) => e.id === unlocked[0].id())?.type === 'table';

    if (onlyTable) {
      tr.enabledAnchors(['middle-left', 'middle-right']);
      tr.rotateEnabled(false);
    } else {
      tr.enabledAnchors([
        'top-left',
        'top-right',
        'bottom-left',
        'bottom-right',
        'middle-left',
        'middle-right',
        'top-center',
        'bottom-center',
      ]);
      tr.rotateEnabled(true);
    }

    tr.getLayer()?.batchDraw();
  }, [selection, elements, columnResizeActive]);

  const pageOffsetX = RULER + (size.width - page.width * zoom) / 2 + pan.x;
  const pageOffsetY = RULER + 40 + pan.y;

  const handleSelect = useCallback(
    ({ id, shiftKey }: { id: string; shiftKey: boolean }) => {
      if (shiftKey) dispatch(toggleSelection(id));
      else dispatch(setSelection([id]));
    },
    [dispatch],
  );

  const handleChange = useCallback(
    (id: string, changes: Parameters<typeof updateElement>[0]['changes'], skipHistory?: boolean) => {
      // Only snap when moving position — never while resizing width/columns
      const isMoveOnly =
        (changes.x !== undefined || changes.y !== undefined) &&
        changes.width === undefined &&
        changes.columns === undefined;

      if (isMoveOnly) {
        const el = elements.find((e) => e.id === id);
        if (el && (page.snapToGrid || page.snapToObjects)) {
          const others = elements.filter((e) => e.id !== id);
          const snapped = snapPosition(
            {
              x: changes.x ?? el.x,
              y: changes.y ?? el.y,
              width: changes.width ?? el.width,
              height: changes.height ?? el.height,
            },
            others,
            {
              snapToGrid: page.snapToGrid,
              snapToObjects: page.snapToObjects,
              gridSize: page.gridSize,
              pageWidth: page.width,
              pageHeight: page.height,
            },
          );
          changes = { ...changes, x: snapped.x, y: snapped.y };
          dispatch(setGuides(snapped.guides));
        }
      }
      dispatch(updateElement({ id, changes, skipHistory }));
    },
    [dispatch, elements, page],
  );

  const gridLines = useMemo(() => {
    if (!page.showGrid) return null;
    const lines = [];
    const g = page.gridSize;
    for (let x = 0; x <= page.width; x += g) {
      lines.push(
        <Line
          key={`vx-${x}`}
          points={[x, 0, x, page.height]}
          stroke={x % (g * 5) === 0 ? palette.gridStrong : palette.grid}
          strokeWidth={1}
          opacity={palette.gridOpacity}
          listening={false}
        />,
      );
    }
    for (let y = 0; y <= page.height; y += g) {
      lines.push(
        <Line
          key={`hy-${y}`}
          points={[0, y, page.width, y]}
          stroke={y % (g * 5) === 0 ? palette.gridStrong : palette.grid}
          strokeWidth={1}
          opacity={palette.gridOpacity}
          listening={false}
        />,
      );
    }
    return lines;
  }, [page.showGrid, page.gridSize, page.width, page.height, palette]);

  const bgFill =
    background.type === 'color' || !background.imageUrl
      ? background.color
      : background.color;

  return (
    <div className="canvas-viewport" ref={containerRef}>
      {page.showRulers && (
        <>
          <div className="ruler ruler-corner" />
          <div className="ruler ruler-h" style={{ left: RULER }}>
            <svg width={size.width - RULER} height={RULER}>
              {Array.from({ length: Math.ceil(page.width / 50) + 1 }).map((_, i) => {
                const x = pageOffsetX - RULER + i * 50 * zoom;
                return (
                  <g key={i}>
                    <line x1={x} y1={RULER - 8} x2={x} y2={RULER} stroke={palette.rulerLine} />
                    <text x={x + 2} y={12} fontSize={9} fill={palette.rulerText}>
                      {i * 50}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="ruler ruler-v" style={{ top: RULER }}>
            <svg width={RULER} height={size.height - RULER}>
              {Array.from({ length: Math.ceil(page.height / 50) + 1 }).map((_, i) => {
                const y = pageOffsetY - RULER + i * 50 * zoom;
                return (
                  <g key={i}>
                    <line x1={RULER - 8} y1={y} x2={RULER} y2={y} stroke={palette.rulerLine} />
                    <text
                      x={4}
                      y={y - 2}
                      fontSize={9}
                      fill={palette.rulerText}
                      transform={`rotate(-90, 10, ${y - 2})`}
                    >
                      {i * 50}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </>
      )}

      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        scaleX={zoom}
        scaleY={zoom}
        x={pageOffsetX}
        y={pageOffsetY}
        onMouseDown={(e) => {
          if (e.target === e.target.getStage()) {
            dispatch(clearSelection());
            dispatch(setGuides([]));
          }
          if (e.evt.button === 1 || (e.evt.button === 0 && e.evt.altKey)) {
            setIsPanning(true);
            panStart.current = {
              x: e.evt.clientX,
              y: e.evt.clientY,
              panX: pan.x,
              panY: pan.y,
            };
          }
        }}
        onMouseMove={(e) => {
          if (!isPanning) return;
          // pan handled via CSS transform offset through redux — use local for smoothness
          const dx = e.evt.clientX - panStart.current.x;
          const dy = e.evt.clientY - panStart.current.y;
          const stage = stageRef.current;
          if (stage) {
            stage.position({
              x: pageOffsetX - pan.x + panStart.current.panX + dx,
              y: pageOffsetY - pan.y + panStart.current.panY + dy,
            });
          }
        }}
        onMouseUp={(e) => {
          if (columnResizeActive) setColumnResizeActive(false);
          if (isPanning) {
            const dx = e.evt.clientX - panStart.current.x;
            const dy = e.evt.clientY - panStart.current.y;
            dispatch(setPan({ x: panStart.current.panX + dx, y: panStart.current.panY + dy }));
            setIsPanning(false);
          }
        }}
        onWheel={(e) => {
          e.evt.preventDefault();
          if (e.evt.ctrlKey || e.evt.metaKey) {
            const delta = e.evt.deltaY > 0 ? -0.05 : 0.05;
            dispatch(setZoom(zoom + delta));
          } else {
            dispatch(setPan({ x: pan.x - e.evt.deltaX, y: pan.y - e.evt.deltaY }));
          }
        }}
        style={{ cursor: isPanning ? 'grabbing' : 'default', background: palette.backdrop }}
      >
        <Layer>
          {/* Page shadow */}
          <Rect
            x={4}
            y={4}
            width={page.width}
            height={page.height}
            fill={palette.pageShadow}
            cornerRadius={1}
            listening={false}
          />
          {/* Page */}
          <Rect
            width={page.width}
            height={page.height}
            fill={bgFill}
            shadowColor="rgba(0,0,0,0.15)"
            shadowBlur={20}
            shadowOffsetY={4}
            onMouseDown={() => {
              dispatch(clearSelection());
            }}
          />
          {/* Page chrome bands + focused section band */}
          {showPageBands && (
            <Group listening={false}>
              <Rect
                y={0}
                width={page.width}
                height={bands.headerBand}
                fill={palette.bandFill}
              />
              <Text
                x={8}
                y={4}
                text="PAGE (every page · header)"
                fontSize={10}
                fill={palette.bandText}
                fontStyle="bold"
              />
              <Rect
                y={page.height - bands.footerBand}
                width={page.width}
                height={bands.footerBand}
                fill={palette.bandFill}
              />
              <Text
                x={8}
                y={page.height - bands.footerBand + 6}
                text="PAGE (every page · footer)"
                fontSize={10}
                fill={palette.bandText}
                fontStyle="bold"
              />
            </Group>
          )}
          {focusBand && (
            <Group listening={false}>
              <Rect
                y={focusBand.y}
                width={page.width}
                height={focusBand.height}
                fill={focusBand.accent}
                opacity={0.08}
                stroke={focusBand.accent}
                strokeWidth={1}
                dash={[6, 4]}
              />
              <Rect
                x={8}
                y={focusBand.y + 4}
                width={230}
                height={18}
                fill={focusBand.accent}
                opacity={0.85}
                cornerRadius={4}
              />
              <Text
                x={12}
                y={focusBand.y + 7}
                text={focusBand.label}
                fontSize={11}
                fill="#ffffff"
                fontStyle="bold"
              />
            </Group>
          )}

          {safeRect.width > 0 && safeRect.height > 0 && (
            <Rect
              x={safeRect.x}
              y={safeRect.y}
              width={safeRect.width}
              height={safeRect.height}
              stroke={palette.bandText}
              strokeWidth={1}
              opacity={0.3}
              dash={[6, 5]}
              listening={false}
            />
          )}
          {gridLines}
          {sorted.map((el) => (
            <CanvasElement
              key={el.id}
              element={el}
              previewMode={previewMode}
              isSelected={selection.includes(el.id)}
              onSelect={handleSelect}
              onChange={(changes, skip) => handleChange(el.id, changes, skip)}
              onDragEnd={() => dispatch(setGuides([]))}
              onColumnResizeActive={setColumnResizeActive}
              dimmed={
                !isSectionEnabled(sections, resolveSection(el)) ||
                (!showAllSections && resolveSection(el) !== activeSection)
              }
              demoMode={demoMode}
            />
          ))}
          {guides.map((g, i) =>
            g.orientation === 'vertical' ? (
              <Line
                key={`g-${i}`}
                points={[g.position, -20, g.position, page.height + 20]}
                stroke={palette.guide}
                strokeWidth={1}
                dash={[4, 4]}
                listening={false}
              />
            ) : (
              <Line
                key={`g-${i}`}
                points={[-20, g.position, page.width + 20, g.position]}
                stroke={palette.guide}
                strokeWidth={1}
                dash={[4, 4]}
                listening={false}
              />
            ),
          )}

          {/* Page-break guide for paginating tables */}
          {paginationMeta && paginationMeta.breakY < page.height && (
            <Group listening={false}>
              <Line
                points={[0, paginationMeta.breakY, page.width, paginationMeta.breakY]}
                stroke={palette.breakLine}
                strokeWidth={2}
                dash={[8, 6]}
              />
              <Rect
                x={8}
                y={paginationMeta.breakY - 22}
                width={360}
                height={18}
                fill={palette.breakBadge}
                cornerRadius={4}
              />
              <Text
                x={12}
                y={paginationMeta.breakY - 19}
                text={`Page break · ~${paginationMeta.rowsFirst} rows on page 1 · bottom on page ${paginationMeta.bottomPage}`}
                fontSize={11}
                fill={palette.breakLine}
                fontStyle="bold"
              />
            </Group>
          )}

          <Transformer
            ref={trRef}
            rotateEnabled
            ignoreStroke
            boundBoxFunc={(oldBox, newBox) => {
              if (newBox.width < 48 || newBox.height < 4) return oldBox;
              return newBox;
            }}
          />
        </Layer>
      </Stage>

      <div className="canvas-focus-pill">
        <span
          className="canvas-focus-label"
          style={{
            ['--section-accent' as string]: (() => {
              const sec = sections.find((s) => s.id === activeSection);
              return sec ? getSectionAccent(sec.id, sec.accent, resolvedTheme) : undefined;
            })(),
          }}
        >
          {demoMode
            ? `Dummy data · All sections`
            : focusMode
              ? `Focus: ${sections.find((s) => s.id === activeSection)?.label ?? activeSection}`
              : 'All sections'}
        </span>
        <button
          type="button"
          disabled={!!demoMode}
          title={demoMode ? 'Clear dummy data to focus a section' : undefined}
          onClick={() => dispatch(setFocusMode(!focusMode))}
        >
          {demoMode ? 'Focus paused' : focusMode ? 'Show all' : 'Focus section'}
        </button>
      </div>
      <PageFlowPreview />
    </div>
  );
}
