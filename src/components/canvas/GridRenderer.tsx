import { useMemo } from 'react';
import {
  generateHexGridPaths,
  generateSquareGridLines,
} from '../../model/geometry';
import type { MapProject } from '../../model/schema';

interface GridRendererProps {
  project: MapProject;
}

export function GridRenderer({ project }: GridRendererProps) {
  const { grid, canvas, scale } = project;
  const cellPx = Math.max(20, grid.cellSizeUnits * scale.pixelsPerUnit);

  const squareLines = useMemo(() => {
    if (grid.type !== 'square') return [];
    return generateSquareGridLines(canvas.width, canvas.height, cellPx);
  }, [grid.type, canvas.width, canvas.height, cellPx]);

  const hexPaths = useMemo(() => {
    if (grid.type !== 'hex') return [];
    return generateHexGridPaths(canvas.width, canvas.height, cellPx);
  }, [grid.type, canvas.width, canvas.height, cellPx]);

  if (grid.type === 'none') {
    return null;
  }

  return (
    <g
      className="map-grid-layer"
      opacity={grid.opacity}
      stroke={grid.color}
      strokeWidth={1.25}
      fill="none"
      pointerEvents="none"
    >
      {grid.type === 'square' &&
        squareLines.map((line, i) => (
          <line
            key={i}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
          />
        ))}
      {grid.type === 'hex' &&
        hexPaths.map((d, i) => <path key={i} d={d} />)}
    </g>
  );
}
