import type { IconFeature, ID, LineEndpoint, MapFeature, StraightLineFeature } from './schema';

export interface Point {
  x: number;
  y: number;
}

export interface ResolvedNode {
  point: Point;
  endpoint: LineEndpoint;
  boundIcon: IconFeature | null;
}

export interface LineSegment {
  a: Point;
  b: Point;
  pixelLength: number;
  distanceUnits: number;
  midpoint: Point;
  angleDeg: number;
}

export function distanceBetween(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function resolveLineNodes(
  line: StraightLineFeature,
  featuresById: Map<ID, MapFeature>,
): ResolvedNode[] {
  const resolved: ResolvedNode[] = [];
  for (const endpoint of line.nodes) {
    if (endpoint.kind === 'point') {
      resolved.push({
        point: { x: endpoint.x, y: endpoint.y },
        endpoint,
        boundIcon: null,
      });
    } else {
      const target = featuresById.get(endpoint.iconId);
      if (target && target.type === 'icon') {
        resolved.push({
          point: { x: target.x, y: target.y },
          endpoint,
          boundIcon: target,
        });
      }
    }
  }
  return resolved;
}

export function segmentMidpointAndAngle(a: Point, b: Point): {
  midpoint: Point;
  angleDeg: number;
} {
  const midpoint = {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  };
  let angleDeg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  if (angleDeg > 90) {
    angleDeg -= 180;
  } else if (angleDeg < -90) {
    angleDeg += 180;
  }
  return { midpoint, angleDeg };
}

export function getLineSegments(
  points: Point[],
  closed: boolean,
  pixelsPerUnit: number,
): LineSegment[] {
  if (points.length < 2) {
    return [];
  }
  const safePixelsPerUnit = pixelsPerUnit > 0 ? pixelsPerUnit : 1;
  const segments: LineSegment[] = [];
  const count = closed ? points.length : points.length - 1;

  for (let i = 0; i < count; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    if (!a || !b) continue;
    const pixelLength = distanceBetween(a, b);
    const distanceUnits = pixelLength / safePixelsPerUnit;
    const { midpoint, angleDeg } = segmentMidpointAndAngle(a, b);
    segments.push({
      a,
      b,
      pixelLength,
      distanceUnits,
      midpoint,
      angleDeg,
    });
  }

  return segments;
}

export function formatDistance(units: number, unit: 'mi' | 'km'): string {
  const rounded = units >= 100 ? Math.round(units) : Math.round(units * 10) / 10;
  return `${rounded} ${unit}`;
}

export function snapAnglePoint(origin: Point, target: Point, stepDeg = 15): Point {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const len = Math.hypot(dx, dy);
  if (len === 0) return target;
  const angle = Math.atan2(dy, dx);
  const stepRad = (stepDeg * Math.PI) / 180;
  const snappedAngle = Math.round(angle / stepRad) * stepRad;
  return {
    x: origin.x + Math.cos(snappedAngle) * len,
    y: origin.y + Math.sin(snappedAngle) * len,
  };
}

export function polygonCentroid(points: Point[]): Point {
  if (points.length === 0) return { x: 0, y: 0 };
  let sumX = 0;
  let sumY = 0;
  for (const p of points) {
    sumX += p.x;
    sumY += p.y;
  }
  return { x: sumX / points.length, y: sumY / points.length };
}

/**
 * Converts a list of waypoints into a smooth Catmull-Rom cubic Bezier SVG path.
 */
export function catmullRomToSvgPath(points: Point[], closed = false): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p0 = points[0]!;
    return `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)}`;
  }
  if (points.length === 2) {
    const p0 = points[0]!;
    const p1 = points[1]!;
    return `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }

  const pts = closed ? [...points, points[0]!, points[1]!] : points;
  const d: string[] = [`M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`];
  const limit = closed ? points.length : points.length - 1;

  for (let i = 0; i < limit; i += 1) {
    const p0 = i === 0 ? (closed ? points[points.length - 1]! : pts[0]!) : pts[i - 1]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 =
      i + 2 < pts.length
        ? pts[i + 2]!
        : closed
          ? pts[(i + 2) % points.length]!
          : pts[pts.length - 1]!;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d.push(
      `C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
    );
  }

  if (closed) {
    d.push('Z');
  }
  return d.join(' ');
}

export function pointsToPolygonPath(points: Point[], closed: boolean): string {
  if (points.length === 0) return '';
  const cmds = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  if (closed) cmds.push('Z');
  return cmds.join(' ');
}

export function arcTextPathD(
  textLengthEstimate: number,
  curveAmount: number,
): string {
  const halfSpan = Math.max(160, textLengthEstimate * 0.75);
  const controlY = -curveAmount * 1.4;
  return `M ${-halfSpan} 0 Q 0 ${controlY.toFixed(1)} ${halfSpan} 0`;
}

export interface GridSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function generateSquareGridLines(
  width: number,
  height: number,
  cellSizePx: number,
): GridSegment[] {
  const step = Math.max(16, cellSizePx);
  const lines: GridSegment[] = [];
  for (let x = step; x < width; x += step) {
    lines.push({ x1: x, y1: 0, x2: x, y2: height });
  }
  for (let y = step; y < height; y += step) {
    lines.push({ x1: 0, y1: y, x2: width, y2: y });
  }
  return lines;
}

/**
 * Generates flat-topped hex grid path strings across the canvas.
 */
export function generateHexGridPaths(
  width: number,
  height: number,
  cellSizePx: number,
): string[] {
  const hexWidth = Math.max(24, cellSizePx);
  const r = hexWidth / 2;
  const hexHeight = Math.sqrt(3) * r;
  const horizStep = r * 1.5;
  const paths: string[] = [];

  for (let col = -1; col * horizStep <= width + r; col += 1) {
    const cx = col * horizStep;
    const yOffset = Math.abs(col) % 2 === 1 ? hexHeight / 2 : 0;

    for (let row = -1; row * hexHeight <= height + hexHeight; row += 1) {
      const cy = row * hexHeight + yOffset;
      const verts: string[] = [];
      for (let i = 0; i < 6; i += 1) {
        const angle = (Math.PI / 3) * i;
        const vx = cx + r * Math.cos(angle);
        const vy = cy + r * Math.sin(angle);
        verts.push(`${i === 0 ? 'M' : 'L'} ${vx.toFixed(1)} ${vy.toFixed(1)}`);
      }
      verts.push('Z');
      paths.push(verts.join(' '));
    }
  }

  return paths;
}
