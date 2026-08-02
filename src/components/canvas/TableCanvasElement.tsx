import { useEffect, useMemo, useRef, useState } from 'react';
import { Group, Rect, Text, Line } from 'react-konva';
import type Konva from 'konva';
import type { EditorElement, TableColumn } from '../../types';
import sampleData from '../../data/sample-data.json';
import {
  getTableAutoHeight,
  getVisibleColumns,
  MIN_COL_WIDTH,
  resizeColumnDivider,
  resizeLastColumn,
  scaleColumnsToWidth,
  sumColumnWidths,
} from '../../utils/table';
import { resolveThemeColor } from '../../utils/theme';

interface Props {
  element: EditorElement;
  isSelected: boolean;
  onSelect: (e: { id: string; shiftKey: boolean }) => void;
  onChange: (changes: Partial<EditorElement>, skipHistory?: boolean) => void;
  onDragEnd: () => void;
  onColumnResizeActive?: (active: boolean) => void;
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

function estimateLineCount(text: string, colWidth: number, fontSize: number): number {
  const lines = text.split('\n');
  let totalLines = 0;
  const avgCharWidth = fontSize * 0.55;
  const maxCharsPerLine = Math.max(5, Math.floor((colWidth - 16) / avgCharWidth));
  
  for (const line of lines) {
    if (line.length === 0) {
      totalLines += 1;
    } else {
      totalLines += Math.ceil(line.length / maxCharsPerLine);
    }
  }
  return totalLines;
}

function getCanvasVisibleColumns(el: EditorElement, isClubTax: boolean, isClubQty: boolean, isClubHsn: boolean): TableColumn[] {
  const base = getVisibleColumns(el);
  return base.filter(col => {
    if (col.key === 'taxRate' && isClubTax) return false;
    if (col.key === 'unit' && isClubQty) return false;
    const isHsnKey = ['hsnsac', 'hsn', 'hsn_sac'].includes(col.key.toLowerCase());
    if (isHsnKey && isClubHsn) return false;
    return true;
  });
}

function getSampleCellValue(colKey: string, index: number, isClubTax: boolean, isClubQty: boolean, isClubHsn: boolean): string {
  const items = (sampleData as any).invoice?.items ?? [];
  const item = items[index];
  if (colKey === 'index') return String(index + 1);
  if (!item) return '—';
  
  if (colKey === 'name') {
    let val = item.name + (item.description ? `\n${item.description}` : '');
    if (isClubHsn) {
      const hsnVal = item.hsnSac ?? item.hsn ?? item.hsn_sac;
      if (hsnVal) {
        val += `\nHSN/SAC: ${hsnVal}`;
      }
    }
    return val;
  }
  if (colKey === 'taxRate') {
    return item.taxRate ? `${parseFloat(item.taxRate)}%` : '0%';
  }
  if (colKey === 'taxAmount') {
    const base = item.taxAmount ? `₹ ${parseFloat(item.taxAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '₹ 0.00';
    if (isClubTax && item.taxRate) {
      return `${base}\n(${parseFloat(item.taxRate)}%)`;
    }
    return base;
  }
  if (colKey === 'quantity') {
    const qty = item.quantity ? parseFloat(item.quantity) : 0;
    if (isClubQty && item.unit) {
      return `${qty}\n${item.unit}`;
    }
    return String(qty);
  }
  if (colKey === 'unitPrice') {
    return item.unitPrice ? `₹ ${parseFloat(item.unitPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '₹ 0.00';
  }
  if (colKey === 'lineSubTotal') {
    return item.lineSubTotal ? `₹ ${parseFloat(item.lineSubTotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '₹ 0.00';
  }
  if (colKey === 'lineTotal') {
    return item.lineTotal ? `₹ ${parseFloat(item.lineTotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '₹ 0.00';
  }
  
  return String(item[colKey] ?? '—');
}

export function TableCanvasElement({
  element: el,
  isSelected,
  onSelect,
  onChange,
  onDragEnd,
  onColumnResizeActive,
}: Props) {
  const groupRef = useRef<Konva.Group>(null);
  const sessionRef = useRef<ResizeSession | null>(null);
  const draftRef = useRef<{ columns: TableColumn[]; width: number } | null>(null);
  const elRef = useRef(el);
  elRef.current = el;

  const [draft, setDraft] = useState<{ columns: TableColumn[]; width: number } | null>(null);
  const [guideX, setGuideX] = useState<number | null>(null);
  const [isResizingCol, setIsResizingCol] = useState(false);

  const isClubTax = !!el.styles.clubTax;
  const isClubQty = !!el.styles.clubQty;
  const isClubHsn = !!el.styles.clubHsn;
  const displayColumns = draft?.columns ?? el.columns ?? [];
  const displayEl = { ...el, columns: displayColumns };
  const cols = getCanvasVisibleColumns(displayEl, isClubTax, isClubQty, isClubHsn);
  const rowH = el.styles.rowHeight ?? 36;
  const sampleRows = el.sampleRows ?? 3;
  const tableWidth = draft?.width ?? (sumColumnWidths(cols) || el.width);

  const rowHeights = useMemo(() => {
    const heights: number[] = [];
    const fontSize = el.styles.fontSize ?? 11;
    for (let ri = 0; ri < sampleRows; ri++) {
      let maxH = rowH;
      cols.forEach((col) => {
        const text = getSampleCellValue(col.key, ri, isClubTax, isClubQty, isClubHsn);
        const lines = estimateLineCount(text, col.width, fontSize);
        const cellH = lines * fontSize * 1.35 + 12;
        if (cellH > maxH) {
          maxH = cellH;
        }
      });
      heights.push(Math.round(maxH));
    }
    return heights;
  }, [cols, rowH, sampleRows, isClubTax, isClubQty, isClubHsn, el.styles.fontSize]);

  const rowYPositions = useMemo(() => {
    const positions: number[] = [];
    let currentY = rowH;
    rowHeights.forEach((h) => {
      positions.push(currentY);
      currentY += h;
    });
    return positions;
  }, [rowH, rowHeights]);

  const height = useMemo(() => {
    return rowH + rowHeights.reduce((s, h) => s + h, 0);
  }, [rowH, rowHeights]);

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
    return () => {
      removeWindowListeners.current();
      onColumnResizeActiveRef.current?.(false);
    };
  }, []);

  const beginColumnResize = (index: number, isLast: boolean) => {
    if (sessionRef.current) finishResize(false);

    const current = elRef.current;
    const startVisible = getCanvasVisibleColumns(current, isClubTax, isClubQty, isClubHsn).map((c) => ({ ...c }));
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
      opacity={el.styles.opacity ?? 1}
      draggable={!el.locked && !isResizingCol}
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
        stroke={isSelected ? '#3b82f6' : (resolveThemeColor(el.styles.borderColor) ?? '#e5e7eb')}
        strokeWidth={isSelected ? 1.5 : 1}
      />

      <Rect
        width={tableWidth}
        height={rowH}
        fill={resolveThemeColor(el.styles.headerBackgroundColor) ?? '#111827'}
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
          fill={resolveThemeColor(el.styles.headerTextColor) ?? '#ffffff'}
          listening={false}
          ellipsis
          wrap="none"
        />
      ))}

      {Array.from({ length: sampleRows }).map((_, ri) => {
        const ry = rowYPositions[ri];
        const currRowH = rowHeights[ri];
        return (
          <Group key={ri} listening={false}>
            <Rect
              y={ry}
              width={tableWidth}
              height={currRowH}
              fill={ri % 2 === 1 ? (resolveThemeColor(el.styles.alternateRowColor) ?? '#f9fafb') : '#ffffff'}
            />
            <Line
              points={[0, ry + currRowH, tableWidth, ry + currRowH]}
              stroke={resolveThemeColor(el.styles.borderColor) ?? '#e5e7eb'}
              strokeWidth={1}
            />
            {colPositions.map((col) => (
              <Text
                key={`${ri}-${col.key}`}
                x={col.x + 8}
                y={ry + 4}
                width={Math.max(8, col.width - 16)}
                height={currRowH - 8}
                text={getSampleCellValue(col.key, ri, isClubTax, isClubQty, isClubHsn)}
                fontSize={el.styles.fontSize ?? 11}
                fill={resolveThemeColor(el.styles.color) ?? '#111827'}
                verticalAlign="middle"
                wrap="char"
              />
            ))}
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
