import cleanBaseMapUrl from '../assets/clean-base-map.jpg?inline';
import { createId, type MapProject } from './schema';

export const CLEAN_MAP_WIDTH = 1376;
export const CLEAN_MAP_HEIGHT = 768;
export const CLEAN_MAP_PIXELS_PER_MILE = 0.21;

export function createCleanStarterProject(name = 'TheSet Atlas'): MapProject {
  const projectId = createId();
  const baseMapId = createId();

  const era1Id = createId();
  const era2Id = createId();
  const era3Id = createId();

  const layerRegionsId = createId();
  const layerLinesId = createId();
  const layerIconsId = createId();
  const layerLabelsId = createId();
  const layerSecretsId = createId();

  return {
    schemaVersion: 1,
    id: projectId,
    name,
    updatedAt: new Date().toISOString(),
    canvas: {
      width: CLEAN_MAP_WIDTH,
      height: CLEAN_MAP_HEIGHT,
      backgroundColor: '#75857F',
      defaultBaseMapAssetId: baseMapId,
    },
    scale: {
      pixelsPerUnit: CLEAN_MAP_PIXELS_PER_MILE,
      unit: 'mi',
      showScaleBar: true,
    },
    grid: {
      type: 'none',
      cellSizeUnits: 250,
      color: '#1C1B1A',
      opacity: 0.18,
    },
    eras: [
      {
        id: era1Id,
        name: 'First Age',
        subtitle: 'Early Era',
        order: 0,
        baseMapAssetId: null,
      },
      {
        id: era2Id,
        name: 'Second Age',
        subtitle: 'Middle Era',
        order: 1,
        baseMapAssetId: null,
      },
      {
        id: era3Id,
        name: 'Present Day',
        subtitle: 'Current Era',
        order: 2,
        baseMapAssetId: null,
      },
    ],
    layers: [
      {
        id: layerRegionsId,
        name: 'Political Regions',
        order: 0,
        visible: true,
        locked: false,
        opacity: 0.85,
        dmOnly: false,
        eraSpan: { mode: 'timeless' },
      },
      {
        id: layerLinesId,
        name: 'Straight Lines & Routes',
        order: 1,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: false,
        eraSpan: { mode: 'timeless' },
      },
      {
        id: layerIconsId,
        name: 'Icons & Markers',
        order: 2,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: false,
        eraSpan: { mode: 'timeless' },
      },
      {
        id: layerLabelsId,
        name: 'Map Labels',
        order: 3,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: false,
        eraSpan: { mode: 'timeless' },
      },
      {
        id: layerSecretsId,
        name: 'DM Secrets',
        order: 4,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: true,
        eraSpan: { mode: 'timeless' },
      },
    ],
    features: [],
    assets: {
      [baseMapId]: {
        id: baseMapId,
        kind: 'base-map',
        name: 'Clean World Base Map',
        mimeType: 'image/jpeg',
        dataUrl: cleanBaseMapUrl,
        width: CLEAN_MAP_WIDTH,
        height: CLEAN_MAP_HEIGHT,
      },
    },
  };
}

export function createDemoProject(): MapProject {
  const projectId = createId();

  const era1Id = createId();
  const era2Id = createId();
  const era3Id = createId();

  const baseMapId = createId();

  const layerRegionsEra1Id = createId();
  const layerRegionsLaterId = createId();
  const layerRoutesId = createId();
  const layerWatchpointsId = createId();
  const layerSecretsId = createId();

  const salyanNorthId = createId();
  const salyanSouthId = createId();
  const westCoastId = createId();
  const battleSiteId = createId();
  const secretWestId = createId();
  const secretEastId = createId();

  return {
    schemaVersion: 1,
    id: projectId,
    name: 'Western Reach Atlas (Demo)',
    updatedAt: new Date().toISOString(),
    canvas: {
      width: CLEAN_MAP_WIDTH,
      height: CLEAN_MAP_HEIGHT,
      backgroundColor: '#75857F',
      defaultBaseMapAssetId: baseMapId,
    },
    scale: {
      pixelsPerUnit: CLEAN_MAP_PIXELS_PER_MILE,
      unit: 'mi',
      showScaleBar: true,
    },
    grid: {
      type: 'none',
      cellSizeUnits: 250,
      color: '#1C1B1A',
      opacity: 0.18,
    },
    eras: [
      {
        id: era1Id,
        name: 'First Pact',
        subtitle: 'Years 1 – 412',
        order: 0,
        baseMapAssetId: null,
      },
      {
        id: era2Id,
        name: 'The Shattering',
        subtitle: 'Years 413 – 489',
        order: 1,
        baseMapAssetId: null,
      },
      {
        id: era3Id,
        name: 'Present Day',
        subtitle: 'Year 620',
        order: 2,
        baseMapAssetId: null,
      },
    ],
    layers: [
      {
        id: layerRegionsEra1Id,
        name: 'Early Maritime Claims',
        order: 0,
        visible: true,
        locked: false,
        opacity: 0.85,
        dmOnly: false,
        eraSpan: { mode: 'range', startEraId: era1Id, endEraId: era1Id },
      },
      {
        id: layerRegionsLaterId,
        name: 'Post-Shattering Charters',
        order: 1,
        visible: true,
        locked: false,
        opacity: 0.85,
        dmOnly: false,
        eraSpan: { mode: 'range', startEraId: era2Id, endEraId: null },
      },
      {
        id: layerRoutesId,
        name: 'Sea Lanes & Expeditions',
        order: 2,
        visible: true,
        locked: false,
        opacity: 0.9,
        dmOnly: false,
        eraSpan: { mode: 'timeless' },
      },
      {
        id: layerWatchpointsId,
        name: 'Watchpoint Network',
        order: 3,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: false,
        eraSpan: { mode: 'timeless' },
      },
      {
        id: layerSecretsId,
        name: 'DM Secrets — Conduits',
        order: 4,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: true,
        eraSpan: { mode: 'timeless' },
      },
    ],
    features: [
      {
        id: createId(),
        layerId: layerRegionsEra1Id,
        name: 'Salyan League',
        notes: 'Unified western island confederation during the First Pact.',
        tags: ['league'],
        type: 'region',
        points: [
          { x: 140, y: 375 },
          { x: 330, y: 355 },
          { x: 390, y: 530 },
          { x: 325, y: 685 },
          { x: 150, y: 645 },
          { x: 110, y: 485 },
        ],
        fillColor: '#D4846A',
        fillOpacity: 0.24,
        strokeColor: '#7A3B28',
        strokeWidth: 1.5,
        strokeStyle: 'dashed',
        showLabel: false,
        labelFontSize: 22,
        labelColor: '#1C1B1A',
      },
      {
        id: createId(),
        layerId: layerRegionsLaterId,
        name: 'Northern Reach Charter',
        notes: 'Expanded sea claim following the Shattering.',
        tags: ['charter'],
        type: 'region',
        points: [
          { x: 435, y: 170 },
          { x: 590, y: 145 },
          { x: 625, y: 292 },
          { x: 485, y: 325 },
          { x: 425, y: 255 },
        ],
        fillColor: '#6EA39B',
        fillOpacity: 0.26,
        strokeColor: '#2C5E6E',
        strokeWidth: 1.5,
        strokeStyle: 'solid',
        showLabel: false,
        labelFontSize: 20,
        labelColor: '#1C1B1A',
      },
      {
        id: createId(),
        layerId: layerRoutesId,
        name: 'Western Crossing',
        tags: ['sea-lane'],
        type: 'path',
        points: [
          { x: 342, y: 455 },
          { x: 450, y: 385 },
          { x: 550, y: 362 },
          { x: 635, y: 412 },
        ],
        smooth: true,
        strokeColor: '#F8F7F4',
        strokeWidth: 2.2,
        lineStyle: 'dotted',
      },
      {
        id: salyanNorthId,
        layerId: layerWatchpointsId,
        name: 'North Beacon',
        notes: 'Drag any watchpoint icon to update connected lines and distances live.',
        tags: ['beacon'],
        type: 'icon',
        x: 275,
        y: 403,
        iconKey: 'node',
        size: 24,
        pinStyle: 'circle',
        color: '#1C1B1A',
        fillColor: '#F8F7F4',
        showLabel: true,
        labelOffsetY: 20,
      },
      {
        id: salyanSouthId,
        layerId: layerWatchpointsId,
        name: 'South Haven',
        tags: ['port'],
        type: 'icon',
        x: 302,
        y: 603,
        iconKey: 'port',
        size: 24,
        pinStyle: 'circle',
        color: '#1C1B1A',
        fillColor: '#F8F7F4',
        showLabel: true,
        labelOffsetY: 20,
      },
      {
        id: westCoastId,
        layerId: layerWatchpointsId,
        name: 'Westgate Spire',
        tags: ['watchpoint'],
        type: 'icon',
        x: 634,
        y: 443,
        iconKey: 'waypoint',
        size: 24,
        pinStyle: 'circle',
        color: '#1C1B1A',
        fillColor: '#F8F7F4',
        showLabel: true,
        labelOffsetY: 20,
      },
      {
        id: battleSiteId,
        layerId: layerWatchpointsId,
        name: 'Battle of the Sound',
        notes: 'Appears from The Shattering onward (per-feature Era override).',
        tags: ['battle'],
        eraSpanOverride: { mode: 'range', startEraId: era2Id, endEraId: null },
        type: 'icon',
        x: 490,
        y: 454,
        iconKey: 'swords',
        size: 24,
        pinStyle: 'badge',
        color: '#A63A32',
        fillColor: '#F8F7F4',
        showLabel: true,
        labelOffsetY: 20,
      },
      {
        id: createId(),
        layerId: layerWatchpointsId,
        name: 'Strait Signal Triangle',
        notes: 'Connected directly to the three watchpoint icons.',
        tags: ['network'],
        type: 'straight-line',
        nodes: [
          { kind: 'icon', iconId: salyanNorthId },
          { kind: 'icon', iconId: westCoastId },
          { kind: 'icon', iconId: salyanSouthId },
        ],
        closed: true,
        strokeColor: '#1C1B1A',
        strokeWidth: 2.2,
        lineStyle: 'dashed',
        arrowEnd: false,
        showDistances: true,
        distanceLabelSize: 13,
      },
      {
        id: secretWestId,
        layerId: layerSecretsId,
        name: 'Sunken Rift',
        notes: 'DM Secret: Hidden planar anchor beneath the western shoals.',
        tags: ['secret'],
        type: 'icon',
        x: 208,
        y: 511,
        iconKey: 'arcane',
        size: 22,
        pinStyle: 'shield',
        color: '#F8F7F4',
        fillColor: '#6E4B7A',
        showLabel: true,
        labelOffsetY: 20,
      },
      {
        id: secretEastId,
        layerId: layerSecretsId,
        name: 'Caldera Anchor',
        notes: 'DM Secret: Subterranean destination node.',
        tags: ['secret'],
        type: 'icon',
        x: 778,
        y: 574,
        iconKey: 'ley-hex',
        size: 22,
        pinStyle: 'shield',
        color: '#F8F7F4',
        fillColor: '#6E4B7A',
        showLabel: true,
        labelOffsetY: 20,
      },
      {
        id: createId(),
        layerId: layerSecretsId,
        name: 'Hidden Ley Conduit',
        notes: 'DM Secret: Direct teleportation tether (hidden in Player View).',
        tags: ['secret'],
        type: 'straight-line',
        nodes: [
          { kind: 'icon', iconId: secretWestId },
          { kind: 'icon', iconId: secretEastId },
        ],
        closed: false,
        strokeColor: '#6E4B7A',
        strokeWidth: 2.4,
        lineStyle: 'glow',
        arrowEnd: true,
        showDistances: true,
        distanceLabelSize: 13,
      },
    ],
    assets: {
      [baseMapId]: {
        id: baseMapId,
        kind: 'base-map',
        name: 'Clean World Base Map',
        mimeType: 'image/jpeg',
        dataUrl: cleanBaseMapUrl,
        width: CLEAN_MAP_WIDTH,
        height: CLEAN_MAP_HEIGHT,
      },
    },
  };
}
