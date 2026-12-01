import sampleAzgaarMapUrl from '../assets/sample-azgaar-map.jpg?inline';
import { createId, type MapProject } from './schema';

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
    name: 'Western Reach Atlas',
    updatedAt: new Date().toISOString(),
    canvas: {
      width: 1024,
      height: 499,
      backgroundColor: '#75857F',
      defaultBaseMapAssetId: baseMapId,
    },
    scale: {
      pixelsPerUnit: 0.155,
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
      // Era 1 territorial overlay on western islands
      {
        id: createId(),
        layerId: layerRegionsEra1Id,
        name: 'Salyan League',
        notes: 'Unified western island confederation during the First Pact.',
        tags: ['league'],
        type: 'region',
        points: [
          { x: 105, y: 245 },
          { x: 245, y: 230 },
          { x: 290, y: 345 },
          { x: 240, y: 445 },
          { x: 110, y: 420 },
          { x: 82, y: 315 },
        ],
        fillColor: '#D4846A',
        fillOpacity: 0.24,
        strokeColor: '#7A3B28',
        strokeWidth: 1.5,
        strokeStyle: 'dashed',
        showLabel: false,
        labelFontSize: 20,
        labelColor: '#1C1B1A',
      },

      // Era 2-3 shifted territorial overlay
      {
        id: createId(),
        layerId: layerRegionsLaterId,
        name: 'Northern Reach Charter',
        notes: 'Expanded sea claim following the Shattering.',
        tags: ['charter'],
        type: 'region',
        points: [
          { x: 325, y: 110 },
          { x: 440, y: 95 },
          { x: 465, y: 190 },
          { x: 360, y: 210 },
          { x: 315, y: 165 },
        ],
        fillColor: '#6EA39B',
        fillOpacity: 0.26,
        strokeColor: '#2C5E6E',
        strokeWidth: 1.5,
        strokeStyle: 'solid',
        showLabel: false,
        labelFontSize: 18,
        labelColor: '#1C1B1A',
      },

      // Curved sea lane across western channel
      {
        id: createId(),
        layerId: layerRoutesId,
        name: 'Western Crossing',
        tags: ['sea-lane'],
        type: 'path',
        points: [
          { x: 255, y: 295 },
          { x: 335, y: 250 },
          { x: 410, y: 235 },
          { x: 472, y: 268 },
        ],
        smooth: true,
        strokeColor: '#F8F7F4',
        strokeWidth: 2,
        lineStyle: 'dotted',
      },

      // Interactive Watchpoint Icons bound by a live straight line
      {
        id: salyanNorthId,
        layerId: layerWatchpointsId,
        name: 'North Beacon',
        notes: 'Drag any watchpoint icon to update connected lines and distances live.',
        tags: ['beacon'],
        type: 'icon',
        x: 205,
        y: 262,
        iconKey: 'node',
        size: 20,
        pinStyle: 'circle',
        color: '#1C1B1A',
        fillColor: '#F8F7F4',
        showLabel: true,
        labelOffsetY: 18,
      },
      {
        id: salyanSouthId,
        layerId: layerWatchpointsId,
        name: 'South Haven',
        tags: ['port'],
        type: 'icon',
        x: 225,
        y: 392,
        iconKey: 'port',
        size: 20,
        pinStyle: 'circle',
        color: '#1C1B1A',
        fillColor: '#F8F7F4',
        showLabel: true,
        labelOffsetY: 18,
      },
      {
        id: westCoastId,
        layerId: layerWatchpointsId,
        name: 'Westgate Spire',
        tags: ['watchpoint'],
        type: 'icon',
        x: 472,
        y: 288,
        iconKey: 'waypoint',
        size: 20,
        pinStyle: 'circle',
        color: '#1C1B1A',
        fillColor: '#F8F7F4',
        showLabel: true,
        labelOffsetY: 18,
      },
      {
        id: battleSiteId,
        layerId: layerWatchpointsId,
        name: 'Battle of the Sound',
        notes: 'Appears from The Shattering onward (per-feature Era override).',
        tags: ['battle'],
        eraSpanOverride: { mode: 'range', startEraId: era2Id, endEraId: null },
        type: 'icon',
        x: 365,
        y: 295,
        iconKey: 'swords',
        size: 20,
        pinStyle: 'badge',
        color: '#A63A32',
        fillColor: '#F8F7F4',
        showLabel: true,
        labelOffsetY: 18,
      },

      // Bound straight-line triangle across the strait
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
        strokeWidth: 2,
        lineStyle: 'dashed',
        arrowEnd: false,
        showDistances: true,
        distanceLabelSize: 12,
      },

      // DM-Only Secret Conduit
      {
        id: secretWestId,
        layerId: layerSecretsId,
        name: 'Sunken Rift',
        notes: 'DM Secret: Hidden planar anchor beneath the western shoals.',
        tags: ['secret'],
        type: 'icon',
        x: 155,
        y: 332,
        iconKey: 'arcane',
        size: 19,
        pinStyle: 'shield',
        color: '#F8F7F4',
        fillColor: '#6E4B7A',
        showLabel: true,
        labelOffsetY: 18,
      },
      {
        id: secretEastId,
        layerId: layerSecretsId,
        name: 'Caldera Anchor',
        notes: 'DM Secret: Subterranean destination node.',
        tags: ['secret'],
        type: 'icon',
        x: 579,
        y: 373,
        iconKey: 'ley-hex',
        size: 19,
        pinStyle: 'shield',
        color: '#F8F7F4',
        fillColor: '#6E4B7A',
        showLabel: true,
        labelOffsetY: 18,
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
        strokeWidth: 2.2,
        lineStyle: 'glow',
        arrowEnd: true,
        showDistances: true,
        distanceLabelSize: 12,
      },
    ],
    assets: {
      [baseMapId]: {
        id: baseMapId,
        kind: 'base-map',
        name: 'Azgaar Reference Map',
        mimeType: 'image/jpeg',
        dataUrl: sampleAzgaarMapUrl,
        width: 1024,
        height: 499,
      },
    },
  };
}
