import type React from 'react';
import { useState } from 'react';
import { Image as ImageIcon, Trash2 } from 'lucide-react';
import { resolveBaseMapForEra } from '../../model/chronology';
import { createId, type MapAsset } from '../../model/schema';
import { useMapStore } from '../../store/useMapStore';
import { AtlasDialog } from './AtlasDialog';

interface BaseMapModalProps {
  open: boolean;
  onClose: () => void;
}

async function readImageFileAsAsset(file: File): Promise<MapAsset> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.readAsDataURL(file);
  });

  const dims = await new Promise<{ width: number; height: number }>((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || 2000,
        height: img.naturalHeight || 1120,
      });
    img.onerror = () => resolve({ width: 2000, height: 1120 });
    img.src = dataUrl;
  });

  return {
    id: createId(),
    kind: 'base-map',
    name: file.name,
    mimeType: file.type || 'image/png',
    dataUrl,
    width: dims.width,
    height: dims.height,
  };
}

export function BaseMapModal({ open, onClose }: BaseMapModalProps) {
  const project = useMapStore((s) => s.project);
  const activeEraId = useMapStore((s) => s.activeEraId);
  const setDefaultBaseMap = useMapStore((s) => s.setDefaultBaseMap);
  const setEraBaseMap = useMapStore((s) => s.setEraBaseMap);

  const [scope, setScope] = useState<'default' | 'era'>('default');
  const [error, setError] = useState<string | null>(null);

  const activeEra = project.eras.find((e) => e.id === activeEraId);
  const resolvedBase = resolveBaseMapForEra(project, activeEraId);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const asset = await readImageFileAsAsset(file);
      if (scope === 'default') {
        setDefaultBaseMap(asset);
      } else {
        setEraBaseMap(activeEraId, asset);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load image.');
    }
  };

  return (
    <AtlasDialog
      open={open}
      onClose={onClose}
      title="Base Map (PNG, JPG, or SVG)"
      width="560px"
    >
      <p style={{ marginTop: 0 }}>
        Import an image or SVG exported from <strong>Azgaar Fantasy Map Generator</strong>{' '}
        or another cartography tool.
      </p>

      <div className="field-group">
        <span className="field-label">Apply Imported Map To:</span>
        <label className="checkbox-row">
          <input
            type="radio"
            name="base-map-scope"
            checked={scope === 'default'}
            onChange={() => setScope('default')}
          />
          <span>Project Default Base Map (resizes canvas to match image)</span>
        </label>
        {activeEra && (
          <label className="checkbox-row">
            <input
              type="radio"
              name="base-map-scope"
              checked={scope === 'era'}
              onChange={() => setScope('era')}
            />
            <span>
              Current Era Only: <strong>{activeEra.name}</strong> (great for cataclysms)
            </span>
          </label>
        )}
      </div>

      <label
        className="btn btn-primary"
        style={{ width: '100%', cursor: 'pointer', marginBottom: '0.9rem' }}
      >
        <ImageIcon size={18} />
        <span>Choose PNG, JPG, or SVG File…</span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml,.svg,.png,.jpg,.jpeg"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
      </label>

      {error && (
        <p style={{ color: 'var(--danger)', fontWeight: 700 }}>{error}</p>
      )}

      {resolvedBase && (
        <div
          style={{
            padding: '0.75rem',
            background: 'var(--bg-card)',
            border: '1.5px solid var(--border-warm)',
            borderRadius: 'var(--radius-sm)',
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: '0.3rem' }}>
            Active in {activeEra?.name}: {resolvedBase.name}
          </div>
          <div style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
            {resolvedBase.width} × {resolvedBase.height} px ({resolvedBase.mimeType})
          </div>
          {activeEra?.baseMapAssetId && (
            <button
              type="button"
              className="btn btn-compact btn-danger"
              style={{ marginTop: '0.6rem' }}
              onClick={() => setEraBaseMap(activeEraId, null)}
            >
              <Trash2 size={16} />
              Revert Era to Project Default Base Map
            </button>
          )}
        </div>
      )}
    </AtlasDialog>
  );
}
