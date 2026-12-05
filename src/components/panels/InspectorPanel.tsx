import { useEffect, useState } from 'react';
import { ChevronRight, Copy, Trash2, Unlink, X } from 'lucide-react';
import { resolveBuiltInIcon } from '../../assets/fantasyIcons';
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
import { SymbolPalettePopover } from './SymbolPalettePopover';

const INK_SWATCHES = ['#1C1B1A', '#8E3728', '#2C5E6E', '#6E4B7A', '#8A641B', '#F8F7F4'];
const FILL_SWATCHES = ['#F8F7F4', '#D4846A', '#6EA39B', '#DFC77A', '#89B4C4', '#6E4B7A'];

export function InspectorPanel() {
  const project = useMapStore((s) => s.project);
  const activeEraId = useMapStore((s) => s.activeEraId);
  const selectedFeatureIds = useMapStore((s) => s.selectedFeatureIds);

  const setSelectedFeatureIds = useMapStore((s) => s.setSelectedFeatureIds);
  const updateFeature = useMapStore((s) => s.updateFeature);
  const deleteFeatures = useMapStore((s) => s.deleteFeatures);
  const duplicateFeature = useMapStore((s) => s.duplicateFeature);
  const addCustomIconAsset = useMapStore((s) => s.addCustomIconAsset);

  const [symbolPaletteOpen, setSymbolPaletteOpen] = useState(false);

  const selectedId = selectedFeatureIds.length === 1 ? selectedFeatureIds[0] : null;
  useEffect(() => {
    setSymbolPaletteOpen(false);
  }, [selectedId]);

  // Hidden by default when nothing is selected on the map
  if (selectedFeatureIds.length === 0) {
    return null;
  }

  if (selectedFeatureIds.length > 1) {
    return (
      <aside className="sidebar-right" aria-label="Selection actions">
        <div className="panel-section">
          <div className="panel-heading">
            <h2 className="panel-title">{selectedFeatureIds.length} Selected</h2>
            <button
              type="button"
              className="btn btn-ghost btn-compact"
              aria-label="Close inspector"
              onClick={() => setSelectedFeatureIds([])}
            >
              <X size={16} />
            </button>
          </div>
          <button
            type="button"
            className="btn btn-danger"
            style={{ width: '100%' }}
            onClick={() => deleteFeatures(selectedFeatureIds)}
          >
            <Trash2 size={16} />
            Delete All Selected
          </button>
        </div>
      </aside>
    );
  }

  const selectedFeature = project.features.find(
    (f) => f.id === selectedFeatureIds[0],
  );
  if (!selectedFeature) {
    return null;
  }

  const sortedEras = getSortedEras(project.eras);
  const sortedLayers = getSortedLayers(project.layers);
  const customIconAssets = Object.values(project.assets).filter(
    (a) => a.kind === 'custom-icon',
  );

  const patchFeature = (patch: Partial<MapFeature>) => {
    updateFeature(selectedFeature.id, (f) => ({ ...f, ...patch } as MapFeature));
  };

  const handleUploadCustomIcon = async (file: File, targetIconId: string) => {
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
    updateFeature(targetIconId, (f) =>
      f.type === 'icon' ? { ...f, iconKey: `asset:${assetId}` } : f,
    );
  };

  const renderIconControls = (icon: IconFeature) => {
    const currentDef = resolveBuiltInIcon(icon.iconKey);
    const CurrentIcon = currentDef.component;
    const customSelected = icon.iconKey.startsWith('asset:')
      ? project.assets[icon.iconKey.slice('asset:'.length)]
      : undefined;

    return (
      <>
        <div className="field-group">
          <span className="field-label">Symbol</span>
          <button
            type="button"
            className="btn"
            style={{ width: '100%', justifyContent: 'space-between' }}
            aria-expanded={symbolPaletteOpen}
            onClick={() => setSymbolPaletteOpen((o) => !o)}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              {customSelected ? (
                <img
                  src={customSelected.dataUrl}
                  alt=""
                  style={{ width: 17, height: 17, objectFit: 'contain' }}
                />
              ) : (
                <CurrentIcon size={17} />
              )}
              <span>{customSelected?.name ?? currentDef.label}</span>
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                color: 'var(--ink-secondary)',
                fontSize: '0.875rem',
              }}
            >
              Browse All
              <ChevronRight size={15} />
            </span>
          </button>
        </div>

        {symbolPaletteOpen && (
          <SymbolPalettePopover
            title="Select Symbol"
            selectedKey={icon.iconKey}
            customAssets={customIconAssets}
            onSelect={(key) => {
              patchFeature({ iconKey: key });
            }}
            onUploadCustom={(file) => handleUploadCustomIcon(file, icon.id)}
            onClose={() => setSymbolPaletteOpen(false)}
            style={{
              position: 'fixed',
              right: '322px',
              top: '112px',
            }}
          />
        )}

        <div className="field-row" style={{ marginTop: '0.65rem' }}>
          <label className="field-label">
            Frame
            <select
              className="select"
              value={icon.pinStyle}
              onChange={(e) =>
                patchFeature({ pinStyle: e.target.value as IconFeature['pinStyle'] })
              }
            >
              <option value="circle">Circle</option>
              <option value="badge">Badge</option>
              <option value="shield">Shield</option>
              <option value="bare">Bare Icon</option>
            </select>
          </label>

          <label className="field-label">
            Size ({icon.size}px)
            <input
              type="range"
              min={14}
              max={56}
              value={icon.size}
              onChange={(e) => patchFeature({ size: Number(e.target.value) })}
            />
          </label>
        </div>

        <div className="field-group">
          <span className="field-label">Symbol Color</span>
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
            <span className="field-label">Pin Background</span>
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
                aria-label="Custom pin fill"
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
          <span>Show Label Below Icon</span>
        </label>
      </>
    );
  };

  const renderStraightLineControls = (line: StraightLineFeature) => (
    <>
      <div className="field-row">
        <label className="field-label">
          Style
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
            <option value="glow">Glow</option>
          </select>
        </label>

        <label className="field-label">
          Width ({line.strokeWidth}px)
          <input
            type="range"
            min={1}
            max={10}
            step={0.5}
            value={line.strokeWidth}
            onChange={(e) => patchFeature({ strokeWidth: Number(e.target.value) })}
          />
        </label>
      </div>

      <div className="field-group">
        <span className="field-label">Color</span>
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
        <span>Closed Loop</span>
      </label>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={line.showDistances}
          onChange={(e) => patchFeature({ showDistances: e.target.checked })}
        />
        <span>Show Distances ({project.scale.unit})</span>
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

      <details className="inspector-details">
        <summary>Connected Nodes ({line.nodes.length})</summary>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.45rem' }}>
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
                  padding: '0.25rem 0.45rem',
                  background: 'var(--bg-secondary)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.875rem',
                }}
              >
                <span>
                  {idx + 1}.{' '}
                  {boundIcon
                    ? boundIcon.name
                    : node.kind === 'point'
                      ? `Point (${node.x}, ${node.y})`
                      : 'Missing Icon'}
                </span>
                {node.kind === 'icon' && boundIcon?.type === 'icon' && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-compact"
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
      </details>
    </>
  );

  const renderRegionControls = (region: RegionFeature) => (
    <>
      <div className="field-group">
        <span className="field-label">Fill Color</span>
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
          Opacity ({Math.round(region.fillOpacity * 100)}%)
          <input
            type="range"
            min={0.05}
            max={0.9}
            step={0.05}
            value={region.fillOpacity}
            onChange={(e) => patchFeature({ fillOpacity: Number(e.target.value) })}
          />
        </label>

        <label className="field-label">
          Border
          <select
            className="select"
            value={region.strokeStyle}
            onChange={(e) =>
              patchFeature({
                strokeStyle: e.target.value as 'solid' | 'dashed',
              })
            }
          >
            <option value="solid">Solid</option>
            <option value="dashed">Dashed</option>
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
    </>
  );

  const renderPathControls = (path: PathFeature) => (
    <>
      <div className="field-row">
        <label className="field-label">
          Style
          <select
            className="select"
            value={path.lineStyle}
            onChange={(e) =>
              patchFeature({
                lineStyle: e.target.value as PathFeature['lineStyle'],
              })
            }
          >
            <option value="solid">Solid</option>
            <option value="dashed">Dashed</option>
            <option value="dotted">Dotted</option>
            <option value="river">River</option>
          </select>
        </label>

        <label className="field-label">
          Width ({path.strokeWidth}px)
          <input
            type="range"
            min={1}
            max={10}
            step={0.5}
            value={path.strokeWidth}
            onChange={(e) => patchFeature({ strokeWidth: Number(e.target.value) })}
          />
        </label>
      </div>

      <div className="field-group">
        <span className="field-label">Color</span>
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
        <span>Smooth Curve</span>
      </label>
    </>
  );

  const renderLabelControls = (label: LabelFeature) => (
    <>
      <div className="field-group">
        <label htmlFor="label-text-input" className="field-label">
          Text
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
          Font
          <select
            className="select"
            value={label.fontFamily}
            onChange={(e) =>
              patchFeature({
                fontFamily: e.target.value as LabelFeature['fontFamily'],
              })
            }
          >
            <option value="display">Display</option>
            <option value="serif">Serif</option>
            <option value="italic">Italic</option>
          </select>
        </label>

        <label className="field-label">
          Size ({label.fontSize}px)
          <input
            type="range"
            min={14}
            max={84}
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
          Curve ({label.curveAmount})
          <input
            type="range"
            min={-100}
            max={100}
            value={label.curveAmount}
            onChange={(e) => patchFeature({ curveAmount: Number(e.target.value) })}
          />
        </label>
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
    <aside className="sidebar-right" aria-label="Selected feature inspector">
      <div className="panel-section">
        <div className="panel-heading">
          <h2 className="panel-title" style={{ textTransform: 'capitalize' }}>
            {selectedFeature.type.replace('-', ' ')}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-compact"
            aria-label="Close inspector"
            title="Deselect"
            onClick={() => setSelectedFeatureIds([])}
          >
            <X size={16} />
          </button>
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

        <details className="inspector-details">
          <summary>{sortedEras.length > 0 ? 'Chronology & DM Visibility' : 'DM Visibility'}</summary>
          <div style={{ marginTop: '0.45rem' }}>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={Boolean(selectedFeature.dmOnly)}
                onChange={(e) => patchFeature({ dmOnly: e.target.checked })}
              />
              <span>DM-Only Secret</span>
            </label>

            {sortedEras.length > 0 && (
              <>
                <div className="field-group" style={{ marginTop: '0.4rem' }}>
                  <label htmlFor="feat-era-override" className="field-label">
                    Era Visibility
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
                    <option value="range">Override: Era Range</option>
                  </select>
                </div>

                {selectedFeature.eraSpanOverride?.mode === 'range' && (
                  <div className="field-row">
                    <label className="field-label">
                      From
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
                      To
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
              </>
            )}
          </div>
        </details>

        <details className="inspector-details">
          <summary>Notes & External Link</summary>
          <div style={{ marginTop: '0.45rem', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <textarea
              aria-label="Notes"
              className="textarea"
              placeholder="Cartographer notes…"
              value={selectedFeature.notes ?? ''}
              onChange={(e) => patchFeature({ notes: e.target.value })}
            />
            <input
              type="text"
              aria-label="External ID"
              className="input"
              placeholder="External ID (LegendKeeper)"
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

        <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.9rem' }}>
          <button
            type="button"
            className="btn btn-compact"
            style={{ flex: 1 }}
            onClick={() => duplicateFeature(selectedFeature.id)}
          >
            <Copy size={15} />
            Duplicate
          </button>
          <button
            type="button"
            className="btn btn-danger btn-compact"
            style={{ flex: 1 }}
            onClick={() => deleteFeatures([selectedFeature.id])}
          >
            <Trash2 size={15} />
            Delete
          </button>
        </div>
      </div>
    </aside>
  );
}
