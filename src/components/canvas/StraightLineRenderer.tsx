import type React from 'react';
import {
  formatDistance,
  getLineSegments,
  pointsToPolygonPath,
  resolveLineNodes,
} from '../../model/geometry';
import type { ID, MapFeature, StraightLineFeature } from '../../model/schema';

interface StraightLineRendererProps {
  line: StraightLineFeature;
  featuresById: Map<ID, MapFeature>;
  pixelsPerUnit: number;
  unit: 'mi' | 'km';
  svgIdPrefix: string;
  isSelected: boolean;
  interactive: boolean;
  canEdit: boolean;
  onSelect?: (id: ID, e: React.PointerEvent) => void;
  onFreeNodePointerDown?: (lineId: ID, nodeIndex: number, e: React.PointerEvent) => void;
}

export function StraightLineRenderer({
  line,
  featuresById,
  pixelsPerUnit,
  unit,
  svgIdPrefix,
  isSelected,
  interactive,
  canEdit,
  onSelect,
  onFreeNodePointerDown,
}: StraightLineRendererProps) {
  const resolved = resolveLineNodes(line, featuresById);
  if (resolved.length < 2) return null;

  const points = resolved.map((r) => r.point);
  const d = pointsToPolygonPath(points, line.closed);
  const segments = getLineSegments(points, line.closed, pixelsPerUnit);

  const dashArray =
    line.lineStyle === 'dashed'
      ? '12 7'
      : line.lineStyle === 'dotted'
        ? '2.5 8'
        : undefined;

  const markerId = `${svgIdPrefix}-arrow-${line.id}`;
  const glowFilterId = `${svgIdPrefix}-glow`;
  const strokeColor = isSelected ? '#2A5B4E' : line.strokeColor;

  return (
    <g data-feature-id={line.id}>
      {line.arrowEnd && !line.closed && (
        <defs>
          <marker
            id={markerId}
            viewBox="0 0 12 12"
            refX="10"
            refY="6"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 1 2 L 11 6 L 1 10 z" fill={strokeColor} />
          </marker>
        </defs>
      )}

      {/* Wide hit target */}
      {interactive && (
        <path
          d={d}
          fill="none"
          stroke="transparent"
          strokeWidth={Math.max(20, line.strokeWidth + 14)}
          style={{ cursor: 'pointer' }}
          onPointerDown={(e) => {
            e.stopPropagation();
            onSelect?.(line.id, e);
          }}
        />
      )}

      {line.lineStyle === 'double' ? (
        <>
          <path
            d={d}
            fill="none"
            stroke={strokeColor}
            strokeWidth={line.strokeWidth + 4}
            strokeLinecap="round"
            strokeLinejoin="round"
            pointerEvents="none"
          />
          <path
            d={d}
            fill="none"
            stroke="#F6F0E2"
            strokeWidth={Math.max(1.5, line.strokeWidth - 0.5)}
            strokeLinecap="round"
            strokeLinejoin="round"
            markerEnd={line.arrowEnd && !line.closed ? `url(#${markerId})` : undefined}
            pointerEvents="none"
          />
        </>
      ) : (
        <path
          d={d}
          fill="none"
          stroke={strokeColor}
          strokeWidth={isSelected ? line.strokeWidth + 1.2 : line.strokeWidth}
          strokeDasharray={dashArray}
          strokeLinecap="round"
          strokeLinejoin="round"
          filter={line.lineStyle === 'glow' ? `url(#${glowFilterId})` : undefined}
          markerEnd={line.arrowEnd && !line.closed ? `url(#${markerId})` : undefined}
          pointerEvents="none"
        />
      )}

      {/* Upright auto-calculated distance labels */}
      {line.showDistances &&
        segments.map((seg, idx) => {
          if (seg.pixelLength < 36) return null;
          const labelText = formatDistance(seg.distanceUnits, unit);
          return (
            <text
              key={idx}
              x={seg.midpoint.x}
              y={seg.midpoint.y - 10}
              textAnchor="middle"
              dominantBaseline="central"
              transform={`rotate(${seg.angleDeg.toFixed(1)} ${seg.midpoint.x.toFixed(1)} ${seg.midpoint.y.toFixed(1)})`}
              fontFamily="'Source Sans 3', sans-serif"
              fontSize={line.distanceLabelSize}
              fontWeight={700}
              fill={strokeColor}
              stroke="#F6F0E2"
              strokeWidth={4.5}
              strokeOpacity={0.92}
              paintOrder="stroke"
              pointerEvents="none"
            >
              {labelText}
            </text>
          );
        })}

      {/* Node handles when selected */}
      {interactive && canEdit && isSelected &&
        resolved.map((node, idx) => {
          if (node.boundIcon) {
            return (
              <circle
                key={`bound-${idx}`}
                cx={node.point.x}
                cy={node.point.y}
                r={node.boundIcon.size * 0.68}
                fill="none"
                stroke="#2A5B4E"
                strokeWidth={2.5}
                strokeDasharray="4 3"
                pointerEvents="none"
              />
            );
          }
          return (
            <circle
              key={`free-${idx}`}
              cx={node.point.x}
              cy={node.point.y}
              r={8}
              fill="#FCF9F2"
              stroke="#8E3728"
              strokeWidth={2.5}
              style={{ cursor: 'grab' }}
              onPointerDown={(e) => {
                e.stopPropagation();
                onFreeNodePointerDown?.(line.id, idx, e);
              }}
            />
          );
        })}
    </g>
  );
}
