import type React from 'react';
import { pointsToPolygonPath, polygonCentroid } from '../../model/geometry';
import type { ID, RegionFeature } from '../../model/schema';

interface RegionRendererProps {
  region: RegionFeature;
  isSelected: boolean;
  interactive: boolean;
  canEdit: boolean;
  onSelect?: (id: ID, e: React.PointerEvent) => void;
  onVertexPointerDown?: (regionId: ID, index: number, e: React.PointerEvent) => void;
  onInsertVertex?: (regionId: ID, afterIndex: number, pt: { x: number; y: number }, e: React.PointerEvent) => void;
  onDeleteVertex?: (regionId: ID, index: number, e: React.MouseEvent) => void;
}

export function RegionRenderer({
  region,
  isSelected,
  interactive,
  canEdit,
  onSelect,
  onVertexPointerDown,
  onInsertVertex,
  onDeleteVertex,
}: RegionRendererProps) {
  if (region.points.length < 3) return null;

  const d = pointsToPolygonPath(region.points, true);
  const center = polygonCentroid(region.points);
  const labelX = center.x + (region.labelOffset?.x ?? 0);
  const labelY = center.y + (region.labelOffset?.y ?? 0);

  return (
    <g data-feature-id={region.id}>
      <path
        d={d}
        fill={region.fillColor}
        fillOpacity={region.fillOpacity}
        stroke={isSelected ? '#2A5B4E' : region.strokeColor}
        strokeWidth={isSelected ? region.strokeWidth + 1.5 : region.strokeWidth}
        strokeDasharray={region.strokeStyle === 'dashed' ? '10 6' : undefined}
        strokeLinejoin="round"
        style={{ cursor: interactive ? 'pointer' : undefined }}
        onPointerDown={
          interactive && onSelect
            ? (e) => {
                e.stopPropagation();
                onSelect(region.id, e);
              }
            : undefined
        }
      />

      {region.showLabel && region.name && (
        <text
          x={labelX}
          y={labelY}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="'EB Garamond', Georgia, serif"
          fontSize={region.labelFontSize}
          fontWeight={600}
          fill={region.labelColor}
          stroke="#F4ECD8"
          strokeWidth={4}
          strokeOpacity={0.78}
          paintOrder="stroke"
          pointerEvents="none"
        >
          {region.name}
        </text>
      )}

      {interactive && canEdit && isSelected && (
        <g>
          {/* Midpoint insert handles */}
          {region.points.map((pt, idx) => {
            const next = region.points[(idx + 1) % region.points.length]!;
            const mx = (pt.x + next.x) / 2;
            const my = (pt.y + next.y) / 2;
            return (
              <circle
                key={`mid-${idx}`}
                cx={mx}
                cy={my}
                r={6}
                fill="#FCF9F2"
                stroke="#2A5B4E"
                strokeWidth={2}
                opacity={0.85}
                style={{ cursor: 'copy' }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onInsertVertex?.(region.id, idx, { x: mx, y: my }, e);
                }}
              >
                <title>Click to insert vertex</title>
              </circle>
            );
          })}

          {/* Draggable vertices (Alt+Click or right-click removes if > 3 points) */}
          {region.points.map((pt, idx) => (
            <circle
              key={`v-${idx}`}
              cx={pt.x}
              cy={pt.y}
              r={8}
              fill="#FCF9F2"
              stroke="#8E3728"
              strokeWidth={2.5}
              style={{ cursor: 'grab' }}
              onPointerDown={(e) => {
                e.stopPropagation();
                onVertexPointerDown?.(region.id, idx, e);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDeleteVertex?.(region.id, idx, e);
              }}
            >
              <title>Drag vertex (right-click to remove)</title>
            </circle>
          ))}
        </g>
      )}
    </g>
  );
}
