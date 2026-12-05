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
  const isRadialFade = region.fillStyle === 'radial-fade';
  const gradId = `region-radial-${region.id}`;
  const dashArray =
    region.strokeStyle === 'dashed'
      ? '10 6'
      : region.strokeStyle === 'dotted'
        ? '3 6'
        : undefined;
  const effectiveStroke =
    !isSelected && (region.strokeStyle === 'none' || region.strokeWidth <= 0)
      ? 'none'
      : isSelected
        ? '#2A5B4E'
        : region.strokeColor;

  return (
    <g data-feature-id={region.id}>
      {isRadialFade && (
        <defs>
          <radialGradient id={gradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={region.fillColor} stopOpacity={region.fillOpacity} />
            <stop offset="25%" stopColor={region.fillColor} stopOpacity={region.fillOpacity * 0.92} />
            <stop offset="48%" stopColor={region.fillColor} stopOpacity={region.fillOpacity * 0.42} />
            <stop offset="72%" stopColor={region.fillColor} stopOpacity={region.fillOpacity * 0.16} />
            <stop offset="100%" stopColor={region.fillColor} stopOpacity={0} />
          </radialGradient>
        </defs>
      )}
      <path
        d={d}
        fill={isRadialFade ? `url(#${gradId})` : region.fillColor}
        fillOpacity={isRadialFade ? 1 : region.fillOpacity}
        stroke={effectiveStroke}
        strokeWidth={isSelected ? Math.max(1.5, region.strokeWidth + 1.5) : region.strokeWidth}
        strokeDasharray={dashArray}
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
