import { Group, Rect, Text, Line, Ellipse, Image as KonvaImage } from 'react-konva';
import type { DemoLength, EditorElement } from '../../types';
import sampleData from '../../data/sample-data.json';
import { DUMMY_DATASETS, resolveDummyPath } from '../../data/dummy-data';
import { getElementAutoHeight } from '../../utils/autoHeight';
import { TableCanvasElement } from './TableCanvasElement';
import { getPermanentPreviewUrl, isPermanentMedia } from '../../utils/media';
import { useHtmlImage } from '../../utils/media';

function resolvePreviewValue(
  placeholder?: string,
  label?: string,
  demoMode?: DemoLength | null,
): string {
  if (!placeholder) return label ?? '';
  const path = placeholder.replace(/[{}]/g, '').trim();
  if (demoMode) {
    const value = resolveDummyPath(path, DUMMY_DATASETS[demoMode]);
    return typeof value === 'string' || typeof value === 'number' ? String(value) : (label ?? path);
  }
  const parts = path.split('.');
  let cur: unknown = sampleData;
  for (const p of parts) {
    if (cur && typeof cur === 'object' && p in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return label ?? placeholder;
    }
  }
  if (typeof cur === 'string' || typeof cur === 'number') return String(cur);
  return label ?? placeholder;
}

interface Props {
  element: EditorElement;
  previewMode: boolean;
  isSelected: boolean;
  onSelect: (e: { id: string; shiftKey: boolean }) => void;
  onChange: (changes: Partial<EditorElement>, skipHistory?: boolean) => void;
  onDragEnd: () => void;
  onColumnResizeActive?: (active: boolean) => void;
  /** Focused-section editing: fade elements outside the active section. */
  dimmed?: boolean;
  /** Dummy-data length used for content previews. */
  demoMode?: DemoLength | null;
}

function MediaPlaceholder({
  el,
  isSelected,
  common,
}: {
  el: EditorElement;
  isSelected: boolean;
  common: Record<string, unknown>;
}) {
  const previewUrl = getPermanentPreviewUrl(el);
  const image = useHtmlImage(previewUrl);
  const permanent = isPermanentMedia(el);

  const label =
    el.type === 'logo'
      ? 'LOGO'
      : el.type === 'qrCode'
        ? 'QR CODE'
        : el.type === 'barcode'
          ? 'BARCODE'
          : el.type === 'signature'
            ? 'Signature'
            : (el.label ?? 'IMAGE');

  return (
    <Group {...common}>
      <Rect
        width={el.width}
        height={el.height}
        fill={el.styles.fill ?? '#f3f4f6'}
        stroke={isSelected ? '#3b82f6' : (el.styles.stroke ?? '#d1d5db')}
        strokeWidth={el.styles.strokeWidth ?? 1}
        cornerRadius={el.styles.borderRadius ?? (el.type === 'signature' ? 2 : 4)}
        dash={permanent || el.type === 'signature' ? undefined : [6, 4]}
      />
      {permanent && image ? (
        <KonvaImage
          image={image}
          width={el.width}
          height={el.height}
          listening={false}
        />
      ) : (
        <Text
          text={
            permanent
              ? el.mediaType === 'svg'
                ? 'SVG'
                : 'IMAGE'
              : label
          }
          width={el.width}
          height={el.height}
          align="center"
          verticalAlign="middle"
          fontSize={el.type === 'signature' ? 12 : 14}
          fontStyle="bold"
          fill={el.styles.color ?? '#6b7280'}
          listening={false}
        />
      )}
      {el.type === 'signature' && !image && (
        <Line
          points={[10, el.height - 8, el.width - 10, el.height - 8]}
          stroke={el.styles.stroke ?? '#9ca3af'}
          strokeWidth={1}
          listening={false}
        />
      )}
      {permanent && (
        <Text
          text="FIXED"
          x={4}
          y={4}
          fontSize={9}
          fontStyle="bold"
          fill="#0f766e"
          listening={false}
        />
      )}
    </Group>
  );
}

export function CanvasElement({
  element: el,
  previewMode,
  isSelected,
  onSelect,
  onChange,
  onDragEnd,
  onColumnResizeActive,
  dimmed = false,
  demoMode = null,
}: Props) {
  if (!el.visible) return null;

  const showContent = previewMode || !!demoMode;
  const displayLabel = showContent
    ? resolvePreviewValue(el.placeholder, el.label ?? el.content, demoMode)
    : (el.label ?? el.content ?? el.type.toUpperCase());
  const renderedHeight = getElementAutoHeight(el, displayLabel);

  if (el.type === 'table') {
    return (
      <TableCanvasElement
        element={el}
        isSelected={isSelected}
        onSelect={onSelect}
        onChange={onChange}
        onDragEnd={onDragEnd}
        onColumnResizeActive={onColumnResizeActive}
        dimmed={dimmed}
        demoMode={demoMode}
      />
    );
  }

  const opacity = (el.styles.opacity ?? 1) * (dimmed ? 0.32 : 1);

  const handleTransformEnd = (e: { target: import('konva/lib/Node').Node }) => {
    const node = e.target;
    const scaleX = node.scaleX();
    const scaleY = node.scaleY();
    node.scaleX(1);
    node.scaleY(1);
    onChange({
      x: node.x(),
      y: node.y(),
      width: Math.max(10, (node.width() || el.width) * scaleX),
      height: Math.max(4, (node.height() || renderedHeight) * scaleY),
      rotation: node.rotation(),
    });
  };

  const common = {
    id: el.id,
    name: el.type,
    x: el.x,
    y: el.y,
    width: el.width,
    height: renderedHeight,
    rotation: el.rotation,
    opacity,
    draggable: !el.locked && !dimmed,
    onClick: (e: { evt: MouseEvent; cancelBubble: boolean }) => {
      e.cancelBubble = true;
      onSelect({ id: el.id, shiftKey: e.evt.shiftKey });
    },
    onTap: () => onSelect({ id: el.id, shiftKey: false }),
    onDragMove: (e: { target: { x: () => number; y: () => number } }) => {
      onChange({ x: e.target.x(), y: e.target.y() }, true);
    },
    onDragEnd: (e: { target: { x: () => number; y: () => number } }) => {
      onChange({ x: e.target.x(), y: e.target.y() }, false);
      onDragEnd();
    },
    onTransformEnd: handleTransformEnd,
  };

  switch (el.type) {
    case 'logo':
    case 'qrCode':
    case 'barcode':
    case 'image':
    case 'signature':
      return <MediaPlaceholder el={el} isSelected={isSelected} common={common} />;

    case 'rectangle':
      return (
        <Rect
          {...common}
          fill={el.styles.fill ?? '#e5e7eb'}
          stroke={isSelected ? '#3b82f6' : (el.styles.stroke ?? '#9ca3af')}
          strokeWidth={el.styles.strokeWidth ?? 1}
          cornerRadius={el.styles.borderRadius ?? 0}
        />
      );

    case 'circle':
      return (
        <Ellipse
          id={el.id}
          x={el.x + el.width / 2}
          y={el.y + el.height / 2}
          radiusX={el.width / 2}
          radiusY={el.height / 2}
          rotation={el.rotation}
          opacity={opacity}
          fill={el.styles.fill ?? '#e5e7eb'}
          stroke={isSelected ? '#3b82f6' : (el.styles.stroke ?? '#9ca3af')}
          strokeWidth={el.styles.strokeWidth ?? 1}
          draggable={!el.locked && !dimmed}
          onClick={(e) => {
            e.cancelBubble = true;
            onSelect({ id: el.id, shiftKey: e.evt.shiftKey });
          }}
          onDragMove={(e) => {
            onChange({ x: e.target.x() - el.width / 2, y: e.target.y() - el.height / 2 }, true);
          }}
          onDragEnd={(e) => {
            onChange({ x: e.target.x() - el.width / 2, y: e.target.y() - el.height / 2 });
            onDragEnd();
          }}
          onTransformEnd={(e) => {
            const node = e.target;
            const scaleX = node.scaleX();
            const scaleY = node.scaleY();
            node.scaleX(1);
            node.scaleY(1);
            const newW = Math.max(10, el.width * scaleX);
            const newH = Math.max(10, el.height * scaleY);
            onChange({
              x: node.x() - newW / 2,
              y: node.y() - newH / 2,
              width: newW,
              height: newH,
              rotation: node.rotation(),
            });
          }}
        />
      );

    case 'line':
    case 'divider':
      return (
        <Group {...common}>
          <Rect
            width={el.width}
            height={Math.max(el.height, 12)}
            fill="rgba(0,0,0,0.001)"
          />
          <Line
            points={[0, el.height / 2, el.width, el.height / 2]}
            stroke={el.styles.stroke ?? '#9ca3af'}
            strokeWidth={el.styles.strokeWidth ?? (el.type === 'divider' ? 1 : 2)}
            listening={false}
          />
        </Group>
      );

    case 'text':
    case 'richText':
    case 'header':
    case 'footer':
    case 'variable':
    default:
      return (
        <Group {...common}>
          <Rect
            width={el.width}
            height={Math.max(renderedHeight, 20)}
            fill={isSelected ? 'rgba(59,130,246,0.08)' : 'rgba(0,0,0,0.001)'}
            stroke={isSelected ? '#3b82f6' : undefined}
            strokeWidth={isSelected ? 1 : 0}
          />
          <Text
            text={String(displayLabel ?? '')}
            width={el.width}
            height={renderedHeight}
            fontFamily={el.styles.fontFamily?.split(',')[0] ?? 'Arial'}
            fontSize={el.styles.fontSize ?? 14}
            fontStyle={`${el.styles.fontStyle === 'italic' ? 'italic' : 'normal'} ${
              el.styles.fontWeight === '700' || el.styles.fontWeight === 'bold' ? 'bold' : 'normal'
            }`}
            textDecoration={el.styles.textDecoration}
            fill={el.styles.color ?? '#111827'}
            align={el.styles.align ?? 'left'}
            verticalAlign="middle"
            letterSpacing={el.styles.letterSpacing ?? 0}
            lineHeight={el.styles.lineHeight ?? 1.2}
            listening={false}
          />
        </Group>
      );
  }
}
