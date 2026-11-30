import type React from 'react';
import { arcTextPathD } from '../../model/geometry';
import type { ID, LabelFeature } from '../../model/schema';

interface LabelRendererProps {
  label: LabelFeature;
  svgIdPrefix: string;
  isSelected: boolean;
  interactive: boolean;
  canEdit: boolean;
  onPointerDown?: (labelId: ID, e: React.PointerEvent) => void;
}

function getFontFamilyCss(family: LabelFeature['fontFamily']): string {
  switch (family) {
    case 'display':
      return "'Cinzel', Georgia, serif";
    case 'italic':
    case 'serif':
      return "'EB Garamond', Georgia, serif";
  }
}

export function LabelRenderer({
  label,
  svgIdPrefix,
  isSelected,
  interactive,
  canEdit,
  onPointerDown,
}: LabelRendererProps) {
  const pathId = `${svgIdPrefix}-label-arc-${label.id}`;
  const isCurved = Math.abs(label.curveAmount) >= 3;
  const estWidth = Math.max(120, label.text.length * label.fontSize * 0.65);

  return (
    <g
      data-feature-id={label.id}
      transform={`translate(${label.x.toFixed(1)}, ${label.y.toFixed(1)}) rotate(${label.rotation})`}
      style={{ cursor: interactive ? (canEdit ? 'grab' : 'pointer') : undefined }}
      onPointerDown={
        interactive
          ? (e) => {
              e.stopPropagation();
              onPointerDown?.(label.id, e);
            }
          : undefined
      }
    >
      {isSelected && (
        <rect
          x={-estWidth / 2 - 12}
          y={-label.fontSize * 0.8}
          width={estWidth + 24}
          height={label.fontSize * 1.6}
          rx={8}
          fill="rgba(42, 91, 78, 0.1)"
          stroke="#2A5B4E"
          strokeWidth={2}
          strokeDasharray="6 4"
        />
      )}

      {isCurved ? (
        <>
          <defs>
            <path
              id={pathId}
              d={arcTextPathD(estWidth, label.curveAmount)}
              fill="none"
            />
          </defs>
          <text
            fontFamily={getFontFamilyCss(label.fontFamily)}
            fontSize={label.fontSize}
            fontStyle={label.fontFamily === 'italic' ? 'italic' : 'normal'}
            fontWeight={label.fontFamily === 'display' ? 700 : 600}
            letterSpacing={label.letterSpacing}
            fill={label.color}
            stroke={label.haloColor}
            strokeWidth={5}
            strokeOpacity={0.84}
            paintOrder="stroke"
          >
            <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
              {label.text}
            </textPath>
          </text>
        </>
      ) : (
        <text
          x={0}
          y={0}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily={getFontFamilyCss(label.fontFamily)}
          fontSize={label.fontSize}
          fontStyle={label.fontFamily === 'italic' ? 'italic' : 'normal'}
          fontWeight={label.fontFamily === 'display' ? 700 : 600}
          letterSpacing={label.letterSpacing}
          fill={label.color}
          stroke={label.haloColor}
          strokeWidth={5}
          strokeOpacity={0.84}
          paintOrder="stroke"
        >
          {label.text}
        </text>
      )}
    </g>
  );
}
