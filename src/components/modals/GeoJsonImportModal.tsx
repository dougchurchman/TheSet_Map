import type React from 'react';
import { useState } from 'react';
import { FileJson } from 'lucide-react';
import {
  parseAzgaarGeoJson,
  type GeoJsonImportResult,
} from '../../model/geojsonImport';
import { createId, type EraSpan } from '../../model/schema';
import { useMapStore } from '../../store/useMapStore';
import { AtlasDialog } from './AtlasDialog';

interface GeoJsonImportModalProps {
  open: boolean;
  onClose: () => void;
}

export function GeoJsonImportModal({ open, onClose }: GeoJsonImportModalProps) {
  const project = useMapStore((s) => s.project);
  const activeEraId = useMapStore((s) => s.activeEraId);
  const addLayer = useMapStore((s) => s.addLayer);
  const addFeaturesBatch = useMapStore((s) => s.addFeaturesBatch);

  const [rawText, setRawText] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [layerName, setLayerName] = useState('Imported Azgaar Layer');
  const [flipY, setFlipY] = useState(true);
  const [scope, setScope] = useState<'timeless' | 'current'>('current');
  const [preview, setPreview] = useState<GeoJsonImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runPreview = (text: string, shouldFlipY: boolean, targetLayerId: string) => {
    setError(null);
    try {
      const result = parseAzgaarGeoJson(text, {
        layerId: targetLayerId,
        canvasWidth: project.canvas.width,
        canvasHeight: project.canvas.height,
        flipY: shouldFlipY,
      });
      setPreview(result);
    } catch (err) {
      setPreview(null);
      setError(err instanceof Error ? err.message : 'Failed to parse GeoJSON.');
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    setRawText(text);
    setFileName(file.name);
    setLayerName(file.name.replace(/\.(geo)?json$/i, '') || 'Imported Azgaar Layer');
    runPreview(text, flipY, createId());
  };

  const handleImport = () => {
    if (!rawText) return;
    const eraSpan: EraSpan =
      scope === 'timeless'
        ? { mode: 'timeless' }
        : { mode: 'range', startEraId: activeEraId, endEraId: activeEraId };

    const newLayerId = addLayer(layerName, eraSpan);
    const parsed = parseAzgaarGeoJson(rawText, {
      layerId: newLayerId,
      canvasWidth: project.canvas.width,
      canvasHeight: project.canvas.height,
      flipY,
    });
    addFeaturesBatch([...parsed.regions, ...parsed.paths, ...parsed.icons]);
    setRawText(null);
    setPreview(null);
    onClose();
  };

  return (
    <AtlasDialog
      open={open}
      onClose={onClose}
      title="Import Azgaar GeoJSON"
      width="580px"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!preview}
            onClick={handleImport}
          >
            Import into New Layer
          </button>
        </>
      }
    >
      <p style={{ marginTop: 0 }}>
        Import vector polygons (states/zones), rivers/routes, or markers exported as{' '}
        <code>.geojson</code> from Azgaar’s Fantasy Map Generator.
      </p>

      <label
        className="btn btn-atlas"
        style={{ width: '100%', cursor: 'pointer', marginBottom: '0.85rem' }}
      >
        <FileJson size={18} />
        <span>{fileName || 'Choose .geojson or .json File…'}</span>
        <input
          type="file"
          accept=".geojson,.json,application/geo+json,application/json"
          style={{ display: 'none' }}
          onChange={handleFileSelect}
        />
      </label>

      <div className="field-group">
        <label htmlFor="geojson-layer-name" className="field-label">
          Target Layer Name
        </label>
        <input
          id="geojson-layer-name"
          type="text"
          className="input"
          value={layerName}
          onChange={(e) => setLayerName(e.target.value)}
        />
      </div>

      <div className="field-group">
        <label htmlFor="geojson-era-scope" className="field-label">
          Layer Chronology
        </label>
        <select
          id="geojson-era-scope"
          className="select"
          value={scope}
          onChange={(e) => setScope(e.target.value as 'timeless' | 'current')}
        >
          <option value="current">Current Era Only</option>
          <option value="timeless">Timeless (All Eras)</option>
        </select>
      </div>

      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={flipY}
          onChange={(e) => {
            const nextFlip = e.target.checked;
            setFlipY(nextFlip);
            if (rawText) runPreview(rawText, nextFlip, createId());
          }}
        />
        <span>Flip Latitude Y-Axis (standard GeoJSON North-Up → SVG)</span>
      </label>

      {error && (
        <p style={{ color: 'var(--danger)', fontWeight: 700 }}>{error}</p>
      )}

      {preview && (
        <div
          style={{
            marginTop: '0.75rem',
            padding: '0.75rem',
            background: 'var(--bg-card)',
            border: '1.5px solid var(--border-warm)',
            borderRadius: 'var(--radius-sm)',
          }}
        >
          <strong>Detected Features Ready to Import:</strong>
          <ul style={{ margin: '0.4rem 0 0 1.2rem', padding: 0 }}>
            <li>{preview.regions.length} Political / Zone Regions</li>
            <li>{preview.paths.length} Rivers / Routes</li>
            <li>{preview.icons.length} Markers / Settlements</li>
          </ul>
        </div>
      )}
    </AtlasDialog>
  );
}
