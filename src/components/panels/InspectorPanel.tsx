import type React from 'react';
import { useRef } from 'react';
import { Copy, Trash2, Unlink, Upload } from 'lucide-react';
import { BUILT_IN_ICONS } from '../../assets/fantasyIcons';
import { getSortedEras, getSortedLayers } from '../../model/chronology';
import {
  createId,
  type EraSpan,
  type IconFeature,
  type LabelFeature,
  type MapFeature,
  type PathFeature,
  type RegionFeature,
  type StraightLineFeature,
} from '../../model/schema';
import { useMapStore } from '../../store/useMapStore';

const INK_SWATCHES = ['#231A11', '#8E3728', '#2A5B4E', '#2D4F6C', '#6D3B7A', '#8A641B', '#FAF4E4'];
const FILL_SWATCHES = ['#FAF4E4', '#E8A889', '#A8C39A', '#DFC77A', '#89B4C4', '#C4A0CE', '#6D3B7A'];

export function InspectorPanel() {
  const project = useMapStore((s) => s.project);
  const activeEraId = useMapStore((s) => s.activeEraId);
  const activeTool = useMapStore((s) => s.activeTool);
  const selectedFeatureIds = useMapStore((s) => s.selectedFeatureIds);
  const toolDefaults = useMapStore((s) => s.toolDefaults);

  const updateFeature = useMapStore((s) => s.updateFeature);
  const deleteFeatures = useMapStore((s) => s.deleteFeatures);
  const duplicateFeature = useMapStore((s) => s.duplicateFeature);
  const updateToolDefaults = useMapStore((s) => s.updateToolDefaults);
  const addCustomIconAsset = useMapStore((s) => s.addCustomIconAsset);

  const iconUploadRef = useRef<HTMLInputElement>(null);

  const selectedFeature =
    selectedFeatureIds.length === 1
      ? project.features.find((f) => f.id === selectedFeatureIds[0])
      : undefined;

  const customIconAssets = Object.values(project.assets).filter(
    (a) => a.kind === 'custom-icon',
  );

  const handleUploadCustomIcon = async (
    e: React.ChangeEvent<HTMLInputElement>,
    targetIconId?: string,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read icon file'));
      reader.readAsDataURL(file);
    });

    const assetId = createId();
    addCustomIconAsset({
      id: assetId,
      kind: 'custom-icon',
      name: file.name.replace(/\.[^.]+$/, ''),
      mimeType: file.type || 'image/png',
      dataUrl,
      width: 64,
      height: 64,
    });

    const assetKey = `asset:${assetId}`;
    if (targetIconId) {
      updateFeature(targetIconId, (f) =>
        f.type === 'icon' ? { ...f, iconKey: assetKey } : f,
      );
    } else {
      updateToolDefaults({ iconKey: assetKey });
    }
  };

  if (selectedFeatureIds.length > 1) {
    return (
      <aside className="sidebar sidebar-right" aria-label="Properties inspector">
        <div className="panel-section">
          <h2 className="panel-heading">Selection ({selectedFeatureIds.length} items)</h2>
          <p style={{ marginTop: 0, color: 'var(--ink-secondary)' }}>
            Multiple features are selected.
          </p>
          <button
            type="button"
            className="btn btn-danger"
            style={{ width: '100%' }}
            onClick={() => deleteFeatures(selectedFeatureIds)}
          >
            <Trash2 size={18} />
            Delete All Selected
          </button>
        </div>
      </aside>
    );
  }

  if (!selectedFeature) {
    return (
      <aside className="sidebar sidebar-right" aria-label="Tool presets and details">
        <div className="panel-section">
          <h2 className="panel-heading">Inspector & Defaults</h2>
          <p style={{ margin: '0 0 0.75rem 0', color: 'var(--ink-secondary)' }}>
            Click any item on the map to edit its properties, or configure defaults
            for the active tool below.
          </p>

          {(activeTool === 'icon' || activeTool === 'select') && (
            <>
              <div className="field-group">
                <span className="field-label">Icon Symbol Preset</span>
                <div className="icon-picker-grid">
                  {BUILT_IN_ICONS.slice(0, 12).map((ic) => (
                    <button
                      key={ic.key}
                      type="button"
                      className="icon-choice-btn"
                      aria-pressed={toolDefaults.iconKey === ic.key}
                      onClick={() => updateToolDefaults({ iconKey: ic.key })}
                    >
                      <svg
                        width={22}
                        height={22}
                        viewBox="0 0 24 24"
                        dangerouslySetInnerHTML={{ __html: ic.svgMarkup }}
                      />
                      <span style={{ fontSize: '0.75rem' }}>{ic.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <input
                ref={iconUploadRef}
                type="file"
                accept="image/svg+xml,image/png,image/jpeg"
                style={{ display: 'none' }}
                onChange={(e) => handleUploadCustomIcon(e)}
              />
              <button
                type="button"
                className="btn"
                style={{ width: '100%', marginBottom: '0.75rem' }}
                onClick={() => iconUploadRef.current?.click()}
              >
                <Upload size={17} />
                Upload Custom SVG / PNG Icon
              </button>
            </>
          )}

          {activeTool === 'straight-line' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <label className="field-label">
                Default Line Style
                <select
                  className="select"
                  value={toolDefaults.lineStyle}
                  onChange={(e) =>
                    updateToolDefaults({
                      lineStyle: e.target.value as StraightLineFeature['lineStyle'],
                    })
                  }
                >
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                  <option value="double">Double Border</option>
                  <option value="glow">Arcane Glow</option>
                </select>
              </label>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={toolDefaults.lineShowDistances}
                  onChange={(e) =>
                    updateToolDefaults({ lineShowDistances: e.target.checked })
                  }
                />
                <span>Show Distance Labels ({project.scale.unit})</span>
              </label>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={toolDefaults.lineClosed}
                  onChange={(e) =>
                    updateToolDefaults({ lineClosed: e.target.checked })
                  }
                />
                <span>Close Shape on Enter / Finish</span>
              </label>
            </div>
          )}

          <div
            style={{
              marginTop: '0.75rem',
              paddingTop: '0.75rem',
              borderTop: '1px solid var(--border-warm)',
              fontSize: '0.9rem',
              color: 'var(--ink-secondary)',
            }}
          >
            <strong>Scale:</strong>{' '}
            {(1 / (project.scale.pixelsPerUnit || 1)).toFixed(2)} {project.scale.unit}/px
            <br />
            <strong>Canvas:</strong> {project.canvas.width} × {project.canvas.height} px
          </div>
        </div>
      </aside>
    );
  }

  const sortedEras = getSortedEras(project.eras);
  const sortedLayers = getSortedLayers(project.layers);

  const patchFeature = (patch: Partial<MapFeature>) => {
    updateFeature(selectedFeature.id, (f) => ({ ...f, ...patch } as MapFeature));
  };

  const renderIconControls = (icon: IconFeature) => (
    <>
      <div className="field-group">
        <span className="field-label">Icon Symbol</span>
        <div className="icon-picker-grid">
          {BUILT_IN_ICONS.map((ic) => (
            <button
              key={ic.key}
              type="button"
              className="icon-choice-btn"
              aria-pressed={icon.iconKey === ic.key}
              onClick={() => patchFeature({ iconKey: ic.key })}
            >
              <svg
                width={22}
                height={22}
                viewBox="0 0 24 24"
                dangerouslySetInnerHTML={{ __html: ic.svgMarkup }}
              />
              <span style={{ fontSize: '0.74rem', lineHeight: 1.1 }}>{ic.label}</span>
            </button>
          ))}
          {customIconAssets.map((asset) => {
            const key = `asset:${asset.id}`;
            return (
              <button
                key={asset.id}
                type="button"
                className="icon-choice-btn"
                aria-pressed={icon.iconKey === key}
                onClick={() => patchFeature({ iconKey: key })}
              >
                <img
                  src={asset.dataUrl}
                  alt={asset.name}
                  style={{ width: 22, height: 22, objectFit: 'contain' }}
                />
                <span style={{ fontSize: '0.74rem' }}>{asset.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <input
        ref={iconUploadRef}
        type="file"
        accept="image/svg+xml,image/png,image/jpeg"
        style={{ display: 'none' }}
        onChange={(e) => handleUploadCustomIcon(e, icon.id)}
      />
      <button
        type="button"
        className="btn"
        style={{ width: '100%', marginBottom: '0.75rem' }}
        onClick={() => iconUploadRef.current?.click()}
      >
        <Upload size={17} />
        Upload Custom SVG / PNG
      </button>

      <div className="field-row">
        <label className="field-label">
          Pin Frame
          <select
            className="select"
            value={icon.pinStyle}
            onChange={(e) =>
              patchFeature({ pinStyle: e.target.value as IconFeature['pinStyle'] })
            }
          >
            <option value="circle">Circle Pin</option>
            <option value="badge">Rounded Badge</option>
            <option value="shield">Heraldic Shield</option>
            <option value="bare">No Frame (Bare)</option>
          </select>
        </label>

        <label className="field-label">
          Size ({icon.size}px)
          <input
            type="range"
            min={18}
            max={72}
            value={icon.size}
            onChange={(e) => patchFeature({ size: Number(e.target.value) })}
          />
        </label>
      </div>

      <div className="field-group">
        <span className="field-label">Ink & Symbol Color</span>
        <div className="color-swatches">
          {INK_SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              className={`swatch-btn ${icon.color === c ? 'selected' : ''}`}
              style={{ background: c }}
              aria-label={`Color ${c}`}
              onClick={() => patchFeature({ color: c })}
            />
          ))}
          <input
            type="color"
            aria-label="Custom icon color"
            value={icon.color}
            onChange={(e) => patchFeature({ color: e.target.value })}
          />
        </div>
      </div>

      {icon.pinStyle !== 'bare' && (
        <div className="field-group">
          <span className="field-label">Pin Fill Color</span>
          <div className="color-swatches">
            {FILL_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                className={`swatch-btn ${icon.fillColor === c ? 'selected' : ''}`}
                style={{ background: c }}
                aria-label={`Fill ${c}`}
                onClick={() => patchFeature({ fillColor: c })}
              />
            ))}
            <input
              type="color"
              aria-label="Custom pin fill color"
              value={icon.fillColor}
              onChange={(e) => patchFeature({ fillColor: e.target.value })}
            />
          </div>
        </div>
      )}

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={icon.showLabel}
          onChange={(e) => patchFeature({ showLabel: e.target.checked })}
        />
        <span>Show Name Below Icon</span>
      </label>
    </>
  );

  const renderStraightLineControls = (line: StraightLineFeature) => (
    <>
      <div className="field-row">
        <label className="field-label">
          Line Style
          <select
            className="select"
            value={line.lineStyle}
            onChange={(e) =>
              patchFeature({
                lineStyle: e.target.value as StraightLineFeature['lineStyle'],
              })
            }
          >
            <option value="solid">Solid</option>
            <option value="dashed">Dashed</option>
            <option value="dotted">Dotted</option>
            <option value="double">Double</option>
            <option value="glow">Arcane Glow</option>
          </select>
        </label>

        <label className="field-label">
          Width ({line.strokeWidth}px)
          <input
            type="range"
            min={1}
            max={12}
            step={0.5}
            value={line.strokeWidth}
            onChange={(e) => patchFeature({ strokeWidth: Number(e.target.value) })}
          />
        </label>
      </div>

      <div className="field-group">
        <span className="field-label">Stroke Color</span>
        <div className="color-swatches">
          {INK_SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              className={`swatch-btn ${line.strokeColor === c ? 'selected' : ''}`}
              style={{ background: c }}
              aria-label={`Line color ${c}`}
              onClick={() => patchFeature({ strokeColor: c })}
            />
          ))}
          <input
            type="color"
            aria-label="Custom line color"
            value={line.strokeColor}
            onChange={(e) => patchFeature({ strokeColor: e.target.value })}
          />
        </div>
      </div>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={line.closed}
          onChange={(e) => patchFeature({ closed: e.target.checked })}
        />
        <span>Closed Shape / Loop</span>
      </label>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={line.showDistances}
          onChange={(e) => patchFeature({ showDistances: e.target.checked })}
        />
        <span>Show Segment Distances ({project.scale.unit})</span>
      </label>

      {!line.closed && (
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={Boolean(line.arrowEnd)}
            onChange={(e) => patchFeature({ arrowEnd: e.target.checked })}
          />
          <span>Arrowhead at End</span>
        </label>
      )}

      <div className="field-group" style={{ marginTop: '0.5rem' }}>
        <span className="field-label">Connected Nodes ({line.nodes.length})</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          {line.nodes.map((node, idx) => {
            const boundIcon =
              node.kind === 'icon'
                ? project.features.find((f) => f.id === node.iconId)
                : undefined;
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.3rem 0.5rem',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-warm)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.875rem',
                }}
              >
                <span>
                  {idx + 1}.{' '}
                  {boundIcon
                    ? `Bound: ${boundIcon.name}`
                    : node.kind === 'point'
                      ? `Free (${node.x}, ${node.y})`
                      : 'Missing Icon'}
                </span>
                {node.kind === 'icon' && boundIcon?.type === 'icon' && (
                  <button
                    type="button"
                    className="btn btn-compact"
                    style={{ minHeight: '30px', padding: '0.1rem 0.45rem' }}
                    title="Unbind from icon into a free point"
                    onClick={() => {
                      const next = [...line.nodes];
                      next[idx] = { kind: 'point', x: boundIcon.x, y: boundIcon.y };
                      patchFeature({ nodes: next });
                    }}
                  >
                    <Unlink size={14} />
                    Unbind
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );

  const renderRegionControls = (region: RegionFeature) => (
    <>
      <div className="field-group">
        <span className="field-label">Territory Fill Color</span>
        <div className="color-swatches">
          {FILL_SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              className={`swatch-btn ${region.fillColor === c ? 'selected' : ''}`}
              style={{ background: c }}
              aria-label={`Region fill ${c}`}
              onClick={() => patchFeature({ fillColor: c })}
            />
          ))}
          <input
            type="color"
            aria-label="Custom region fill"
            value={region.fillColor}
            onChange={(e) => patchFeature({ fillColor: e.target.value })}
          />
        </div>
      </div>

      <div className="field-row">
        <label className="field-label">
          Fill Opacity ({Math.round(region.fillOpacity * 100)}%)
          <input
            type="range"
            min={0.05}
            max={0.95}
            step={0.05}
            value={region.fillOpacity}
            onChange={(e) => patchFeature({ fillOpacity: Number(e.target.value) })}
          />
        </label>

        <label className="field-label">
          Border Style
          <select
            className="select"
            value={region.strokeStyle}
            onChange={(e) =>
              patchFeature({
                strokeStyle: e.target.value as 'solid' | 'dashed',
              })
            }
          >
            <option value="solid">Solid Border</option>
            <option value="dashed">Dashed Border</option>
          </select>
        </label>
      </div>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={region.showLabel}
          onChange={(e) => patchFeature({ showLabel: e.target.checked })}
        />
        <span>Show Region Title</span>
      </label>

      {region.showLabel && (
        <label className="field-label">
          Title Size ({region.labelFontSize}px)
          <input
            type="range"
            min={16}
            max={72}
            value={region.labelFontSize}
            onChange={(e) =>
              patchFeature({ labelFontSize: Number(e.target.value) })
            }
          />
        </label>
      )}
    </>
  );

  const renderPathControls = (path: PathFeature) => (
    <>
      <div className="field-row">
        <label className="field-label">
          Path Style
          <select
            className="select"
            value={path.lineStyle}
            onChange={(e) =>
              patchFeature({
                lineStyle: e.target.value as PathFeature['lineStyle'],
              })
            }
          >
            <option value="solid">Solid Road</option>
            <option value="dashed">Dashed Trail</option>
            <option value="dotted">Sea Lane (Dotted)</option>
            <option value="river">River (Haloed)</option>
          </select>
        </label>

        <label className="field-label">
          Width ({path.strokeWidth}px)
          <input
            type="range"
            min={1}
            max={12}
            step={0.5}
            value={path.strokeWidth}
            onChange={(e) => patchFeature({ strokeWidth: Number(e.target.value) })}
          />
        </label>
      </div>

      <div className="field-group">
        <span className="field-label">Stroke Color</span>
        <div className="color-swatches">
          {INK_SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              className={`swatch-btn ${path.strokeColor === c ? 'selected' : ''}`}
              style={{ background: c }}
              aria-label={`Path color ${c}`}
              onClick={() => patchFeature({ strokeColor: c })}
            />
          ))}
          <input
            type="color"
            aria-label="Custom path color"
            value={path.strokeColor}
            onChange={(e) => patchFeature({ strokeColor: e.target.value })}
          />
        </div>
      </div>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={path.smooth}
          onChange={(e) => patchFeature({ smooth: e.target.checked })}
        />
        <span>Smooth Curved Path</span>
      </label>
    </>
  );

  const renderLabelControls = (label: LabelFeature) => (
    <>
      <div className="field-group">
        <label htmlFor="label-text-input" className="field-label">
          Map Text
        </label>
        <input
          id="label-text-input"
          type="text"
          className="input"
          value={label.text}
          onChange={(e) =>
            patchFeature({ text: e.target.value, name: e.target.value || 'Label' })
          }
        />
      </div>

      <div className="field-row">
        <label className="field-label">
          Typography
          <select
            className="select"
            value={label.fontFamily}
            onChange={(e) =>
              patchFeature({
                fontFamily: e.target.value as LabelFeature['fontFamily'],
              })
            }
          >
            <option value="display">Atlas Display</option>
            <option value="serif">Book Serif</option>
            <option value="italic">Sea Italic</option>
          </select>
        </label>

        <label className="field-label">
          Size ({label.fontSize}px)
          <input
            type="range"
            min={16}
            max={96}
            value={label.fontSize}
            onChange={(e) => patchFeature({ fontSize: Number(e.target.value) })}
          />
        </label>
      </div>

      <div className="field-row">
        <label className="field-label">
          Rotation ({label.rotation}°)
          <input
            type="range"
            min={-90}
            max={90}
            value={label.rotation}
            onChange={(e) => patchFeature({ rotation: Number(e.target.value) })}
          />
        </label>

        <label className="field-label">
          Curve Arc ({label.curveAmount})
          <input
            type="range"
            min={-100}
            max={100}
            value={label.curveAmount}
            onChange={(e) => patchFeature({ curveAmount: Number(e.target.value) })}
          />
        </label>
      </div>

      <div className="field-group">
        <span className="field-label">Text Color</span>
        <div className="color-swatches">
          {INK_SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              className={`swatch-btn ${label.color === c ? 'selected' : ''}`}
              style={{ background: c }}
              aria-label={`Text color ${c}`}
              onClick={() => patchFeature({ color: c })}
            />
          ))}
          <input
            type="color"
            aria-label="Custom label color"
            value={label.color}
            onChange={(e) => patchFeature({ color: e.target.value })}
          />
        </div>
      </div>
    </>
  );

  const overrideMode = !selectedFeature.eraSpanOverride
    ? 'inherit'
    : selectedFeature.eraSpanOverride.mode === 'timeless'
      ? 'timeless'
      : 'range';

  const setOverride = (next: EraSpan | null) => {
    patchFeature({ eraSpanOverride: next });
  };

  return (
    <aside className="sidebar sidebar-right" aria-label="Selected feature inspector">
      <div className="panel-section">
        <div className="panel-heading">
          <h2 style={{ margin: 0, fontSize: '0.98rem' }}>Selected Item</h2>
          <span className="badge-era" style={{ textTransform: 'capitalize' }}>
            {selectedFeature.type.replace('-', ' ')}
          </span>
        </div>

        <div className="field-group">
          <label htmlFor="feat-name-input" className="field-label">
            Name
          </label>
          <input
            id="feat-name-input"
            type="text"
            className="input"
            value={selectedFeature.name}
            onChange={(e) => patchFeature({ name: e.target.value })}
          />
        </div>

        <div className="field-group">
          <label htmlFor="feat-layer-select" className="field-label">
            Layer
          </label>
          <select
            id="feat-layer-select"
            className="select"
            value={selectedFeature.layerId}
            onChange={(e) => patchFeature({ layerId: e.target.value })}
          >
            {sortedLayers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        {selectedFeature.type === 'icon' && renderIconControls(selectedFeature)}
        {selectedFeature.type === 'straight-line' &&
          renderStraightLineControls(selectedFeature)}
        {selectedFeature.type === 'region' && renderRegionControls(selectedFeature)}
        {selectedFeature.type === 'path' && renderPathControls(selectedFeature)}
        {selectedFeature.type === 'label' && renderLabelControls(selectedFeature)}

        <hr style={{ border: 0, borderTop: '1px solid var(--border-warm)', margin: '0.9rem 0' }} />

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={Boolean(selectedFeature.dmOnly)}
            onChange={(e) => patchFeature({ dmOnly: e.target.checked })}
          />
          <span>DM-Only Secret (hide from Players)</span>
        </label>

        <div className="field-group" style={{ marginTop: '0.5rem' }}>
          <label htmlFor="feat-era-override" className="field-label">
            Era Visibility Override
          </label>
          <select
            id="feat-era-override"
            className="select"
            value={overrideMode}
            onChange={(e) => {
              const val = e.target.value;
              if (val === 'inherit') setOverride(null);
              else if (val === 'timeless') setOverride({ mode: 'timeless' });
              else {
                setOverride({
                  mode: 'range',
                  startEraId: activeEraId,
                  endEraId: null,
                });
              }
            }}
          >
            <option value="inherit">Inherit from Layer</option>
            <option value="timeless">Override: All Eras</option>
            <option value="range">Override: Specific Era Range</option>
          </select>
        </div>

        {selectedFeature.eraSpanOverride?.mode === 'range' && (
          <div className="field-row">
            <label className="field-label">
              Start
              <select
                className="select"
                value={
                  selectedFeature.eraSpanOverride.startEraId ??
                  sortedEras[0]?.id ??
                  ''
                }
                onChange={(e) =>
                  setOverride({
                    mode: 'range',
                    startEraId: e.target.value,
                    endEraId: selectedFeature.eraSpanOverride?.endEraId ?? null,
                  })
                }
              >
                {sortedEras.map((era) => (
                  <option key={era.id} value={era.id}>
                    {era.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field-label">
              End
              <select
                className="select"
                value={
                  selectedFeature.eraSpanOverride.endEraId ?? '__onward__'
                }
                onChange={(e) =>
                  setOverride({
                    mode: 'range',
                    startEraId:
                      selectedFeature.eraSpanOverride?.startEraId ??
                      sortedEras[0]?.id ??
                      activeEraId,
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
          </div>
        )}

        <div className="field-group">
          <label htmlFor="feat-notes" className="field-label">
            Notes
          </label>
          <textarea
            id="feat-notes"
            className="textarea"
            placeholder="Brief cartographer or campaign notes…"
            value={selectedFeature.notes ?? ''}
            onChange={(e) => patchFeature({ notes: e.target.value })}
          />
        </div>

        <details style={{ marginBottom: '0.85rem' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem' }}>
            External Reference (LegendKeeper / Wiki)
          </summary>
          <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <input
              type="text"
              aria-label="External ID"
              className="input"
              placeholder="External ID (e.g. lk_page_123)"
              value={selectedFeature.externalRef?.id ?? ''}
              onChange={(e) =>
                patchFeature({
                  externalRef: {
                    ...selectedFeature.externalRef,
                    provider: 'legendkeeper',
                    id: e.target.value || undefined,
                  },
                })
              }
            />
            <input
              type="url"
              aria-label="External URL"
              className="input"
              placeholder="https://app.legendkeeper.com/..."
              value={selectedFeature.externalRef?.url ?? ''}
              onChange={(e) =>
                patchFeature({
                  externalRef: {
                    ...selectedFeature.externalRef,
                    provider: 'legendkeeper',
                    url: e.target.value || undefined,
                  },
                })
              }
            />
          </div>
        </details>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            type="button"
            className="btn"
            style={{ flex: 1 }}
            onClick={() => duplicateFeature(selectedFeature.id)}
          >
            <Copy size={16} />
            Duplicate
          </button>
          <button
            type="button"
            className="btn btn-danger"
            style={{ flex: 1 }}
            onClick={() => deleteFeatures([selectedFeature.id])}
          >
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </div>
    </aside>
  );
}
