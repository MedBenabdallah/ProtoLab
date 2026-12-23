import { DiagramPart, WireConnection } from '../types/diagram';
import { getPartBoundingBox, getPinWithSide, PinSide } from './catalog';

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  id: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface RoutedWire {
  index: number;
  points: Point[];
  pathD: string;
  totalLength: number;
  start: Point;
  end: Point;
}

interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const LANE_STEP = 8;
const OBSTACLE_PADDING = 10;
const CORNER_RADIUS = 6;

function directionVector(side: PinSide): Point {
  switch (side) {
    case 'top':
      return { x: 0, y: -1 };
    case 'bottom':
      return { x: 0, y: 1 };
    case 'left':
      return { x: -1, y: 0 };
    case 'right':
      return { x: 1, y: 0 };
  }
}

function simplifyPoints(pts: Point[]): Point[] {
  if (pts.length <= 2) return pts;
  const deduped: Point[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const prev = deduped[deduped.length - 1];
    if (Math.hypot(pts[i].x - prev.x, pts[i].y - prev.y) > 0.5) {
      deduped.push(pts[i]);
    }
  }
  if (deduped.length <= 2) return deduped;

  const result: Point[] = [deduped[0]];
  for (let i = 1; i < deduped.length - 1; i++) {
    const a = result[result.length - 1];
    const b = deduped[i];
    const c = deduped[i + 1];
    const collinearX = Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5;
    const collinearY = Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5;
    if (!collinearX && !collinearY) {
      result.push(b);
    }
  }
  result.push(deduped[deduped.length - 1]);
  return result;
}

function toSegments(pts: Point[]): Segment[] {
  const segs: Segment[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    segs.push({ x1: pts[i].x, y1: pts[i].y, x2: pts[i + 1].x, y2: pts[i + 1].y });
  }
  return segs;
}

/**
 * Checks whether an axis-aligned segment intersects an obstacle rectangle.
 */
function segmentIntersectsRect(seg: Segment, r: Rect): boolean {
  const minX = Math.min(seg.x1, seg.x2);
  const maxX = Math.max(seg.x1, seg.x2);
  const minY = Math.min(seg.y1, seg.y2);
  const maxY = Math.max(seg.y1, seg.y2);
  return maxX > r.left && minX < r.right && maxY > r.top && minY < r.bottom;
}

/**
 * Computes collinear overlap length and perpendicular crossings against already-routed segments.
 */
function measureWireConflicts(
  segs: Segment[],
  occupied: Segment[]
): { overlapPx: number; crossings: number } {
  let overlapPx = 0;
  let crossings = 0;

  for (const s of segs) {
    const sVert = Math.abs(s.x1 - s.x2) < 0.5;
    const sHoriz = Math.abs(s.y1 - s.y2) < 0.5;
    const sMinX = Math.min(s.x1, s.x2);
    const sMaxX = Math.max(s.x1, s.x2);
    const sMinY = Math.min(s.y1, s.y2);
    const sMaxY = Math.max(s.y1, s.y2);

    for (const o of occupied) {
      const oVert = Math.abs(o.x1 - o.x2) < 0.5;
      const oHoriz = Math.abs(o.y1 - o.y2) < 0.5;
      const oMinX = Math.min(o.x1, o.x2);
      const oMaxX = Math.max(o.x1, o.x2);
      const oMinY = Math.min(o.y1, o.y2);
      const oMaxY = Math.max(o.y1, o.y2);

      if (sVert && oVert && Math.abs(sMinX - oMinX) < 3.5) {
        const ov = Math.min(sMaxY, oMaxY) - Math.max(sMinY, oMinY);
        if (ov > 1) overlapPx += ov;
      } else if (sHoriz && oHoriz && Math.abs(sMinY - oMinY) < 3.5) {
        const ov = Math.min(sMaxX, oMaxX) - Math.max(sMinX, oMinX);
        if (ov > 1) overlapPx += ov;
      } else if (sVert && oHoriz) {
        if (sMinX > oMinX + 1 && sMinX < oMaxX - 1 && oMinY > sMinY + 1 && oMinY < sMaxY - 1) {
          crossings += 1;
        }
      } else if (sHoriz && oVert) {
        if (oMinX > sMinX + 1 && oMinX < sMaxX - 1 && sMinY > oMinY + 1 && sMinY < oMaxY - 1) {
          crossings += 1;
        }
      }
    }
  }

  return { overlapPx, crossings };
}

function polylineLength(pts: Point[]): number {
  let len = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    len += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
  }
  return len;
}

/**
 * Formats an orthogonal polyline as an SVG path with clean rounded corners.
 */
function buildRoundedSvgPath(pts: Point[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  if (pts.length === 2) return `M ${pts[0].x} ${pts[0].y} L ${pts[1].x} ${pts[1].y}`;

  const parts: string[] = [`M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`];

  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];

    const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    const d2 = Math.hypot(next.x - curr.x, next.y - curr.y);
    const r = Math.min(CORNER_RADIUS, d1 * 0.4, d2 * 0.4);

    if (r < 1) {
      parts.push(`L ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`);
      continue;
    }

    const ux1 = (curr.x - prev.x) / d1;
    const uy1 = (curr.y - prev.y) / d1;
    const ux2 = (next.x - curr.x) / d2;
    const uy2 = (next.y - curr.y) / d2;

    const pBeforeX = curr.x - ux1 * r;
    const pBeforeY = curr.y - uy1 * r;
    const pAfterX = curr.x + ux2 * r;
    const pAfterY = curr.y + uy2 * r;

    parts.push(`L ${pBeforeX.toFixed(1)} ${pBeforeY.toFixed(1)}`);
    parts.push(`Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${pAfterX.toFixed(1)} ${pAfterY.toFixed(1)}`);
  }

  const last = pts[pts.length - 1];
  parts.push(`L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`);
  return parts.join(' ');
}

function buildOrthogonalBridge(
  s1: Point,
  s2: Point,
  p1: Point,
  p2: Point,
  side1: PinSide,
  side2: PinSide,
  laneOffset: number,
  obstacles: Rect[],
  occupied: Segment[]
): Point[] {
  const candidates: Point[][] = [];

  const horiz1 = side1 === 'left' || side1 === 'right';
  const horiz2 = side2 === 'left' || side2 === 'right';

  // 1. Direct L-bends (best when pins face each other cleanly)
  candidates.push(simplifyPoints([p1, s1, { x: s2.x, y: s1.y }, s2, p2]));
  candidates.push(simplifyPoints([p1, s1, { x: s1.x, y: s2.y }, s2, p2]));

  // 2. Lane-staggered midX / midY Z-bends so parallel wires separate neatly
  const midXBase = (s1.x + s2.x) / 2;
  const midYBase = (s1.y + s2.y) / 2;
  const offsets = [0, LANE_STEP, -LANE_STEP, LANE_STEP * 2, -LANE_STEP * 2, LANE_STEP * 3, -LANE_STEP * 3, laneOffset];

  for (const off of offsets) {
    const mx = midXBase + off;
    const my = midYBase + off;
    candidates.push(
      simplifyPoints([p1, s1, { x: mx, y: s1.y }, { x: mx, y: s2.y }, s2, p2])
    );
    candidates.push(
      simplifyPoints([p1, s1, { x: s1.x, y: my }, { x: s2.x, y: my }, s2, p2])
    );
  }

  // 3. Perimeter bypass lanes around any obstacle bounding boxes between s1 and s2
  const minSpanX = Math.min(s1.x, s2.x);
  const maxSpanX = Math.max(s1.x, s2.x);
  const minSpanY = Math.min(s1.y, s2.y);
  const maxSpanY = Math.max(s1.y, s2.y);

  const relevantObstacles = obstacles.filter(
    (r) => r.right > minSpanX - 20 && r.left < maxSpanX + 20 && r.bottom > minSpanY - 20 && r.top < maxSpanY + 20
  );

  for (const obs of relevantObstacles) {
    const stepShift = (Math.abs(laneOffset) % 40) + 6;
    const yAbove = obs.top - stepShift;
    const yBelow = obs.bottom + stepShift;
    const xLeft = obs.left - stepShift;
    const xRight = obs.right + stepShift;

    candidates.push(
      simplifyPoints([p1, s1, { x: s1.x, y: yAbove }, { x: s2.x, y: yAbove }, s2, p2]),
      simplifyPoints([p1, s1, { x: s1.x, y: yBelow }, { x: s2.x, y: yBelow }, s2, p2]),
      simplifyPoints([p1, s1, { x: xLeft, y: s1.y }, { x: xLeft, y: s2.y }, s2, p2]),
      simplifyPoints([p1, s1, { x: xRight, y: s1.y }, { x: xRight, y: s2.y }, s2, p2])
    );

    if (horiz1 || horiz2) {
      candidates.push(
        simplifyPoints([
          p1,
          s1,
          { x: xLeft, y: s1.y },
          { x: xLeft, y: yAbove },
          { x: s2.x, y: yAbove },
          s2,
          p2
        ]),
        simplifyPoints([
          p1,
          s1,
          { x: xRight, y: s1.y },
          { x: xRight, y: yBelow },
          { x: s2.x, y: yBelow },
          s2,
          p2
        ])
      );
    }
  }

  let bestPts = candidates[0];
  let bestScore = Number.POSITIVE_INFINITY;

  for (const pts of candidates) {
    const segs = toSegments(pts);
    // Ignore the short terminal pin-exit stub when counting obstacle hits (pins start at edge of component)
    const interiorSegs = segs.length > 2 ? segs.slice(1, -1) : segs;

    let obstacleHits = 0;
    for (const seg of interiorSegs) {
      for (const obs of obstacles) {
        if (segmentIntersectsRect(seg, obs)) {
          obstacleHits += 1;
        }
      }
    }

    const { overlapPx, crossings } = measureWireConflicts(segs, occupied);
    const len = polylineLength(pts);
    const bends = Math.max(0, pts.length - 2);

    const score =
      obstacleHits * 25000 +
      overlapPx * 45 +
      crossings * 40 +
      bends * 16 +
      len;

    if (score < bestScore) {
      bestScore = score;
      bestPts = pts;
    }
  }

  return bestPts;
}

/**
 * Routes a single connection cleanly using existing obstacles & occupied wire segments.
 */
export function routeSingleWire(
  fromEndpoint: string,
  toEndpoint: string,
  parts: DiagramPart[],
  wireIndex: number = 0,
  occupied: Segment[] = []
): RoutedWire | null {
  const partsMap = new Map<string, DiagramPart>();
  parts.forEach((p) => partsMap.set(p.id, p));

  const [fromId, fromPin] = fromEndpoint.split(':');
  const [toId, toPin] = toEndpoint.split(':');
  const srcPart = partsMap.get(fromId);
  const dstPart = partsMap.get(toId);
  if (!srcPart || !dstPart) return null;

  const p1Info = getPinWithSide(srcPart.type, fromPin, srcPart.top, srcPart.left, srcPart.rotate || 0, srcPart.id);
  const p2Info = getPinWithSide(dstPart.type, toPin, dstPart.top, dstPart.left, dstPart.rotate || 0, dstPart.id);

  // Build inflated component obstacles (excluding parts slightly less aggressively on pin edges)
  const obstacles: Rect[] = parts.map((part) => {
    const b = getPartBoundingBox(part);
    return {
      id: part.id,
      left: b.left - OBSTACLE_PADDING,
      top: b.top - OBSTACLE_PADDING,
      right: b.left + b.width + OBSTACLE_PADDING,
      bottom: b.top + b.height + OBSTACLE_PADDING
    };
  });

  // Assign deterministic staggered exit stub length >= OBSTACLE_PADDING + 12 so s1/s2 always clear own part inflation
  const laneSlot = ((wireIndex % 7) - 3) * LANE_STEP;
  const stub1Len = OBSTACLE_PADDING + 12 + (wireIndex % 5) * 6;
  const stub2Len = OBSTACLE_PADDING + 12 + ((wireIndex + 2) % 5) * 6;

  const d1 = directionVector(p1Info.side);
  const d2 = directionVector(p2Info.side);

  const s1: Point = {
    x: p1Info.x + d1.x * stub1Len,
    y: p1Info.y + d1.y * stub1Len
  };
  const s2: Point = {
    x: p2Info.x + d2.x * stub2Len,
    y: p2Info.y + d2.y * stub2Len
  };

  const points = buildOrthogonalBridge(
    s1,
    s2,
    { x: p1Info.x, y: p1Info.y },
    { x: p2Info.x, y: p2Info.y },
    p1Info.side,
    p2Info.side,
    laneSlot,
    obstacles,
    occupied
  );

  // Register routed segments so subsequent wires route into adjacent lanes
  for (const seg of toSegments(points)) {
    occupied.push(seg);
  }

  return {
    index: wireIndex,
    points,
    pathD: buildRoundedSvgPath(points),
    totalLength: Math.max(1, polylineLength(points)),
    start: { x: p1Info.x, y: p1Info.y },
    end: { x: p2Info.x, y: p2Info.y }
  };
}

/**
 * Routes all connections sequentially so parallel wires automatically separate into clean lanes
 * and dodge component bounding boxes.
 */
export function routeAllWires(
  parts: DiagramPart[],
  connections: WireConnection[]
): (RoutedWire | null)[] {
  const occupied: Segment[] = [];
  return connections.map(([from, to], idx) =>
    routeSingleWire(from, to, parts, idx, occupied)
  );
}
