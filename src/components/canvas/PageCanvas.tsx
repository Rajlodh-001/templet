import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Stage, Layer, Rect, Line, Text, Transformer, Group } from 'react-konva';
import type Konva from 'konva';
import { useAppDispatch, useAppSelector } from '../../hooks';
import {
  clearSelection,
  setGuides,
  setPan,
  setSelection,
  setZoom,
  toggleSelection,
  updateElement,
} from '../../store/editorSlice';
import { snapPosition } from '../../utils/snap';
import { CanvasElement } from './CanvasElement';
import {
  estimatePageCount,
  getFlowTable,
  getRowsFittingOnFirstPage,
  measurePageBands,
  measureStartHeight,
} from '../../utils/pagination';
import sampleData from '../../data/sample-data.json';

const RULER = 24;

export function PageCanvas() {
  const dispatch = useAppDispatch();
  const { page, background, elements, selection, zoom, pan, guides, previewMode } = useAppSelector(
    (s) => s.editor,
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const [size, setSize] = useState({ width: 800, height: 600 });
  const [isPanning, setIsPanning] = useState(false);
  const [columnResizeActive, setColumnResizeActive] = useState(false);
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

  const paginatingTable = useMemo(() => getFlowTable(elements), [elements]);

  const paginationMeta = useMemo(() => {
    if (!paginatingTable || paginatingTable.paginate === false) return null;
    const { headerBand, footerBand } = measurePageBands(elements, page);
    const startH = measureStartHeight(elements, headerBand);
    const rowH = paginatingTable.styles.rowHeight ?? 36;
    const rowsFirst = getRowsFittingOnFirstPage(
      paginatingTable,
      page,
      headerBand,
      footerBand,
      startH,
    );
    const breakY = headerBand + startH + rowH * (1 + rowsFirst);
    const items = (sampleData as { pdf?: { items?: unknown[] } }).pdf?.items;
    const totalRows = Array.isArray(items) ? items.length : (paginatingTable.sampleRows ?? 3);
    const pages = estimatePageCount(
      paginatingTable,
      page,
      Math.max(totalRows, rowsFirst + 1),
      headerBand,
      footerBand,
      startH,
    );
    return {
      breakY,
      rowsFirst,
      pages,
      headerBand,
      footerBand,
      repeatHeader: paginatingTable.repeatHeader !== false,
    };
  }, [paginatingTable, page, elements]);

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
          stroke={x % (g * 5) === 0 ? '#e5e7eb' : '#f3f4f6'}
          strokeWidth={1}
          listening={false}
        />,
      );
    }
    for (let y = 0; y <= page.height; y += g) {
      lines.push(
        <Line
          key={`hy-${y}`}
          points={[0, y, page.width, y]}
          stroke={y % (g * 5) === 0 ? '#e5e7eb' : '#f3f4f6'}
          strokeWidth={1}
          listening={false}
        />,
      );
    }
    return lines;
  }, [page.showGrid, page.gridSize, page.width, page.height]);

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
                    <line x1={x} y1={RULER - 8} x2={x} y2={RULER} stroke="#94a3b8" />
                    <text x={x + 2} y={12} fontSize={9} fill="#64748b">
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
                    <line x1={RULER - 8} y1={y} x2={RULER} y2={y} stroke="#94a3b8" />
                    <text
                      x={4}
                      y={y - 2}
                      fontSize={9}
                      fill="#64748b"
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
        style={{ cursor: isPanning ? 'grabbing' : 'default', background: '#e8ecf1' }}
      >
        <Layer>
          {/* Page shadow */}
          <Rect
            x={4}
            y={4}
            width={page.width}
            height={page.height}
            fill="rgba(0,0,0,0.08)"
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
          {/* Section bands: page header / footer */}
          {paginationMeta && (
            <Group listening={false}>
              <Rect
                y={0}
                width={page.width}
                height={paginationMeta.headerBand}
                fill="rgba(15,118,110,0.06)"
              />
              <Text
                x={8}
                y={4}
                text="PAGE (every page · header)"
                fontSize={10}
                fill="#0f766e"
                fontStyle="bold"
              />
              <Rect
                y={page.height - paginationMeta.footerBand}
                width={page.width}
                height={paginationMeta.footerBand}
                fill="rgba(15,118,110,0.06)"
              />
              <Text
                x={8}
                y={page.height - paginationMeta.footerBand + 6}
                text="PAGE (every page · footer)"
                fontSize={10}
                fill="#0f766e"
                fontStyle="bold"
              />
            </Group>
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
            />
          ))}
          {guides.map((g, i) =>
            g.orientation === 'vertical' ? (
              <Line
                key={`g-${i}`}
                points={[g.position, -20, g.position, page.height + 20]}
                stroke="#f43f5e"
                strokeWidth={1}
                dash={[4, 4]}
                listening={false}
              />
            ) : (
              <Line
                key={`g-${i}`}
                points={[-20, g.position, page.width + 20, g.position]}
                stroke="#f43f5e"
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
                stroke="#0f766e"
                strokeWidth={2}
                dash={[8, 6]}
              />
              <Rect
                x={8}
                y={paginationMeta.breakY - 22}
                width={220}
                height={18}
                fill="#ccfbf1"
                cornerRadius={4}
              />
              <Text
                x={12}
                y={paginationMeta.breakY - 19}
                text={`Page break · ~${paginationMeta.rowsFirst} rows on page 1`}
                fontSize={11}
                fill="#0f766e"
                fontStyle="bold"
              />
            </Group>
          )}

          {/* Continuation page preview (design hint when pagination is on) */}
          {paginationMeta && paginatingTable && (
            <Group y={page.height + 40} listening={false}>
              <Rect
                x={4}
                y={4}
                width={page.width}
                height={Math.min(page.height, 420)}
                fill="rgba(0,0,0,0.06)"
              />
              <Rect
                width={page.width}
                height={Math.min(page.height, 420)}
                fill={bgFill}
                shadowColor="rgba(0,0,0,0.12)"
                shadowBlur={16}
                shadowOffsetY={3}
              />
              <Text
                x={24}
                y={24}
                text="Continuation page (when rows overflow)"
                fontSize={16}
                fontStyle="bold"
                fill="#334155"
              />
              <Text
                x={24}
                y={50}
                width={page.width - 48}
                text={
                  paginationMeta.repeatHeader
                    ? `Page header + footer on every page · table header repeats · ~${paginationMeta.rowsFirst} rows page 1 · totals/signature only after last row`
                    : `Page header + footer every page · ~${paginationMeta.rowsFirst} rows page 1 · totals/signature after last row`
                }
                fontSize={13}
                fill="#64748b"
              />
              <Group x={paginatingTable.x} y={90}>
                <Rect
                  width={paginatingTable.width}
                  height={paginatingTable.styles.rowHeight ?? 36}
                  fill={paginatingTable.styles.headerBackgroundColor ?? '#111827'}
                />
                <Text
                  x={8}
                  y={10}
                  text={paginationMeta.repeatHeader ? 'Header (repeated on each page)' : 'Header'}
                  fill={paginatingTable.styles.headerTextColor ?? '#fff'}
                  fontSize={12}
                  fontStyle="bold"
                />
                {[0, 1, 2].map((i) => (
                  <Group key={i} y={(paginatingTable.styles.rowHeight ?? 36) * (1 + i)}>
                    <Rect
                      width={paginatingTable.width}
                      height={paginatingTable.styles.rowHeight ?? 36}
                      fill={
                        i % 2
                          ? (paginatingTable.styles.alternateRowColor ?? '#f9fafb')
                          : '#fff'
                      }
                      stroke={paginatingTable.styles.borderColor ?? '#e5e7eb'}
                      strokeWidth={1}
                    />
                    <Text x={8} y={10} text="…continued rows" fontSize={12} fill="#6b7280" />
                  </Group>
                ))}
              </Group>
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
    </div>
  );
}
