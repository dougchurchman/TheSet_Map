import type React from 'react';
import { resolveBuiltInIcon } from '../../assets/fantasyIcons';
import type { IconFeature, ID, MapAsset } from '../../model/schema';

interface IconLayerRendererProps {
  icon: IconFeature;
  assets: Record<ID, MapAsset>;
  isSelected: boolean;
  isSnapTarget: boolean;
  interactive: boolean;
  canEdit: boolean;
  onPointerDown?: (iconId: ID, e: React.PointerEvent) => void;
}

export function IconLayerRenderer({
  icon,
  assets,
  isSelected,
  isSnapTarget,
  interactive,
  canEdit,
  onPointerDown,
}: IconLayerRendererProps) {
  const half = icon.size / 2;
  const customAsset = icon.iconKey.startsWith('asset:')
    ? assets[icon.iconKey.slice('asset:'.length)]
    : undefined;
  const builtIn = !customAsset ? resolveBuiltInIcon(icon.iconKey) : undefined;
  const IconComponent = builtIn?.component;

  const pinRadius = half + 5;

  return (
    <g
      data-feature-id={icon.id}
      transform={`translate(${icon.x.toFixed(1)}, ${icon.y.toFixed(1)})`}
      style={{
        cursor: interactive ? (canEdit ? 'grab' : 'pointer') : undefined,
      }}
      onPointerDown={
        interactive
          ? (e) => {
              e.stopPropagation();
              onPointerDown?.(icon.id, e);
            }
          : undefined
      }
    >
      {/* Magnetic snap highlight for straight-line tool */}
      {isSnapTarget && (
        <circle
          cx={0}
          cy={0}
          r={pinRadius + 7}
          fill="rgba(44, 94, 110, 0.16)"
          stroke="#2C5E6E"
          strokeWidth={2.5}
        />
      )}

      {/* Selection ring */}
      {isSelected && (
        <circle
          cx={0}
          cy={0}
          r={pinRadius + 5}
          fill="none"
          stroke="#2C5E6E"
          strokeWidth={2.2}
          strokeDasharray="4 3"
        />
      )}

      {/* Pin backing shape */}
      {icon.pinStyle === 'circle' && (
        <circle
          cx={0}
          cy={0}
          r={pinRadius}
          fill={icon.fillColor}
          stroke={icon.color}
          strokeWidth={1.8}
        />
      )}

      {icon.pinStyle === 'badge' && (
        <rect
          x={-pinRadius}
          y={-pinRadius}
          width={pinRadius * 2}
          height={pinRadius * 2}
          rx={7}
          fill={icon.fillColor}
          stroke={icon.color}
          strokeWidth={1.8}
        />
      )}

      {icon.pinStyle === 'shield' && (
        <path
          d={`M ${-pinRadius} ${-pinRadius * 0.85} H ${pinRadius} V ${pinRadius * 0.15} C ${pinRadius} ${pinRadius * 0.78}, 0 ${pinRadius * 1.15}, 0 ${pinRadius * 1.15} C 0 ${pinRadius * 1.15}, ${-pinRadius} ${pinRadius * 0.78}, ${-pinRadius} ${pinRadius * 0.15} Z`}
          fill={icon.fillColor}
          stroke={icon.color}
          strokeWidth={1.8}
        />
      )}

      {/* Clean Lucide cartographic icon or custom uploaded image */}
      {customAsset ? (
        <image
          href={customAsset.dataUrl}
          x={-half}
          y={-half}
          width={icon.size}
          height={icon.size}
          preserveAspectRatio="xMidYMid meet"
        />
      ) : (
        IconComponent && (
          <IconComponent
            x={-half * 0.78}
            y={-half * 0.78}
            width={icon.size * 0.78}
            height={icon.size * 0.78}
            color={icon.color}
            strokeWidth={2}
          />
        )
      )}

      {icon.showLabel && icon.name && (
        <text
          x={0}
          y={icon.labelOffsetY}
          textAnchor="middle"
          dominantBaseline="hanging"
          fontFamily="'Source Sans 3', sans-serif"
          fontSize={13}
          fontWeight={600}
          fill="#1C1B1A"
          stroke="#F8F7F4"
          strokeWidth={3.5}
          strokeOpacity={0.9}
          paintOrder="stroke"
          pointerEvents="none"
        >
          {icon.name}
        </text>
      )}
    </g>
  );
}
