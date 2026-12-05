import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CopyPlus,
  Eye,
  EyeOff,
  Lock,
  MoreHorizontal,
  Plus,
  Trash2,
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
  const layersTopDown = [...getSortedLayers(project.layers)].reverse();

  const handleAddLayer = () => {
    addLayer(
      `Layer ${project.layers.length + 1}`,
      sortedEras.length > 0
        ? {
            mode: 'range',
            startEraId: activeEraId,
            endEraId: activeEraId,
          }
        : { mode: 'timeless' },
    );
  };

  const renderLayerOptions = (layer: Layer) => {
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
      <div className="layer-options-drawer">
        <label className="field-label">
          Name
          <input
            type="text"
            className="input"
            style={{ marginTop: '0.2rem' }}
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

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={layer.locked}
              onChange={(e) => updateLayer(layer.id, { locked: e.target.checked })}
            />
            <span>Lock</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={layer.dmOnly}
              onChange={(e) => updateLayer(layer.id, { dmOnly: e.target.checked })}
            />
            <span>DM Only</span>
          </label>
        </div>

        {sortedEras.length > 0 && (
          <label className="field-label">
            Era Scope
            <select
              className="select"
              style={{ marginTop: '0.2rem' }}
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
              <option value="timeless">All Eras</option>
              <option value="single">Single Era Only</option>
              <option value="range">Era Range</option>
            </select>
          </label>
        )}

        {sortedEras.length > 0 && layer.eraSpan.mode === 'range' && (
          <div className="field-row" style={{ marginBottom: 0 }}>
            <label className="field-label">
              From
              <select
                className="select"
                style={{ marginTop: '0.2rem' }}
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
                To
                <select
                  className="select"
                  style={{ marginTop: '0.2rem' }}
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
                  <option value="__onward__">Onward</option>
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

        {sortedEras.length > 1 && (
          <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
            <select
              aria-label="Target era for cloning"
              className="select"
              style={{ flex: 1 }}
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
              <CopyPlus size={15} />
              Clone
            </button>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.25rem' }}>
          <div style={{ display: 'flex', gap: '0.2rem' }}>
            <button
              type="button"
              className="btn btn-ghost btn-compact"
              title="Move Up"
              onClick={() => moveLayer(layer.id, 1)}
            >
              <ArrowUp size={15} />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-compact"
              title="Move Down"
              onClick={() => moveLayer(layer.id, -1)}
            >
              <ArrowDown size={15} />
            </button>
          </div>
          {project.layers.length > 1 && (
            <button
              type="button"
              className="btn btn-danger btn-compact"
              onClick={() => deleteLayer(layer.id)}
            >
              <Trash2 size={15} />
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
        <h2 className="panel-title">Layers</h2>
        <button
          type="button"
          className="btn btn-ghost btn-compact"
          onClick={handleAddLayer}
          title="Add new layer"
        >
          <Plus size={16} />
          New
        </button>
      </div>

      <div className="layer-list">
        {project.layers.length === 0 && (
          <div
            style={{
              padding: '0.85rem 0.75rem',
              borderRadius: '8px',
              border: '1px dashed var(--border-subtle)',
              color: 'var(--ink-secondary)',
              fontSize: '0.875rem',
              lineHeight: 1.45,
            }}
          >
            <div style={{ marginBottom: '0.55rem' }}>
              No layers yet. Add a layer when you are ready to draw or place markers.
            </div>
            <button
              type="button"
              className="btn btn-primary btn-compact"
              onClick={handleAddLayer}
            >
              <Plus size={15} />
              Create First Layer
            </button>
          </div>
        )}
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

          return (
            <div
              key={layer.id}
              className={`layer-item ${isActive ? 'active' : ''} ${!inCurrentEra ? 'inactive-era' : ''}`}
            >
              <div className="layer-row-main">
                {layer.dmOnly && (
                  <span
                    className="dm-dot"
                    title="DM Only (hidden from Players)"
                  />
                )}
                {layer.locked && (
                  <Lock size={14} color="var(--ink-muted)" aria-label="Locked" />
                )}

                <button
                  type="button"
                  className="layer-name-btn"
                  onClick={() => setActiveLayer(layer.id)}
                  title={`${layer.name} — ${formatEraSpanSummary(layer.eraSpan, project.eras)}`}
                >
                  {layer.name}
                </button>

                <div className="layer-hover-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-compact"
                    style={{ minHeight: '28px', padding: '0 0.3rem' }}
                    aria-label={layer.visible ? 'Hide layer' : 'Show layer'}
                    onClick={() =>
                      updateLayer(layer.id, { visible: !layer.visible })
                    }
                  >
                    {layer.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-compact"
                    style={{ minHeight: '28px', padding: '0 0.3rem' }}
                    aria-label={`Layer options for ${layer.name}`}
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpandedLayerId(isExpanded ? null : layer.id)
                    }
                  >
                    <MoreHorizontal size={15} />
                  </button>
                </div>
              </div>

              {!inCurrentEra && (
                <div className="era-tag-subtle">
                  {formatEraSpanSummary(layer.eraSpan, project.eras)}
                </div>
              )}

              {isExpanded && renderLayerOptions(layer)}
            </div>
          );
        })}
      </div>

      {sortedEras.length > 0 && (
        <div style={{ marginTop: '0.65rem', paddingTop: '0.4rem', borderTop: '1px solid var(--border-hairline)' }}>
          <label className="checkbox-row" style={{ color: 'var(--ink-secondary)', fontSize: '0.875rem' }}>
            <input
              type="checkbox"
              checked={showOtherEraLayers}
              onChange={(e) => setShowOtherEraLayers(e.target.checked)}
            />
            <span>Show inactive Era layers</span>
          </label>
        </div>
      )}
    </section>
  );
}
