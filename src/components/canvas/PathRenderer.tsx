import type React from 'react';
import { catmullRomToSvgPath, pointsToPolygonPath } from '../../model/geometry';
import type { ID, PathFeature } from '../../model/schema';

interface PathRendererProps {
  pathFeature: PathFeature;
  isSelected: boolean;
  interactive: boolean;
  canEdit: boolean;
  onSelect?: (id: ID, e: React.PointerEvent) => void;
  onVertexPointerDown?: (pathId: ID, index: number, e: React.PointerEvent) => void;
  onDeleteVertex?: (pathId: ID, index: number, e: React.MouseEvent) => void;
}

export function PathRenderer({
  pathFeature,
  isSelected,
  interactive,
  canEdit,
  onSelect,
  onVertexPointerDown,
  onDeleteVertex,
}: PathRendererProps) {
  if (pathFeature.points.length < 2) return null;

  const d = pathFeature.smooth
    ? catmullRomToSvgPath(pathFeature.points, false)
    : pointsToPolygonPath(pathFeature.points, false);

  const dashArray =
    pathFeature.lineStyle === 'dashed'
      ? '12 7'
      : pathFeature.lineStyle === 'dotted'
        ? '2 8'
        : undefined;

  return (
    <g data-feature-id={pathFeature.id}>
      {/* Wide invisible hit target for easy selection */}
      {interactive && (
        <path
          d={d}
          fill="none"
          stroke="transparent"
          strokeWidth={Math.max(18, pathFeature.strokeWidth + 14)}
          strokeLinecap="round"
          style={{ cursor: 'pointer' }}
          onPointerDown={(e) => {
            e.stopPropagation();
            onSelect?.(pathFeature.id, e);
          }}
        />
      )}

      {pathFeature.lineStyle === 'river' && (
        <path
          d={d}
          fill="none"
          stroke="#CBE1E8"
          strokeOpacity={0.55}
          strokeWidth={pathFeature.strokeWidth + 4}
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        />
      )}

      <path
        d={d}
        fill="none"
        stroke={isSelected ? '#2A5B4E' : pathFeature.strokeColor}
        strokeWidth={isSelected ? pathFeature.strokeWidth + 1.5 : pathFeature.strokeWidth}
        strokeDasharray={dashArray}
        strokeLinecap="round"
        strokeLinejoin="round"
        pointerEvents="none"
      />

      {interactive && canEdit && isSelected &&
        pathFeature.points.map((pt, idx) => (
          <circle
            key={idx}
            cx={pt.x}
            cy={pt.y}
            r={8}
            fill="#FCF9F2"
            stroke="#8E3728"
            strokeWidth={2.5}
            style={{ cursor: 'grab' }}
            onPointerDown={(e) => {
              e.stopPropagation();
              onVertexPointerDown?.(pathFeature.id, idx, e);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDeleteVertex?.(pathFeature.id, idx, e);
            }}
          />
        ))}
    </g>
  );
}
