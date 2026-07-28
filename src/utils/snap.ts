import type { EditorElement, GuideLine } from '../types';

export interface SnapResult {
  x: number;
  y: number;
  guides: GuideLine[];
}

const SNAP_THRESHOLD = 6;

export function snapPosition(
  moving: Pick<EditorElement, 'x' | 'y' | 'width' | 'height'>,
  others: EditorElement[],
  options: {
    snapToGrid: boolean;
    snapToObjects: boolean;
    gridSize: number;
    pageWidth: number;
    pageHeight: number;
  },
): SnapResult {
  let { x, y } = moving;
  const guides: GuideLine[] = [];

  if (options.snapToGrid) {
    const g = options.gridSize;
    x = Math.round(x / g) * g;
    y = Math.round(y / g) * g;
  }

  if (options.snapToObjects) {
    const movingEdges = {
      left: x,
      right: x + moving.width,
      top: y,
      bottom: y + moving.height,
      centerX: x + moving.width / 2,
      centerY: y + moving.height / 2,
    };

    const pageEdges = [
      { orientation: 'vertical' as const, position: 0 },
      { orientation: 'vertical' as const, position: options.pageWidth / 2 },
      { orientation: 'vertical' as const, position: options.pageWidth },
      { orientation: 'horizontal' as const, position: 0 },
      { orientation: 'horizontal' as const, position: options.pageHeight / 2 },
      { orientation: 'horizontal' as const, position: options.pageHeight },
    ];

    const objectEdges: GuideLine[] = [];
    for (const el of others) {
      objectEdges.push(
        { orientation: 'vertical', position: el.x },
        { orientation: 'vertical', position: el.x + el.width / 2 },
        { orientation: 'vertical', position: el.x + el.width },
        { orientation: 'horizontal', position: el.y },
        { orientation: 'horizontal', position: el.y + el.height / 2 },
        { orientation: 'horizontal', position: el.y + el.height },
      );
    }

    const all = [...pageEdges, ...objectEdges];
    let bestDx = SNAP_THRESHOLD + 1;
    let bestDy = SNAP_THRESHOLD + 1;
    let snapX: number | null = null;
    let snapY: number | null = null;
    let guideX: GuideLine | null = null;
    let guideY: GuideLine | null = null;

    for (const edge of all) {
      if (edge.orientation === 'vertical') {
        for (const [key, val] of Object.entries({
          left: movingEdges.left,
          centerX: movingEdges.centerX,
          right: movingEdges.right,
        })) {
          const dx = Math.abs(val - edge.position);
          if (dx < bestDx) {
            bestDx = dx;
            if (key === 'left') snapX = edge.position;
            else if (key === 'centerX') snapX = edge.position - moving.width / 2;
            else snapX = edge.position - moving.width;
            guideX = edge;
          }
        }
      } else {
        for (const [key, val] of Object.entries({
          top: movingEdges.top,
          centerY: movingEdges.centerY,
          bottom: movingEdges.bottom,
        })) {
          const dy = Math.abs(val - edge.position);
          if (dy < bestDy) {
            bestDy = dy;
            if (key === 'top') snapY = edge.position;
            else if (key === 'centerY') snapY = edge.position - moving.height / 2;
            else snapY = edge.position - moving.height;
            guideY = edge;
          }
        }
      }
    }

    if (snapX !== null && bestDx <= SNAP_THRESHOLD) {
      x = snapX;
      if (guideX) guides.push(guideX);
    }
    if (snapY !== null && bestDy <= SNAP_THRESHOLD) {
      y = snapY;
      if (guideY) guides.push(guideY);
    }
  }

  return { x, y, guides };
}
