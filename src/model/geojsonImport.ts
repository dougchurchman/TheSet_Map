import {
  createId,
  type IconFeature,
  type ID,
  type PathFeature,
  type RegionFeature,
} from './schema';

export interface GeoJsonImportOptions {
  layerId: ID;
  canvasWidth: number;
  canvasHeight: number;
  flipY: boolean;
  paddingPx?: number;
}

export interface GeoJsonImportResult {
  regions: RegionFeature[];
  paths: PathFeature[];
  icons: IconFeature[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

interface RawGeoJsonFeature {
  type?: string;
  properties?: Record<string, unknown>;
  geometry?: {
    type?: string;
    coordinates?: unknown;
  };
}

const REGION_PALETTE = [
  '#D4846A',
  '#7FB18B',
  '#E0BE6F',
  '#89B4C4',
  '#B698C8',
  '#C89E74',
];

function collectCoords(coords: unknown, out: Array<[number, number]>): void {
  if (!Array.isArray(coords) || coords.length === 0) return;
  if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    out.push([coords[0], coords[1]]);
    return;
  }
  for (const child of coords) {
    collectCoords(child, out);
  }
}

function getFeatureName(props: Record<string, unknown> | undefined, fallback: string): string {
  if (!props) return fallback;
  const candidate =
    props.name ??
    props.Name ??
    props.title ??
    props.burg ??
    props.state ??
    props.label;
  if (typeof candidate === 'string' && candidate.trim().length > 0) {
    return candidate.trim();
  }
  return fallback;
}

function getStringProp(
  props: Record<string, unknown> | undefined,
  keys: string[],
): string | undefined {
  if (!props) return undefined;
  for (const k of keys) {
    const val = props[k];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return undefined;
}

export function parseAzgaarGeoJson(
  rawText: string,
  options: GeoJsonImportOptions,
): GeoJsonImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Selected file is not valid JSON.');
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    (parsed as { type?: unknown }).type !== 'FeatureCollection' ||
    !Array.isArray((parsed as { features?: unknown }).features)
  ) {
    throw new Error('GeoJSON must be a FeatureCollection with a features array.');
  }

  const rawFeatures = (parsed as { features: RawGeoJsonFeature[] }).features;
  const allCoords: Array<[number, number]> = [];
  for (const feat of rawFeatures) {
    if (feat?.geometry?.coordinates) {
      collectCoords(feat.geometry.coordinates, allCoords);
    }
  }

  if (allCoords.length === 0) {
    throw new Error('No geometry coordinates were found in the GeoJSON file.');
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of allCoords) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const padding = options.paddingPx ?? 48;
  const availW = Math.max(100, options.canvasWidth - padding * 2);
  const availH = Math.max(100, options.canvasHeight - padding * 2);
  const spanX = Math.max(1e-6, maxX - minX);
  const spanY = Math.max(1e-6, maxY - minY);
  const scale = Math.min(availW / spanX, availH / spanY);

  const offsetX = padding + (availW - spanX * scale) / 2;
  const offsetY = padding + (availH - spanY * scale) / 2;

  const project = (x: number, y: number): { x: number; y: number } => {
    const px = offsetX + (x - minX) * scale;
    const py = options.flipY
      ? options.canvasHeight - (offsetY + (y - minY) * scale)
      : offsetY + (y - minY) * scale;
    return {
      x: Math.round(px * 10) / 10,
      y: Math.round(py * 10) / 10,
    };
  };

  const regions: RegionFeature[] = [];
  const paths: PathFeature[] = [];
  const icons: IconFeature[] = [];

  const toRingPoints = (ring: unknown): Array<{ x: number; y: number }> => {
    if (!Array.isArray(ring)) return [];
    const pts: Array<{ x: number; y: number }> = [];
    for (const item of ring) {
      if (Array.isArray(item) && typeof item[0] === 'number' && typeof item[1] === 'number') {
        pts.push(project(item[0], item[1]));
      }
    }
    if (
      pts.length >= 3 &&
      pts[0]!.x === pts[pts.length - 1]!.x &&
      pts[0]!.y === pts[pts.length - 1]!.y
    ) {
      pts.pop();
    }
    return pts;
  };

  let colorIdx = 0;

  for (const feat of rawFeatures) {
    const geom = feat?.geometry;
    if (!geom || !geom.type || !geom.coordinates) continue;
    const props = feat.properties;

    if (geom.type === 'Polygon' && Array.isArray(geom.coordinates)) {
      const outer = toRingPoints(geom.coordinates[0]);
      if (outer.length >= 3) {
        const fill =
          getStringProp(props, ['color', 'fill', 'fillColor']) ??
          REGION_PALETTE[colorIdx++ % REGION_PALETTE.length]!;
        regions.push({
          id: createId(),
          layerId: options.layerId,
          name: getFeatureName(props, `Region ${regions.length + 1}`),
          tags: ['geojson'],
          type: 'region',
          points: outer,
          fillColor: fill,
          fillOpacity: 0.36,
          strokeColor: '#3B2C1D',
          strokeWidth: 2,
          strokeStyle: 'solid',
          showLabel: true,
          labelFontSize: 28,
          labelColor: '#231A11',
        });
      }
    } else if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
      const baseName = getFeatureName(props, `Region ${regions.length + 1}`);
      const fill =
        getStringProp(props, ['color', 'fill', 'fillColor']) ??
        REGION_PALETTE[colorIdx++ % REGION_PALETTE.length]!;
      geom.coordinates.forEach((poly, idx) => {
        if (!Array.isArray(poly)) return;
        const outer = toRingPoints(poly[0]);
        if (outer.length >= 3) {
          regions.push({
            id: createId(),
            layerId: options.layerId,
            name: idx === 0 ? baseName : `${baseName} (${idx + 1})`,
            tags: ['geojson'],
            type: 'region',
            points: outer,
            fillColor: fill,
            fillOpacity: 0.36,
            strokeColor: '#3B2C1D',
            strokeWidth: 2,
            strokeStyle: 'solid',
            showLabel: idx === 0,
            labelFontSize: 28,
            labelColor: '#231A11',
          });
        }
      });
    } else if (geom.type === 'LineString' && Array.isArray(geom.coordinates)) {
      const pts = toRingPoints(geom.coordinates);
      if (pts.length >= 2) {
        const typeStr = (getStringProp(props, ['type', 'group']) ?? '').toLowerCase();
        const isRiver = typeStr.includes('river');
        paths.push({
          id: createId(),
          layerId: options.layerId,
          name: getFeatureName(props, `Path ${paths.length + 1}`),
          tags: ['geojson'],
          type: 'path',
          points: pts,
          smooth: true,
          strokeColor: isRiver ? '#4A7C8C' : '#6A4E33',
          strokeWidth: isRiver ? 3.5 : 2.5,
          lineStyle: isRiver ? 'river' : typeStr.includes('sea') ? 'dotted' : 'dashed',
        });
      }
    } else if (geom.type === 'MultiLineString' && Array.isArray(geom.coordinates)) {
      const baseName = getFeatureName(props, `Path ${paths.length + 1}`);
      geom.coordinates.forEach((lineCoords, idx) => {
        const pts = toRingPoints(lineCoords);
        if (pts.length >= 2) {
          paths.push({
            id: createId(),
            layerId: options.layerId,
            name: idx === 0 ? baseName : `${baseName} (${idx + 1})`,
            tags: ['geojson'],
            type: 'path',
            points: pts,
            smooth: true,
            strokeColor: '#6A4E33',
            strokeWidth: 2.5,
            lineStyle: 'dashed',
          });
        }
      });
    } else if (
      geom.type === 'Point' &&
      Array.isArray(geom.coordinates) &&
      typeof geom.coordinates[0] === 'number' &&
      typeof geom.coordinates[1] === 'number'
    ) {
      const pt = project(geom.coordinates[0], geom.coordinates[1]);
      const isCapital = Boolean(props?.capital);
      icons.push({
        id: createId(),
        layerId: options.layerId,
        name: getFeatureName(props, `Marker ${icons.length + 1}`),
        tags: ['geojson'],
        type: 'icon',
        x: pt.x,
        y: pt.y,
        iconKey: isCapital ? 'capital' : 'town',
        size: isCapital ? 34 : 26,
        pinStyle: 'circle',
        color: '#231A11',
        fillColor: '#FCF9F2',
        showLabel: true,
        labelOffsetY: 26,
      });
    }
  }

  return {
    regions,
    paths,
    icons,
    bounds: { minX, minY, maxX, maxY },
  };
}
