import type React from 'react';
import { useMemo } from 'react';
import {
  getVisibleFeaturesForEra,
  resolveBaseMapForEra,
} from '../../model/chronology';
import type { ID, MapFeature, MapProject } from '../../model/schema';
import { GridRenderer } from './GridRenderer';
import { IconLayerRenderer } from './IconLayerRenderer';
import { LabelRenderer } from './LabelRenderer';
import { PathRenderer } from './PathRenderer';
import { RegionRenderer } from './RegionRenderer';
import { StraightLineRenderer } from './StraightLineRenderer';

export interface SvgMapHandlers {
  onSelectFeature: (id: ID, e: React.PointerEvent) => void;
  onIconPointerDown: (id: ID, e: React.PointerEvent) => void;
  onLabelPointerDown: (id: ID, e: React.PointerEvent) => void;
  onRegionVertexPointerDown: (regionId: ID, index: number, e: React.PointerEvent) => void;
  onInsertRegionVertex: (
    regionId: ID,
    afterIndex: number,
    pt: { x: number; y: number },
    e: React.PointerEvent,
  ) => void;
  onDeleteRegionVertex: (regionId: ID, index: number, e: React.MouseEvent) => void;
  onPathVertexPointerDown: (pathId: ID, index: number, e: React.PointerEvent) => void;
  onDeletePathVertex: (pathId: ID, index: number, e: React.MouseEvent) => void;
  onFreeNodePointerDown: (lineId: ID, nodeIndex: number, e: React.PointerEvent) => void;
}

interface SvgMapContentProps {
  project: MapProject;
  eraId: ID;
  includeDmOnly: boolean;
  svgIdPrefix: string;
  includeGrid?: boolean;
  ghostEraId?: ID | null;
  ghostOpacity?: number;
  selectedFeatureIds?: ID[];
  snapIconId?: ID | null;
  interactive?: boolean;
  handlers?: SvgMapHandlers;
}

const FEATURE_DRAW_ORDER: Record<MapFeature['type'], number> = {
  region: 0,
  path: 1,
  'straight-line': 2,
  icon: 3,
  label: 4,
};

function EraLayersStack({
  project,
  eraId,
  includeDmOnly,
  svgIdPrefix,
  selectedSet,
  snapIconId,
  interactive,
  handlers,
}: {
  project: MapProject;
  eraId: ID;
  includeDmOnly: boolean;
  svgIdPrefix: string;
  selectedSet: Set<ID>;
  snapIconId: ID | null;
  interactive: boolean;
  handlers?: SvgMapHandlers;
}) {
  const visibleLayers = useMemo(
    () => getVisibleFeaturesForEra(project, eraId, { includeDmOnly }),
    [project, eraId, includeDmOnly],
  );

  const featuresById = useMemo(() => {
    const map = new Map<ID, MapFeature>();
    for (const f of project.features) {
      map.set(f.id, f);
    }
    return map;
  }, [project.features]);

  return (
    <>
      {visibleLayers.map(({ layer, features }) => {
        const sortedFeatures = [...features].sort(
          (a, b) => FEATURE_DRAW_ORDER[a.type] - FEATURE_DRAW_ORDER[b.type],
        );
        const canEdit = interactive && !layer.locked;

        return (
          <g
            key={layer.id}
            data-layer-id={layer.id}
            opacity={layer.opacity}
          >
            {sortedFeatures.map((feature) => {
              const isSelected = interactive && selectedSet.has(feature.id);

              switch (feature.type) {
                case 'region':
                  return (
                    <RegionRenderer
                      key={feature.id}
                      region={feature}
                      isSelected={isSelected}
                      interactive={interactive}
                      canEdit={canEdit}
                      onSelect={handlers?.onSelectFeature}
                      onVertexPointerDown={handlers?.onRegionVertexPointerDown}
                      onInsertVertex={handlers?.onInsertRegionVertex}
                      onDeleteVertex={handlers?.onDeleteRegionVertex}
                    />
                  );
                case 'path':
                  return (
                    <PathRenderer
                      key={feature.id}
                      pathFeature={feature}
                      isSelected={isSelected}
                      interactive={interactive}
                      canEdit={canEdit}
                      onSelect={handlers?.onSelectFeature}
                      onVertexPointerDown={handlers?.onPathVertexPointerDown}
                      onDeleteVertex={handlers?.onDeletePathVertex}
                    />
                  );
                case 'straight-line':
                  return (
                    <StraightLineRenderer
                      key={feature.id}
                      line={feature}
                      featuresById={featuresById}
                      pixelsPerUnit={project.scale.pixelsPerUnit}
                      unit={project.scale.unit}
                      svgIdPrefix={svgIdPrefix}
                      isSelected={isSelected}
                      interactive={interactive}
                      canEdit={canEdit}
                      onSelect={handlers?.onSelectFeature}
                      onFreeNodePointerDown={handlers?.onFreeNodePointerDown}
                    />
                  );
                case 'icon':
                  return (
                    <IconLayerRenderer
                      key={feature.id}
                      icon={feature}
                      assets={project.assets}
                      isSelected={isSelected}
                      isSnapTarget={snapIconId === feature.id}
                      interactive={interactive}
                      canEdit={canEdit}
                      onPointerDown={handlers?.onIconPointerDown}
                    />
                  );
                case 'label':
                  return (
                    <LabelRenderer
                      key={feature.id}
                      label={feature}
                      svgIdPrefix={svgIdPrefix}
                      isSelected={isSelected}
                      interactive={interactive}
                      canEdit={canEdit}
                      onPointerDown={handlers?.onLabelPointerDown}
                    />
                  );
              }
            })}
          </g>
        );
      })}
    </>
  );
}

export function SvgMapContent({
  project,
  eraId,
  includeDmOnly,
  svgIdPrefix,
  includeGrid = true,
  ghostEraId = null,
  ghostOpacity = 0.3,
  selectedFeatureIds = [],
  snapIconId = null,
  interactive = false,
  handlers,
}: SvgMapContentProps) {
  const baseAsset = resolveBaseMapForEra(project, eraId);
  const ghostAsset =
    ghostEraId && ghostEraId !== eraId
      ? resolveBaseMapForEra(project, ghostEraId)
      : null;

  const selectedSet = useMemo(
    () => new Set(selectedFeatureIds),
    [selectedFeatureIds],
  );

  return (
    <>
      <defs>
        <filter
          id={`${svgIdPrefix}-glow`}
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
        >
          <feDropShadow dx="0" dy="0" stdDeviation="4.5" floodColor="#B565D9" floodOpacity="0.85" />
        </filter>
        <filter id={`${svgIdPrefix}-ghost-sepia`}>
          <feColorMatrix
            type="matrix"
            values="0.55 0.35 0.1 0 0.08  0.45 0.35 0.1 0 0.05  0.3 0.25 0.15 0 0  0 0 0 1 0"
          />
        </filter>
      </defs>

      {/* Canvas backdrop */}
      <rect
        x={0}
        y={0}
        width={project.canvas.width}
        height={project.canvas.height}
        fill={project.canvas.backgroundColor}
      />

      {/* Base map image */}
      {baseAsset && (
        <image
          href={baseAsset.dataUrl}
          x={0}
          y={0}
          width={project.canvas.width}
          height={project.canvas.height}
          preserveAspectRatio="xMidYMid meet"
        />
      )}

      {/* Ghost Reference Era onion-skin underlay */}
      {ghostEraId && ghostEraId !== eraId && (
        <g
          opacity={ghostOpacity}
          filter={`url(#${svgIdPrefix}-ghost-sepia)`}
          pointerEvents="none"
        >
          {ghostAsset && ghostAsset.id !== baseAsset?.id && (
            <image
              href={ghostAsset.dataUrl}
              x={0}
              y={0}
              width={project.canvas.width}
              height={project.canvas.height}
              preserveAspectRatio="xMidYMid meet"
            />
          )}
          <EraLayersStack
            project={project}
            eraId={ghostEraId}
            includeDmOnly={includeDmOnly}
            svgIdPrefix={`${svgIdPrefix}-ghost`}
            selectedSet={new Set()}
            snapIconId={null}
            interactive={false}
          />
        </g>
      )}

      {/* Optional Grid */}
      {includeGrid && <GridRenderer project={project} />}

      {/* Active Era Layers */}
      <EraLayersStack
        project={project}
        eraId={eraId}
        includeDmOnly={includeDmOnly}
        svgIdPrefix={svgIdPrefix}
        selectedSet={selectedSet}
        snapIconId={snapIconId}
        interactive={interactive}
        handlers={handlers}
      />
    </>
  );
}
