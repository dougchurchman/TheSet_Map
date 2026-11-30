import { describe, expect, it } from 'vitest';
import {
  cloneLayerForEra,
  formatEraSpanSummary,
  getVisibleFeaturesForEra,
  isEraInSpan,
  isFeatureVisibleInEra,
  resolveBaseMapForEra,
} from './chronology';
import { createBlankProject, type Era, type Layer, type MapProject } from './schema';

const eras: Era[] = [
  { id: 'era-1', name: 'Age of Myth', order: 0 },
  { id: 'era-2', name: 'War of Ash', order: 1, baseMapAssetId: 'asset-era2' },
  { id: 'era-3', name: 'Present Day', order: 2 },
];

describe('chronology', () => {
  it('evaluates timeless, single-era, bounded range, and open-ended spans', () => {
    expect(isEraInSpan('era-1', { mode: 'timeless' }, eras)).toBe(true);
    expect(isEraInSpan('era-3', { mode: 'timeless' }, eras)).toBe(true);

    const single = { mode: 'range' as const, startEraId: 'era-2', endEraId: 'era-2' };
    expect(isEraInSpan('era-1', single, eras)).toBe(false);
    expect(isEraInSpan('era-2', single, eras)).toBe(true);
    expect(isEraInSpan('era-3', single, eras)).toBe(false);

    const openEnded = { mode: 'range' as const, startEraId: 'era-2', endEraId: null };
    expect(isEraInSpan('era-1', openEnded, eras)).toBe(false);
    expect(isEraInSpan('era-2', openEnded, eras)).toBe(true);
    expect(isEraInSpan('era-3', openEnded, eras)).toBe(true);
  });

  it('respects per-feature eraSpanOverride and dmOnly filtering', () => {
    const layer: Layer = {
      id: 'layer-1',
      name: 'Cities',
      order: 0,
      visible: true,
      locked: false,
      opacity: 1,
      dmOnly: false,
      eraSpan: { mode: 'timeless' },
    };

    const secretFeature = {
      id: 'f-1',
      layerId: 'layer-1',
      name: 'Hidden Vault',
      tags: [],
      dmOnly: true,
      eraSpanOverride: { mode: 'range' as const, startEraId: 'era-2', endEraId: 'era-3' },
      type: 'icon' as const,
      x: 100,
      y: 100,
      iconKey: 'portal',
      size: 32,
      pinStyle: 'circle' as const,
      color: '#231A11',
      fillColor: '#FCF9F2',
      showLabel: true,
      labelOffsetY: 28,
    };

    expect(
      isFeatureVisibleInEra(secretFeature, layer, 'era-1', eras, { includeDmOnly: true }),
    ).toBe(false);
    expect(
      isFeatureVisibleInEra(secretFeature, layer, 'era-2', eras, { includeDmOnly: true }),
    ).toBe(true);
    expect(
      isFeatureVisibleInEra(secretFeature, layer, 'era-2', eras, { includeDmOnly: false }),
    ).toBe(false);
  });

  it('resolves per-era base map override and falls back to project default', () => {
    const project = createBlankProject('Test');
    project.eras = eras;
    project.canvas.defaultBaseMapAssetId = 'asset-default';
    project.assets = {
      'asset-default': {
        id: 'asset-default',
        kind: 'base-map',
        name: 'Default',
        mimeType: 'image/png',
        dataUrl: 'data:image/png;base64,AAA',
        width: 100,
        height: 100,
      },
      'asset-era2': {
        id: 'asset-era2',
        kind: 'base-map',
        name: 'Shattered',
        mimeType: 'image/png',
        dataUrl: 'data:image/png;base64,BBB',
        width: 100,
        height: 100,
      },
    };

    expect(resolveBaseMapForEra(project, 'era-1')?.id).toBe('asset-default');
    expect(resolveBaseMapForEra(project, 'era-2')?.id).toBe('asset-era2');
    expect(resolveBaseMapForEra(project, 'era-3')?.id).toBe('asset-default');
  });

  it('clones a layer to a target Era and rebinds line endpoints to cloned icons while preserving external icons', () => {
    const project: MapProject = createBlankProject('Clone Test');
    project.eras = eras;
    const layerA: Layer = {
      id: 'layer-a',
      name: 'Network',
      order: 0,
      visible: true,
      locked: false,
      opacity: 1,
      dmOnly: false,
      eraSpan: { mode: 'range', startEraId: 'era-1', endEraId: 'era-1' },
    };
    const layerTimeless: Layer = {
      id: 'layer-t',
      name: 'Anchors',
      order: 1,
      visible: true,
      locked: false,
      opacity: 1,
      dmOnly: false,
      eraSpan: { mode: 'timeless' },
    };

    project.layers = [layerA, layerTimeless];
    project.features = [
      {
        id: 'icon-in-layer',
        layerId: 'layer-a',
        name: 'Tower 1',
        tags: [],
        type: 'icon',
        x: 100,
        y: 100,
        iconKey: 'sun-gear',
        size: 32,
        pinStyle: 'circle',
        color: '#231A11',
        fillColor: '#FCF9F2',
        showLabel: false,
        labelOffsetY: 28,
      },
      {
        id: 'icon-external',
        layerId: 'layer-t',
        name: 'Timeless Anchor',
        tags: [],
        type: 'icon',
        x: 300,
        y: 200,
        iconKey: 'capital',
        size: 32,
        pinStyle: 'circle',
        color: '#231A11',
        fillColor: '#FCF9F2',
        showLabel: false,
        labelOffsetY: 28,
      },
      {
        id: 'line-1',
        layerId: 'layer-a',
        name: 'Pact Edge',
        tags: [],
        type: 'straight-line',
        nodes: [
          { kind: 'icon', iconId: 'icon-in-layer' },
          { kind: 'icon', iconId: 'icon-external' },
        ],
        closed: false,
        strokeColor: '#231A11',
        strokeWidth: 3,
        lineStyle: 'dashed',
        showDistances: true,
        distanceLabelSize: 16,
      },
    ];

    const cloned = cloneLayerForEra(project, 'layer-a', 'era-2');
    expect(cloned).not.toBeNull();
    expect(cloned?.layer.eraSpan).toEqual({
      mode: 'range',
      startEraId: 'era-2',
      endEraId: 'era-2',
    });

    const clonedIcon = cloned?.features.find((f) => f.type === 'icon');
    const clonedLine = cloned?.features.find((f) => f.type === 'straight-line');
    expect(clonedIcon).toBeDefined();
    expect(clonedLine).toBeDefined();
    if (clonedIcon && clonedLine && clonedLine.type === 'straight-line') {
      expect(clonedIcon.id).not.toBe('icon-in-layer');
      expect(clonedLine.nodes[0]).toEqual({ kind: 'icon', iconId: clonedIcon.id });
      expect(clonedLine.nodes[1]).toEqual({ kind: 'icon', iconId: 'icon-external' });
    }
  });

  it('includes features whose eraSpanOverride enters an Era even if their layer span does not', () => {
    const project = createBlankProject('Override Visibility');
    project.eras = eras;
    project.layers = [
      {
        id: 'layer-1',
        name: 'Era 1 Only Layer',
        order: 0,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: false,
        eraSpan: { mode: 'range', startEraId: 'era-1', endEraId: 'era-1' },
      },
    ];
    project.features = [
      {
        id: 'surviving-ruin',
        layerId: 'layer-1',
        name: 'Surviving Obelisk',
        tags: [],
        eraSpanOverride: { mode: 'timeless' },
        type: 'icon',
        x: 250,
        y: 250,
        iconKey: 'obelisk',
        size: 32,
        pinStyle: 'circle',
        color: '#231A11',
        fillColor: '#FCF9F2',
        showLabel: true,
        labelOffsetY: 28,
      },
    ];

    const visibleInEra3 = getVisibleFeaturesForEra(project, 'era-3', { includeDmOnly: true });
    expect(visibleInEra3).toHaveLength(1);
    expect(visibleInEra3[0]?.features.map((f) => f.id)).toEqual(['surviving-ruin']);
    expect(formatEraSpanSummary({ mode: 'range', startEraId: 'era-1', endEraId: 'era-2' }, eras)).toBe(
      'Age of Myth → War of Ash',
    );
  });
});
