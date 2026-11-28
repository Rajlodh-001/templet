import { useEffect, useMemo, useRef, useState } from 'react';
import { Group, Rect, Text, Line } from 'react-konva';
import type Konva from 'konva';
import type { DemoLength, EditorElement, TableColumn } from '../../types';
import {
  formatCellValue,
  getCellValue,
  getTableAutoHeight,
  getVisibleColumns,
  isCellChecked,
  MIN_COL_WIDTH,
  resizeColumnDivider,
  resizeLastColumn,
  scaleColumnsToWidth,
  sumColumnWidths,
} from '../../utils/table';
import { getTableRows } from '../../utils/tableData';

interface Props {
  element: EditorElement;
  isSelected: boolean;
  onSelect: (e: { id: string; shiftKey: boolean }) => void;
  onChange: (changes: Partial<EditorElement>, skipHistory?: boolean) => void;
  onDragEnd: () => void;
  onColumnResizeActive?: (active: boolean) => void;
  dimmed?: boolean;
  demoMode?: DemoLength | null;
}

const HANDLE_HIT = 14;

interface ResizeSession {
  index: number;
  isLast: boolean;
  startColumns: TableColumn[];
  startVisible: TableColumn[];
  startTableWidth: number;
  colStartX: number;
}

export function TableCanvasElement({
  element: el,
  isSelected,
  onSelect,
  onChange,
  onDragEnd,
  onColumnResizeActive,
  dimmed = false,
  demoMode = null,
}: Props) {
  const groupRef = useRef<Konva.Group>(null);
  const sessionRef = useRef<ResizeSession | null>(null);
  const draftRef = useRef<{ columns: TableColumn[]; width: number } | null>(null);
  const elRef = useRef(el);
  elRef.current = el;

  const [draft, setDraft] = useState<{ columns: TableColumn[]; width: number } | null>(null);
  const [guideX, setGuideX] = useState<number | null>(null);
  const [isResizingCol, setIsResizingCol] = useState(false);

  const displayColumns = draft?.columns ?? el.columns ?? [];
  const displayEl = { ...el, columns: displayColumns };
  const cols = getVisibleColumns(displayEl);
  const rowH = el.styles.rowHeight ?? 36;
  const rows = getTableRows(demoMode);
  const sampleRows = rows.length || el.sampleRows || 3;
  const height = getTableAutoHeight(el, sampleRows);
  const tableWidth = draft?.width ?? (sumColumnWidths(cols) || el.width);

  const colPositions = useMemo(() => {
    const positions: { key: string; x: number; width: number; index: number }[] = [];
    let x = 0;
    cols.forEach((col, index) => {
      positions.push({ key: col.key, x, width: col.width, index });
      x += col.width;
    });
    return positions;
  }, [cols]);

  const onColumnResizeActiveRef = useRef(onColumnResizeActive);
  onColumnResizeActiveRef.current = onColumnResizeActive;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onDragEndRef = useRef(onDragEnd);
  onDragEndRef.current = onDragEnd;

  const removeWindowListeners = useRef(() => {
    window.removeEventListener('mousemove', handleWindowMove);
    window.removeEventListener('mouseup', handleWindowUp);
    window.removeEventListener('touchmove', handleWindowMove);
    window.removeEventListener('touchend', handleWindowUp);
  });

  function handleWindowMove() {
    const session = sessionRef.current;
    const group = groupRef.current;
    const stage = group?.getStage();
    if (!session || !group || !stage) return;

    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const localX = group.getAbsoluteTransform().copy().invert().point(pointer).x;
    let newLeftWidth = localX - session.colStartX;
    let next: { columns: TableColumn[]; width: number };

    if (session.isLast) {
      newLeftWidth = Math.max(MIN_COL_WIDTH, newLeftWidth);
      next = resizeLastColumn(session.startColumns, session.startVisible, newLeftWidth);
    } else {
      const pair =
        session.startVisible[session.index].width +
        session.startVisible[session.index + 1].width;
      newLeftWidth = Math.max(MIN_COL_WIDTH, Math.min(newLeftWidth, pair - MIN_COL_WIDTH));
      next = {
        columns: resizeColumnDivider(
          session.startColumns,
          session.startVisible,
          session.index,
          newLeftWidth,
        ),
        width: session.startTableWidth,
      };
    }

    draftRef.current = next;
    setDraft(next);
    setGuideX(session.colStartX + newLeftWidth);
  }

  function handleWindowUp() {
    finishResize(true);
  }

  function finishResize(commit: boolean) {
    removeWindowListeners.current();

    const latest = draftRef.current;
    const current = elRef.current;
    if (commit && latest) {
      onChangeRef.current({
        columns: latest.columns,
        width: latest.width,
        height: getTableAutoHeight(current),
      });
    }

    sessionRef.current = null;
    draftRef.current = null;
    setDraft(null);
    setGuideX(null);
    setIsResizingCol(false);
    onColumnResizeActiveRef.current?.(false);

    const stage = groupRef.current?.getStage();
    if (stage) stage.container().style.cursor = 'default';

    if (commit) onDragEndRef.current();
  }

  useEffect(() => {
    const remove = removeWindowListeners.current;
    const notifyResizeEnd = onColumnResizeActiveRef.current;
    return () => {
      remove();
      notifyResizeEnd?.(false);
    };
  }, []);

  const beginColumnResize = (index: number, isLast: boolean) => {
    if (sessionRef.current) finishResize(false);

    const current = elRef.current;
    const startVisible = getVisibleColumns(current).map((c) => ({ ...c }));
    const startColumns = (current.columns ?? []).map((c) => ({ ...c }));
    const colStartX = startVisible.slice(0, index).reduce((s, c) => s + c.width, 0);
    const startTableWidth = sumColumnWidths(startVisible) || current.width;

    sessionRef.current = {
      index,
      isLast,
      startColumns,
      startVisible,
      startTableWidth,
      colStartX,
    };

    const initial = { columns: startColumns, width: startTableWidth };
    draftRef.current = initial;
    setDraft(initial);
    setGuideX(colStartX + startVisible[index].width);
    setIsResizingCol(true);
    onColumnResizeActiveRef.current?.(true);

    const stage = groupRef.current?.getStage();
    if (stage) stage.container().style.cursor = 'col-resize';

    window.addEventListener('mousemove', handleWindowMove);
    window.addEventListener('mouseup', handleWindowUp);
    window.addEventListener('touchmove', handleWindowMove, { passive: true });
    window.addEventListener('touchend', handleWindowUp);
  };

  return (
    <Group
      ref={groupRef}
      id={el.id}
      name="table-element"
      x={el.x}
      y={el.y}
      width={tableWidth}
      height={height}
      rotation={el.rotation}
      opacity={(el.styles.opacity ?? 1) * (dimmed ? 0.32 : 1)}
      draggable={!el.locked && !dimmed && !isResizingCol}
      onClick={(e) => {
        e.cancelBubble = true;
        onSelect({ id: el.id, shiftKey: e.evt.shiftKey });
      }}
      onTap={() => onSelect({ id: el.id, shiftKey: false })}
      onDragMove={(e) => {
        onChange({ x: e.target.x(), y: e.target.y() }, true);
      }}
      onDragEnd={(e) => {
        onChange({ x: e.target.x(), y: e.target.y() });
        onDragEnd();
      }}
      onTransformEnd={(e) => {
        const node = e.target;
        const scaleX = node.scaleX();
        node.scaleX(1);
        node.scaleY(1);
        const newWidth = Math.max(cols.length * MIN_COL_WIDTH, tableWidth * scaleX);
        const keys = getVisibleColumns(el).map((c) => c.key);
        const columns = scaleColumnsToWidth(el.columns ?? [], keys, Math.round(newWidth));
        const width = sumColumnWidths(columns.filter((c) => keys.includes(c.key)));
        node.width(width);
        node.height(getTableAutoHeight(el));
        onChange({
          columns,
          width,
          height: getTableAutoHeight(el),
        });
      }}
    >
      <Rect
        name="table-body"
        width={tableWidth}
        height={height}
        fill="#ffffff"
        stroke={isSelected ? '#3b82f6' : (el.styles.borderColor ?? '#e5e7eb')}
        strokeWidth={isSelected ? 1.5 : 1}
      />

      <Rect
        width={tableWidth}
        height={rowH}
        fill={el.styles.headerBackgroundColor ?? '#111827'}
        listening={false}
      />

      {colPositions.map((col) => (
        <Text
          key={`h-${col.key}`}
          x={col.x + 8}
          y={(rowH - (el.styles.fontSize ?? 12)) / 2}
          width={Math.max(8, col.width - 16)}
          text={cols.find((c) => c.key === col.key)?.label ?? col.key}
          fontSize={el.styles.fontSize ?? 12}
          fontStyle="bold"
          fill={el.styles.headerTextColor ?? '#ffffff'}
          align={cols.find((c) => c.key === col.key)?.type === 'checkbox' ? 'center' : 'left'}
          listening={false}
          ellipsis
          wrap="none"
        />
      ))}

      {Array.from({ length: sampleRows }).map((_, ri) => {
        const ry = rowH + ri * rowH;
        const row = rows[ri] ?? {};
        return (
          <Group key={ri} listening={false}>
            <Rect
              y={ry}
              width={tableWidth}
              height={rowH}
              fill={ri % 2 === 0 ? (el.styles.alternateRowColor ?? '#f9fafb') : '#ffffff'}
            />
            <Line
              points={[0, ry + rowH, tableWidth, ry + rowH]}
              stroke={el.styles.borderColor ?? '#e5e7eb'}
              strokeWidth={1}
            />
            {colPositions.map((col) => {
              const column = cols.find((c) => c.key === col.key);
              if (!column) return null;
              const value = getCellValue(row, column);
              if (column.type === 'checkbox') {
                const boxSize = Math.min(14, Math.max(10, rowH - 10));
                const boxX = col.x + (col.width - boxSize) / 2;
                const boxY = ry + (rowH - boxSize) / 2;
                return (
                  <Group key={`${ri}-${col.key}`}>
                    <Rect
                      x={boxX}
                      y={boxY}
                      width={boxSize}
                      height={boxSize}
                      fill="#ffffff"
                      stroke={el.styles.borderColor ?? '#9ca3af'}
                      strokeWidth={1}
                    />
                    {isCellChecked(value) && (
                      <Line
                        points={[
                          boxX + 2,
                          boxY + boxSize / 2,
                          boxX + boxSize * 0.4,
                          boxY + boxSize - 2,
                          boxX + boxSize - 2,
                          boxY + 2,
                        ]}
                        stroke="#2563eb"
                        strokeWidth={2}
                        lineCap="round"
                        lineJoin="round"
                      />
                    )}
                  </Group>
                );
              }
              return (
                <Text
                  key={`${ri}-${col.key}`}
                  x={col.x + 8}
                  y={ry + (rowH - (el.styles.fontSize ?? 12)) / 2}
                  width={Math.max(8, col.width - 16)}
                  text={formatCellValue(value, column)}
                  fontSize={el.styles.fontSize ?? 12}
                  fill={el.styles.color ?? '#111827'}
                  ellipsis
                  wrap="none"
                />
              );
            })}
          </Group>
        );
      })}

      {colPositions.slice(0, -1).map((col) => (
        <Line
          key={`v-${col.key}`}
          points={[col.x + col.width, 0, col.x + col.width, height]}
          stroke={el.styles.borderColor ?? '#d1d5db'}
          strokeWidth={1}
          listening={false}
        />
      ))}

      {guideX != null && (
        <Line
          points={[guideX, -4, guideX, height + 4]}
          stroke="#2563eb"
          strokeWidth={2}
          listening={false}
        />
      )}

      {isSelected &&
        !el.locked &&
        colPositions.map((col, i) => {
          const isLast = i === colPositions.length - 1;
          const handleX = col.x + col.width;
          return (
            <Group key={`handle-${col.key}`}>
              <Rect
                x={handleX - 2}
                y={8}
                width={4}
                height={height - 16}
                fill="#3b82f6"
                cornerRadius={2}
                opacity={0.95}
                listening={false}
              />
              <Rect
                name="column-resize-handle"
                x={handleX - HANDLE_HIT / 2}
                y={0}
                width={HANDLE_HIT}
                height={height}
                fill="rgba(37,99,235,0.12)"
                onMouseEnter={(e) => {
                  const stage = e.target.getStage();
                  if (stage) stage.container().style.cursor = 'col-resize';
                }}
                onMouseLeave={(e) => {
                  if (isResizingCol) return;
                  const stage = e.target.getStage();
                  if (stage) stage.container().style.cursor = 'default';
                }}
                onMouseDown={(e) => {
                  e.cancelBubble = true;
                  e.evt.preventDefault();
                  e.evt.stopPropagation();
                  beginColumnResize(i, isLast);
                }}
                onTouchStart={(e) => {
                  e.cancelBubble = true;
                  e.evt.preventDefault();
                  beginColumnResize(i, isLast);
                }}
                onClick={(e) => {
                  e.cancelBubble = true;
                }}
              />
            </Group>
          );
        })}
    </Group>
  );
}
