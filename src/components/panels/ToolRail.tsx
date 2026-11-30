import {
  Hand,
  Hexagon,
  MapPin,
  MousePointer,
  Pentagon,
  Ruler,
  Spline,
  Type,
  Waypoints,
} from 'lucide-react';
import { useMapStore, type ToolId } from '../../store/useMapStore';

const TOOLS: Array<{
  id: ToolId;
  label: string;
  icon: typeof MousePointer;
}> = [
  { id: 'select', label: 'Select', icon: MousePointer },
  { id: 'pan', label: 'Pan Map', icon: Hand },
  { id: 'icon', label: 'Place Icon', icon: MapPin },
  { id: 'straight-line', label: 'Straight Line', icon: Waypoints },
  { id: 'region', label: 'Region', icon: Pentagon },
  { id: 'path', label: 'Curved Path', icon: Spline },
  { id: 'label', label: 'Map Label', icon: Type },
  { id: 'calibrate-scale', label: 'Set Scale', icon: Ruler },
];

export function ToolRail() {
  const activeTool = useMapStore((s) => s.activeTool);
  const setActiveTool = useMapStore((s) => s.setActiveTool);
  const project = useMapStore((s) => s.project);
  const updateGrid = useMapStore((s) => s.updateGrid);
  const updateScale = useMapStore((s) => s.updateScale);

  return (
    <section className="panel-section" aria-label="Cartography tools">
      <h2 className="panel-heading">Cartography Tools</h2>
      <div className="tool-grid">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.id}
              type="button"
              className="tool-btn"
              aria-pressed={activeTool === tool.id}
              onClick={() => setActiveTool(tool.id)}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{tool.label}</span>
            </button>
          );
        })}
      </div>

      <div
        style={{
          marginTop: '0.75rem',
          paddingTop: '0.65rem',
          borderTop: '1px solid var(--border-warm)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.5rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Hexagon size={18} color="var(--ink-secondary)" aria-hidden="true" />
          <label htmlFor="grid-type-select" className="field-label" style={{ minWidth: '48px' }}>
            Grid:
          </label>
          <select
            id="grid-type-select"
            className="select"
            style={{ minHeight: '38px' }}
            value={project.grid.type}
            onChange={(e) =>
              updateGrid({ type: e.target.value as 'none' | 'square' | 'hex' })
            }
          >
            <option value="none">No Grid</option>
            <option value="hex">Hex Grid</option>
            <option value="square">Square Grid</option>
          </select>
        </div>

        {project.grid.type !== 'none' && (
          <div className="field-row" style={{ marginBottom: 0 }}>
            <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>
              Cell ({project.scale.unit})
              <input
                type="number"
                min={10}
                className="input"
                style={{ marginTop: '0.2rem', minHeight: '36px' }}
                value={project.grid.cellSizeUnits}
                onChange={(e) =>
                  updateGrid({ cellSizeUnits: Math.max(10, Number(e.target.value) || 50) })
                }
              />
            </label>
            <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>
              Grid Opacity
              <input
                type="range"
                min={0.05}
                max={0.8}
                step={0.05}
                style={{ width: '100%', marginTop: '0.55rem' }}
                value={project.grid.opacity}
                onChange={(e) => updateGrid({ opacity: Number(e.target.value) })}
              />
            </label>
          </div>
        )}

        <label className="checkbox-row" style={{ minHeight: '34px' }}>
          <input
            type="checkbox"
            checked={project.scale.showScaleBar}
            onChange={(e) => updateScale({ showScaleBar: e.target.checked })}
          />
          <span>Show Scale Bar ({project.scale.unit})</span>
        </label>
      </div>
    </section>
  );
}
