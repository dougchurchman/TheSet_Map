import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CopyPlus,
  Eye,
  EyeOff,
  Lock,
  Plus,
  ShieldAlert,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  formatEraSpanSummary,
  getSortedEras,
  getSortedLayers,
  isEraInSpan,
} from '../../model/chronology';
import type { EraSpan, ID, Layer } from '../../model/schema';
import { useMapStore } from '../../store/useMapStore';

export function LayerPanel() {
  const project = useMapStore((s) => s.project);
  const activeEraId = useMapStore((s) => s.activeEraId);
  const activeLayerId = useMapStore((s) => s.activeLayerId);
  const showOtherEraLayers = useMapStore((s) => s.showOtherEraLayers);

  const setActiveLayer = useMapStore((s) => s.setActiveLayer);
  const setShowOtherEraLayers = useMapStore((s) => s.setShowOtherEraLayers);
  const addLayer = useMapStore((s) => s.addLayer);
  const updateLayer = useMapStore((s) => s.updateLayer);
  const moveLayer = useMapStore((s) => s.moveLayer);
  const deleteLayer = useMapStore((s) => s.deleteLayer);
  const cloneLayerToTargetEra = useMapStore((s) => s.cloneLayerToTargetEra);

  const [expandedLayerId, setExpandedLayerId] = useState<ID | null>(null);
  const [cloneTargetByLayer, setCloneTargetByLayer] = useState<Record<ID, ID>>({});

  const sortedEras = getSortedEras(project.eras);
  // Display top-to-bottom (highest z-order first)
  const layersTopDown = [...getSortedLayers(project.layers)].reverse();

  const handleAddLayer = () => {
    addLayer(`New Layer ${project.layers.length + 1}`, {
      mode: 'range',
      startEraId: activeEraId,
      endEraId: activeEraId,
    });
  };

  const renderEraSpanEditor = (layer: Layer) => {
    const spanMode =
      layer.eraSpan.mode === 'timeless'
        ? 'timeless'
        : layer.eraSpan.startEraId === layer.eraSpan.endEraId
          ? 'single'
          : 'range';

    const updateSpan = (next: EraSpan) => {
      updateLayer(layer.id, { eraSpan: next });
    };

    return (
      <div
        style={{
          paddingTop: '0.5rem',
          borderTop: '1px dashed var(--border-warm)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.45rem',
        }}
      >
        <label className="field-label">
          Layer Name
          <input
            type="text"
            className="input"
            style={{ marginTop: '0.2rem', minHeight: '36px' }}
            value={layer.name}
            onChange={(e) => updateLayer(layer.id, { name: e.target.value })}
          />
        </label>

        <label className="field-label">
          Opacity ({Math.round(layer.opacity * 100)}%)
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            style={{ width: '100%' }}
            value={layer.opacity}
            onChange={(e) =>
              updateLayer(layer.id, { opacity: Number(e.target.value) })
            }
          />
        </label>

        <label className="field-label">
          Chronological Scope
          <select
            className="select"
            style={{ marginTop: '0.2rem', minHeight: '36px' }}
            value={spanMode}
            onChange={(e) => {
              const mode = e.target.value;
              if (mode === 'timeless') {
                updateSpan({ mode: 'timeless' });
              } else if (mode === 'single') {
                updateSpan({
                  mode: 'range',
                  startEraId: activeEraId,
                  endEraId: activeEraId,
                });
              } else {
                updateSpan({
                  mode: 'range',
                  startEraId: layer.eraSpan.startEraId ?? activeEraId,
                  endEraId: null,
                });
              }
            }}
          >
            <option value="timeless">Timeless (All Eras)</option>
            <option value="single">Single Era Only</option>
            <option value="range">Era Range</option>
          </select>
        </label>

        {layer.eraSpan.mode === 'range' && (
          <div className="field-row" style={{ marginBottom: 0 }}>
            <label className="field-label">
              Start Era
              <select
                className="select"
                style={{ marginTop: '0.2rem', minHeight: '36px' }}
                value={layer.eraSpan.startEraId ?? sortedEras[0]?.id ?? ''}
                onChange={(e) => {
                  const startId = e.target.value;
                  updateSpan({
                    mode: 'range',
                    startEraId: startId,
                    endEraId:
                      spanMode === 'single' ? startId : layer.eraSpan.endEraId,
                  });
                }}
              >
                {sortedEras.map((era) => (
                  <option key={era.id} value={era.id}>
                    {era.name}
                  </option>
                ))}
              </select>
            </label>

            {spanMode === 'range' && (
              <label className="field-label">
                End Era
                <select
                  className="select"
                  style={{ marginTop: '0.2rem', minHeight: '36px' }}
                  value={layer.eraSpan.endEraId ?? '__onward__'}
                  onChange={(e) =>
                    updateSpan({
                      mode: 'range',
                      startEraId:
                        layer.eraSpan.startEraId ?? sortedEras[0]?.id ?? activeEraId,
                      endEraId:
                        e.target.value === '__onward__' ? null : e.target.value,
                    })
                  }
                >
                  <option value="__onward__">Onward (All Later)</option>
                  {sortedEras.map((era) => (
                    <option key={era.id} value={era.id}>
                      {era.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        )}

        {/* Clone Layer to another Era */}
        {sortedEras.length > 1 && (
          <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
            <select
              aria-label="Target era for cloning"
              className="select"
              style={{ minHeight: '36px', flex: 1 }}
              value={
                cloneTargetByLayer[layer.id] ??
                sortedEras.find((e) => e.id !== activeEraId)?.id ??
                sortedEras[0]?.id ??
                ''
              }
              onChange={(e) =>
                setCloneTargetByLayer((prev) => ({
                  ...prev,
                  [layer.id]: e.target.value,
                }))
              }
            >
              {sortedEras.map((era) => (
                <option key={era.id} value={era.id}>
                  {era.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-compact"
              onClick={() => {
                const targetId =
                  cloneTargetByLayer[layer.id] ??
                  sortedEras.find((e) => e.id !== activeEraId)?.id ??
                  sortedEras[0]?.id;
                if (targetId) cloneLayerToTargetEra(layer.id, targetId);
              }}
            >
              <CopyPlus size={16} />
              Clone
            </button>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.4rem' }}>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <button
              type="button"
              className="btn btn-compact"
              title="Move Layer Up (Forward)"
              onClick={() => moveLayer(layer.id, 1)}
            >
              <ArrowUp size={16} />
              Up
            </button>
            <button
              type="button"
              className="btn btn-compact"
              title="Move Layer Down (Back)"
              onClick={() => moveLayer(layer.id, -1)}
            >
              <ArrowDown size={16} />
              Down
            </button>
          </div>
          {project.layers.length > 1 && (
            <button
              type="button"
              className="btn btn-compact btn-danger"
              onClick={() => deleteLayer(layer.id)}
            >
              <Trash2 size={16} />
              Delete
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <section className="panel-section" style={{ flex: 1 }} aria-label="Map layers">
      <div className="panel-heading">
        <h2 style={{ margin: 0, fontSize: '0.98rem' }}>Layers</h2>
        <button
          type="button"
          className="btn btn-compact btn-atlas"
          onClick={handleAddLayer}
        >
          <Plus size={16} />
          Add Layer
        </button>
      </div>

      <label className="checkbox-row" style={{ marginBottom: '0.6rem', minHeight: '34px' }}>
        <input
          type="checkbox"
          checked={showOtherEraLayers}
          onChange={(e) => setShowOtherEraLayers(e.target.checked)}
        />
        <span>Show layers from other Eras</span>
      </label>

      <div className="layer-list">
        {layersTopDown.map((layer) => {
          const inCurrentEra = isEraInSpan(
            activeEraId,
            layer.eraSpan,
            project.eras,
          );
          if (!showOtherEraLayers && !inCurrentEra) {
            return null;
          }

          const isActive = layer.id === activeLayerId;
          const isExpanded = expandedLayerId === layer.id;
          const count = project.features.filter((f) => f.layerId === layer.id).length;

          return (
            <div
              key={layer.id}
              className={`layer-card ${isActive ? 'active' : ''} ${!inCurrentEra ? 'inactive-era' : ''}`}
            >
              <div className="layer-row">
                <button
                  type="button"
                  className="layer-name-btn"
                  onClick={() => setActiveLayer(layer.id)}
                  title={`${layer.name} (${count} items)`}
                >
                  {layer.name}
                </button>
                <button
                  type="button"
                  className="btn btn-compact"
                  style={{ minHeight: '34px', padding: '0.2rem 0.5rem' }}
                  onClick={() =>
                    setExpandedLayerId(isExpanded ? null : layer.id)
                  }
                >
                  {isExpanded ? 'Done' : 'Options'}
                </button>
              </div>

              <div className="layer-row" style={{ flexWrap: 'wrap' }}>
                <span className="badge-era">
                  {formatEraSpanSummary(layer.eraSpan, project.eras)}
                </span>
                {layer.dmOnly && (
                  <span className="badge-dm">
                    <ShieldAlert size={14} />
                    DM Only
                  </span>
                )}
              </div>

              <div className="layer-row">
                <button
                  type="button"
                  className="btn btn-compact"
                  style={{ minHeight: '34px', flex: 1 }}
                  aria-label={layer.visible ? 'Hide layer' : 'Show layer'}
                  onClick={() =>
                    updateLayer(layer.id, { visible: !layer.visible })
                  }
                >
                  {layer.visible ? <Eye size={16} /> : <EyeOff size={16} />}
                  {layer.visible ? 'Shown' : 'Hidden'}
                </button>
                <button
                  type="button"
                  className="btn btn-compact"
                  style={{ minHeight: '34px' }}
                  aria-label={layer.locked ? 'Unlock layer' : 'Lock layer'}
                  onClick={() =>
                    updateLayer(layer.id, { locked: !layer.locked })
                  }
                >
                  {layer.locked ? <Lock size={16} /> : <Unlock size={16} />}
                </button>
                <button
                  type="button"
                  className="btn btn-compact"
                  style={{
                    minHeight: '34px',
                    background: layer.dmOnly ? 'var(--accent-dm-soft)' : undefined,
                    borderColor: layer.dmOnly ? 'var(--accent-dm)' : undefined,
                  }}
                  title="Hide from Player Presentation Mode & player exports"
                  onClick={() =>
                    updateLayer(layer.id, { dmOnly: !layer.dmOnly })
                  }
                >
                  <ShieldAlert size={16} />
                  DM
                </button>
              </div>

              {isExpanded && renderEraSpanEditor(layer)}
            </div>
          );
        })}
      </div>
    </section>
  );
}
