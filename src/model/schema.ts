export type ID = string;

export interface ExternalRef {
  provider?: string;
  id?: string;
  url?: string;
}

export interface EraSpan {
  mode: 'timeless' | 'range';
  startEraId?: ID;
  endEraId?: ID | null;
}

export interface Era {
  id: ID;
  name: string;
  subtitle?: string;
  order: number;
  baseMapAssetId?: ID | null;
  externalRef?: ExternalRef;
}

export interface MapAsset {
  id: ID;
  kind: 'base-map' | 'custom-icon';
  name: string;
  mimeType: string;
  dataUrl: string;
  width: number;
  height: number;
}

export interface Layer {
  id: ID;
  name: string;
  order: number;
  visible: boolean;
  locked: boolean;
  opacity: number;
  dmOnly: boolean;
  eraSpan: EraSpan;
  externalRef?: ExternalRef;
}

export type LineEndpoint =
  | { kind: 'icon'; iconId: ID }
  | { kind: 'point'; x: number; y: number };

export interface BaseFeature {
  id: ID;
  layerId: ID;
  name: string;
  notes?: string;
  tags: string[];
  dmOnly?: boolean;
  eraSpanOverride?: EraSpan | null;
  externalRef?: ExternalRef;
}

export type PinStyle = 'badge' | 'circle' | 'shield' | 'bare';

export interface IconFeature extends BaseFeature {
  type: 'icon';
  x: number;
  y: number;
  iconKey: string;
  size: number;
  pinStyle: PinStyle;
  color: string;
  fillColor: string;
  showLabel: boolean;
  labelOffsetY: number;
}

export type StraightLineStyle = 'solid' | 'dashed' | 'dotted' | 'double' | 'glow';

export interface StraightLineFeature extends BaseFeature {
  type: 'straight-line';
  nodes: LineEndpoint[];
  closed: boolean;
  strokeColor: string;
  strokeWidth: number;
  lineStyle: StraightLineStyle;
  arrowEnd?: boolean;
  showDistances: boolean;
  distanceLabelSize: number;
}

export interface RegionFeature extends BaseFeature {
  type: 'region';
  points: Array<{ x: number; y: number }>;
  fillColor: string;
  fillOpacity: number;
  strokeColor: string;
  strokeWidth: number;
  strokeStyle: 'solid' | 'dashed' | 'dotted' | 'none';
  fillStyle?: 'solid' | 'radial-fade';
  showLabel: boolean;
  labelFontSize: number;
  labelColor: string;
  labelOffset?: { x: number; y: number };
}

export type PathLineStyle = 'solid' | 'dashed' | 'dotted' | 'river';

export interface PathFeature extends BaseFeature {
  type: 'path';
  points: Array<{ x: number; y: number }>;
  smooth: boolean;
  strokeColor: string;
  strokeWidth: number;
  lineStyle: PathLineStyle;
}

export type LabelFontFamily = 'display' | 'serif' | 'italic';

export interface LabelFeature extends BaseFeature {
  type: 'label';
  x: number;
  y: number;
  text: string;
  fontSize: number;
  fontFamily: LabelFontFamily;
  color: string;
  haloColor: string;
  letterSpacing: number;
  rotation: number;
  curveAmount: number;
}

export type MapFeature =
  | IconFeature
  | StraightLineFeature
  | RegionFeature
  | PathFeature
  | LabelFeature;

export interface MapProject {
  schemaVersion: 1;
  id: ID;
  name: string;
  updatedAt: string;
  canvas: {
    width: number;
    height: number;
    backgroundColor: string;
    defaultBaseMapAssetId: ID | null;
  };
  scale: {
    pixelsPerUnit: number;
    unit: 'mi' | 'km';
    showScaleBar: boolean;
  };
  grid: {
    type: 'none' | 'square' | 'hex';
    cellSizeUnits: number;
    color: string;
    opacity: number;
  };
  eras: Era[];
  layers: Layer[];
  features: MapFeature[];
  assets: Record<ID, MapAsset>;
}

export function createId(): ID {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createBlankProject(name = 'Untitled Atlas'): MapProject {
  const eraId = createId();
  const regionsLayerId = createId();
  const routesLayerId = createId();
  const iconsLayerId = createId();
  const labelsLayerId = createId();

  return {
    schemaVersion: 1,
    id: createId(),
    name,
    updatedAt: new Date().toISOString(),
    canvas: {
      width: 2000,
      height: 1120,
      backgroundColor: '#EFE5CF',
      defaultBaseMapAssetId: null,
    },
    scale: {
      pixelsPerUnit: 0.45,
      unit: 'mi',
      showScaleBar: true,
    },
    grid: {
      type: 'none',
      cellSizeUnits: 150,
      color: '#5C4A32',
      opacity: 0.25,
    },
    eras: [
      {
        id: eraId,
        name: 'First Age',
        subtitle: 'Founding Era',
        order: 0,
        baseMapAssetId: null,
      },
    ],
    layers: [
      {
        id: regionsLayerId,
        name: 'Political Regions',
        order: 0,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: false,
        eraSpan: { mode: 'timeless' },
      },
      {
        id: routesLayerId,
        name: 'Roads & Straight Lines',
        order: 1,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: false,
        eraSpan: { mode: 'timeless' },
      },
      {
        id: iconsLayerId,
        name: 'Settlements & Landmarks',
        order: 2,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: false,
        eraSpan: { mode: 'timeless' },
      },
      {
        id: labelsLayerId,
        name: 'Atlas Labels',
        order: 3,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: false,
        eraSpan: { mode: 'timeless' },
      },
    ],
    features: [],
    assets: {},
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const VALID_FEATURE_TYPES = new Set([
  'icon',
  'straight-line',
  'region',
  'path',
  'label',
]);

export function validateProjectJson(
  raw: unknown,
): { ok: true; project: MapProject } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'Project file must contain a JSON object.' };
  }
  if (raw.schemaVersion !== 1) {
    return {
      ok: false,
      error: `Unsupported schemaVersion (${String(raw.schemaVersion)}). Expected 1.`,
    };
  }
  if (typeof raw.id !== 'string' || typeof raw.name !== 'string') {
    return { ok: false, error: 'Project is missing a valid id or name.' };
  }
  if (!isPlainObject(raw.canvas) || typeof raw.canvas.width !== 'number' || typeof raw.canvas.height !== 'number') {
    return { ok: false, error: 'Project canvas dimensions are invalid.' };
  }
  if (!isPlainObject(raw.scale) || typeof raw.scale.pixelsPerUnit !== 'number') {
    return { ok: false, error: 'Project scale calibration is invalid.' };
  }
  if (!isPlainObject(raw.grid)) {
    return { ok: false, error: 'Project grid configuration is missing.' };
  }
  if (!Array.isArray(raw.eras)) {
    return { ok: false, error: 'Project eras must be an array.' };
  }
  for (const era of raw.eras) {
    if (!isPlainObject(era) || typeof era.id !== 'string' || typeof era.name !== 'string') {
      return { ok: false, error: 'One or more Eras have an invalid structure.' };
    }
  }
  if (!Array.isArray(raw.layers)) {
    return { ok: false, error: 'Project layers must be an array.' };
  }
  for (const layer of raw.layers) {
    if (!isPlainObject(layer) || typeof layer.id !== 'string' || typeof layer.name !== 'string') {
      return { ok: false, error: 'One or more Layers have an invalid structure.' };
    }
  }
  if (!Array.isArray(raw.features)) {
    return { ok: false, error: 'Project features must be an array.' };
  }
  for (const feature of raw.features) {
    if (
      !isPlainObject(feature) ||
      typeof feature.id !== 'string' ||
      typeof feature.layerId !== 'string' ||
      typeof feature.type !== 'string' ||
      !VALID_FEATURE_TYPES.has(feature.type)
    ) {
      return { ok: false, error: 'One or more Map Features have an invalid type or ID.' };
    }
  }
  if (!isPlainObject(raw.assets)) {
    return { ok: false, error: 'Project assets map is missing.' };
  }

  return { ok: true, project: raw as unknown as MapProject };
}
