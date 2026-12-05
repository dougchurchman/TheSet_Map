import {
  createId,
  type Era,
  type EraSpan,
  type ID,
  type Layer,
  type MapAsset,
  type MapFeature,
  type MapProject,
} from './schema';

export interface VisibilityOptions {
  includeDmOnly: boolean;
  ignoreLayerHidden?: boolean;
}

export function getSortedEras(eras: Era[]): Era[] {
  return [...eras].sort((a, b) => a.order - b.order);
}

export function getSortedLayers(layers: Layer[]): Layer[] {
  return [...layers].sort((a, b) => a.order - b.order);
}

export function isEraInSpan(
  eraId: ID,
  span: EraSpan,
  eras: Era[],
): boolean {
  if (eras.length === 0 || span.mode === 'timeless') {
    return true;
  }

  const sorted = getSortedEras(eras);
  const indexById = new Map<ID, number>();
  sorted.forEach((era, idx) => indexById.set(era.id, idx));

  const targetIdx = indexById.get(eraId);
  if (targetIdx === undefined) {
    return false;
  }

  const startIdx = span.startEraId ? indexById.get(span.startEraId) : undefined;
  if (startIdx === undefined) {
    return false;
  }

  if (targetIdx < startIdx) {
    return false;
  }

  if (span.endEraId === null || span.endEraId === undefined) {
    return true;
  }

  const endIdx = indexById.get(span.endEraId);
  if (endIdx === undefined) {
    return true;
  }

  return targetIdx <= endIdx;
}

export function isLayerVisibleInEra(
  layer: Layer,
  eraId: ID,
  eras: Era[],
  options: VisibilityOptions,
): boolean {
  if (!options.ignoreLayerHidden && !layer.visible) {
    return false;
  }
  if (!options.includeDmOnly && layer.dmOnly) {
    return false;
  }
  return isEraInSpan(eraId, layer.eraSpan, eras);
}

export function isFeatureVisibleInEra(
  feature: MapFeature,
  layer: Layer,
  eraId: ID,
  eras: Era[],
  options: VisibilityOptions,
): boolean {
  if (!options.ignoreLayerHidden && !layer.visible) {
    return false;
  }
  if (!options.includeDmOnly && (layer.dmOnly || feature.dmOnly)) {
    return false;
  }
  const effectiveSpan = feature.eraSpanOverride ?? layer.eraSpan;
  return isEraInSpan(eraId, effectiveSpan, eras);
}

export function resolveBaseMapForEra(
  project: MapProject,
  eraId: ID,
): MapAsset | null {
  const era = project.eras.find((e) => e.id === eraId);
  const assetId = era?.baseMapAssetId ?? project.canvas.defaultBaseMapAssetId;
  if (!assetId) {
    return null;
  }
  return project.assets[assetId] ?? null;
}

export function getVisibleFeaturesForEra(
  project: MapProject,
  eraId: ID,
  options: VisibilityOptions,
): Array<{ layer: Layer; features: MapFeature[] }> {
  const sortedLayers = getSortedLayers(project.layers);
  const featuresByLayer = new Map<ID, MapFeature[]>();

  for (const feature of project.features) {
    const list = featuresByLayer.get(feature.layerId);
    if (list) {
      list.push(feature);
    } else {
      featuresByLayer.set(feature.layerId, [feature]);
    }
  }

  const result: Array<{ layer: Layer; features: MapFeature[] }> = [];

  for (const layer of sortedLayers) {
    if (!options.ignoreLayerHidden && !layer.visible) {
      continue;
    }
    if (!options.includeDmOnly && layer.dmOnly) {
      continue;
    }

    const layerFeatures = featuresByLayer.get(layer.id) ?? [];
    const visibleFeatures = layerFeatures.filter((feature) =>
      isFeatureVisibleInEra(feature, layer, eraId, project.eras, options),
    );

    // Include layer if either the layer itself is active in this Era OR any feature overrides into this Era
    const layerActive = isEraInSpan(eraId, layer.eraSpan, project.eras);
    if (layerActive || visibleFeatures.length > 0) {
      result.push({ layer, features: visibleFeatures });
    }
  }

  return result;
}

export function formatEraSpanSummary(span: EraSpan, eras: Era[]): string {
  if (eras.length === 0) {
    return 'Always';
  }
  if (span.mode === 'timeless') {
    return 'All Eras';
  }
  const byId = new Map(eras.map((e) => [e.id, e]));
  const start = span.startEraId ? byId.get(span.startEraId)?.name : undefined;
  if (!start) {
    return 'Unassigned Era';
  }
  if (span.endEraId === null || span.endEraId === undefined) {
    return `${start} → Onward`;
  }
  if (span.endEraId === span.startEraId) {
    return start;
  }
  const end = byId.get(span.endEraId)?.name;
  return end ? `${start} → ${end}` : start;
}

export function cloneLayerForEra(
  project: MapProject,
  sourceLayerId: ID,
  targetEraId: ID,
): { layer: Layer; features: MapFeature[] } | null {
  const sourceLayer = project.layers.find((l) => l.id === sourceLayerId);
  const targetEra = project.eras.find((e) => e.id === targetEraId);
  if (!sourceLayer || !targetEra) {
    return null;
  }

  const maxOrder = project.layers.reduce((max, l) => Math.max(max, l.order), -1);
  const newLayerId = createId();

  const clonedLayer: Layer = {
    ...sourceLayer,
    id: newLayerId,
    name: `${sourceLayer.name} (${targetEra.name})`,
    order: maxOrder + 1,
    visible: true,
    eraSpan: {
      mode: 'range',
      startEraId: targetEra.id,
      endEraId: targetEra.id,
    },
    externalRef: undefined,
  };

  const sourceFeatures = project.features.filter((f) => f.layerId === sourceLayerId);
  const iconIdRemap = new Map<ID, ID>();
  const idPairs: Array<{ source: MapFeature; newId: ID }> = [];

  for (const feature of sourceFeatures) {
    const newId = createId();
    idPairs.push({ source: feature, newId });
    if (feature.type === 'icon') {
      iconIdRemap.set(feature.id, newId);
    }
  }

  const clonedFeatures: MapFeature[] = idPairs.map(({ source, newId }): MapFeature => {
    const common = {
      id: newId,
      layerId: newLayerId,
      tags: [...source.tags],
      eraSpanOverride: null,
      externalRef: undefined,
    };

    switch (source.type) {
      case 'straight-line':
        return {
          ...source,
          ...common,
          nodes: source.nodes.map((node) => {
            if (node.kind === 'icon') {
              const remapped = iconIdRemap.get(node.iconId);
              return {
                kind: 'icon',
                iconId: remapped ?? node.iconId,
              };
            }
            return { ...node };
          }),
        };
      case 'region':
        return {
          ...source,
          ...common,
          points: source.points.map((p) => ({ ...p })),
          labelOffset: source.labelOffset ? { ...source.labelOffset } : undefined,
        };
      case 'path':
        return {
          ...source,
          ...common,
          points: source.points.map((p) => ({ ...p })),
        };
      case 'icon':
      case 'label':
        return {
          ...source,
          ...common,
        };
    }
  });

  return {
    layer: clonedLayer,
    features: clonedFeatures,
  };
}
