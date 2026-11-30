import { describe, expect, it } from 'vitest';
import {
  catmullRomToSvgPath,
  formatDistance,
  generateHexGridPaths,
  generateSquareGridLines,
  getLineSegments,
  resolveLineNodes,
  segmentMidpointAndAngle,
  snapAnglePoint,
} from './geometry';
import type { IconFeature, ID, MapFeature, StraightLineFeature } from './schema';

describe('geometry', () => {
  it('resolves bound icon endpoints live when an icon moves and updates segment distances', () => {
    const iconA: IconFeature = {
      id: 'icon-a',
      layerId: 'l1',
      name: 'Kest',
      tags: [],
      type: 'icon',
      x: 100,
      y: 100,
      iconKey: 'sun-gear',
      size: 34,
      pinStyle: 'circle',
      color: '#231A11',
      fillColor: '#FCF9F2',
      showLabel: false,
      labelOffsetY: 28,
    };

    const iconB: IconFeature = {
      ...iconA,
      id: 'icon-b',
      name: 'Cheo',
      x: 400,
      y: 500,
    };

    const line: StraightLineFeature = {
      id: 'line-1',
      layerId: 'l1',
      name: 'Pact',
      tags: [],
      type: 'straight-line',
      nodes: [
        { kind: 'icon', iconId: 'icon-a' },
        { kind: 'icon', iconId: 'icon-b' },
      ],
      closed: false,
      strokeColor: '#231A11',
      strokeWidth: 3,
      lineStyle: 'dashed',
      showDistances: true,
      distanceLabelSize: 16,
    };

    const byId = new Map<ID, MapFeature>([
      [iconA.id, iconA],
      [iconB.id, iconB],
    ]);

    const resolved1 = resolveLineNodes(line, byId);
    const segs1 = getLineSegments(
      resolved1.map((r) => r.point),
      line.closed,
      0.5,
    );
    expect(segs1).toHaveLength(1);
    expect(segs1[0]?.pixelLength).toBeCloseTo(500, 5);
    expect(segs1[0]?.distanceUnits).toBeCloseTo(1000, 5);
    expect(formatDistance(segs1[0]!.distanceUnits, 'mi')).toBe('1000 mi');

    // Move iconB to (100, 300) -> 200px = 400 mi
    byId.set('icon-b', { ...iconB, x: 100, y: 300 });
    const resolved2 = resolveLineNodes(line, byId);
    const segs2 = getLineSegments(
      resolved2.map((r) => r.point),
      line.closed,
      0.5,
    );
    expect(segs2[0]?.distanceUnits).toBeCloseTo(400, 5);
  });

  it('keeps distance label angles upright between -90 and +90 degrees', () => {
    const { angleDeg } = segmentMidpointAndAngle({ x: 300, y: 200 }, { x: 100, y: 100 });
    expect(angleDeg).toBeGreaterThanOrEqual(-90);
    expect(angleDeg).toBeLessThanOrEqual(90);
  });

  it('supports closed shapes returning N segments for N nodes', () => {
    const hex = [
      { x: 100, y: 0 },
      { x: 200, y: 50 },
      { x: 200, y: 150 },
      { x: 100, y: 200 },
      { x: 0, y: 150 },
      { x: 0, y: 50 },
    ];
    expect(getLineSegments(hex, true, 1)).toHaveLength(6);
    expect(getLineSegments(hex, false, 1)).toHaveLength(5);
  });

  it('snaps angle to 45 degrees when dragging with Shift', () => {
    const snapped = snapAnglePoint({ x: 0, y: 0 }, { x: 100, y: 92 }, 45);
    expect(snapped.x).toBeCloseTo(snapped.y, 5);
  });

  it('generates valid Catmull-Rom curves and grids', () => {
    const d = catmullRomToSvgPath([
      { x: 0, y: 0 },
      { x: 100, y: 50 },
      { x: 200, y: 20 },
    ]);
    expect(d.startsWith('M 0.0 0.0 C ')).toBe(true);
    expect(generateSquareGridLines(400, 300, 100).length).toBe(5);
    expect(generateHexGridPaths(400, 300, 80).length).toBeGreaterThan(10);
  });
});
