import { describe, expect, it } from 'vitest';
import { parseAzgaarGeoJson } from './geojsonImport';

describe('geojsonImport', () => {
  it('imports Polygon, LineString, and Point features from an Azgaar-style FeatureCollection', () => {
    const sample = JSON.stringify({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: 'Stasia', color: '#E8A889' },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [0, 0],
                [10, 0],
                [10, 10],
                [0, 10],
                [0, 0],
              ],
            ],
          },
        },
        {
          type: 'Feature',
          properties: { name: 'Auv River', type: 'river' },
          geometry: {
            type: 'LineString',
            coordinates: [
              [2, 8],
              [5, 5],
              [8, 2],
            ],
          },
        },
        {
          type: 'Feature',
          properties: { name: 'Kest', capital: 1 },
          geometry: {
            type: 'Point',
            coordinates: [5, 9],
          },
        },
      ],
    });

    const result = parseAzgaarGeoJson(sample, {
      layerId: 'layer-import',
      canvasWidth: 2000,
      canvasHeight: 1120,
      flipY: true,
    });

    expect(result.regions).toHaveLength(1);
    expect(result.regions[0]?.name).toBe('Stasia');
    expect(result.regions[0]?.fillColor).toBe('#E8A889');
    expect(result.regions[0]?.points).toHaveLength(4);

    expect(result.paths).toHaveLength(1);
    expect(result.paths[0]?.lineStyle).toBe('river');

    expect(result.icons).toHaveLength(1);
    expect(result.icons[0]?.iconKey).toBe('capital');
    expect(result.icons[0]!.x).toBeGreaterThan(400);
    expect(result.icons[0]!.y).toBeLessThan(300);
  });

  it('throws clear errors on invalid GeoJSON payloads', () => {
    expect(() =>
      parseAzgaarGeoJson('not json', {
        layerId: 'l1',
        canvasWidth: 1000,
        canvasHeight: 1000,
        flipY: true,
      }),
    ).toThrow(/not valid JSON/i);

    expect(() =>
      parseAzgaarGeoJson(JSON.stringify({ type: 'FeatureCollection', features: [] }), {
        layerId: 'l1',
        canvasWidth: 1000,
        canvasHeight: 1000,
        flipY: true,
      }),
    ).toThrow(/No geometry coordinates/i);
  });
});
