import type React from 'react';
import { BUILT_IN_ICON_MAP } from '../../assets/fantasyIcons';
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
  const builtIn = !customAsset ? BUILT_IN_ICON_MAP.get(icon.iconKey) : undefined;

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
          r={pinRadius + 8}
          fill="rgba(42, 91, 78, 0.16)"
          stroke="#2A5B4E"
          strokeWidth={3}
        />
      )}

      {/* Selection ring */}
      {isSelected && (
        <circle
          cx={0}
          cy={0}
          r={pinRadius + 6}
          fill="none"
          stroke="#2A5B4E"
          strokeWidth={3}
          strokeDasharray="5 3"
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
          strokeWidth={2.2}
        />
      )}

      {icon.pinStyle === 'badge' && (
        <rect
          x={-pinRadius}
          y={-pinRadius}
          width={pinRadius * 2}
          height={pinRadius * 2}
          rx={8}
          fill={icon.fillColor}
          stroke={icon.color}
          strokeWidth={2.2}
        />
      )}

      {icon.pinStyle === 'shield' && (
        <path
          d={`M ${-pinRadius} ${-pinRadius * 0.85} H ${pinRadius} V ${pinRadius * 0.15} C ${pinRadius} ${pinRadius * 0.78}, 0 ${pinRadius * 1.15}, 0 ${pinRadius * 1.15} C 0 ${pinRadius * 1.15}, ${-pinRadius} ${pinRadius * 0.78}, ${-pinRadius} ${pinRadius * 0.15} Z`}
          fill={icon.fillColor}
          stroke={icon.color}
          strokeWidth={2.2}
        />
      )}

      {/* Built-in SVG icon or Custom uploaded image */}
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
        <svg
          x={-half}
          y={-half}
          width={icon.size}
          height={icon.size}
          viewBox="0 0 24 24"
          color={icon.color}
          overflow="visible"
          dangerouslySetInnerHTML={{
            __html: builtIn?.svgMarkup ?? BUILT_IN_ICON_MAP.get('sun-gear')!.svgMarkup,
          }}
        />
      )}

      {icon.showLabel && icon.name && (
        <text
          x={0}
          y={icon.labelOffsetY}
          textAnchor="middle"
          dominantBaseline="hanging"
          fontFamily="'Source Sans 3', sans-serif"
          fontSize={16}
          fontWeight={700}
          fill="#231A11"
          stroke="#F6F0E2"
          strokeWidth={4}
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
