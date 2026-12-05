import { useState } from 'react';
import { Archive, Download, FileImage } from 'lucide-react';
import {
  downloadAllErasZip,
  downloadSingleEraPng,
  downloadSingleEraSvg,
} from '../../export/exportMap';
import { useMapStore } from '../../store/useMapStore';
import { AtlasDialog } from './AtlasDialog';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
}

export function ExportModal({ open, onClose }: ExportModalProps) {
  const project = useMapStore((s) => s.project);
  const activeEraId = useMapStore((s) => s.activeEraId);

  const [includeDmOnly, setIncludeDmOnly] = useState(false);
  const [includeGrid, setIncludeGrid] = useState(true);
  const [includeScaleBar, setIncludeScaleBar] = useState(true);
  const [pngScale, setPngScale] = useState<1 | 2 | 3>(2);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeEra = project.eras.find((e) => e.id === activeEraId);
  const opts = { includeDmOnly, includeGrid, includeScaleBar };

  const runAction = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <AtlasDialog
      open={open}
      onClose={onClose}
      title="Export Maps (PNG, SVG & Batch ZIP)"
      width="600px"
    >
      <p style={{ marginTop: 0 }}>
        Export crisp vector SVGs or high-resolution PNGs for{' '}
        <strong>{activeEra?.name}</strong>, or bundle every Era at once.
      </p>

      <div
        style={{
          padding: '0.8rem',
          background: 'var(--bg-card)',
          border: '1.5px solid var(--border-warm)',
          borderRadius: 'var(--radius-sm)',
          marginBottom: '1rem',
        }}
      >
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={includeDmOnly}
            onChange={(e) => setIncludeDmOnly(e.target.checked)}
          />
          <span>Include DM-Only Secrets (uncheck for Player-Safe maps)</span>
        </label>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={includeGrid}
            onChange={(e) => setIncludeGrid(e.target.checked)}
          />
          <span>Include Grid Overlay (if enabled)</span>
        </label>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={includeScaleBar}
            onChange={(e) => setIncludeScaleBar(e.target.checked)}
          />
          <span>Include Calibrated Scale Bar</span>
        </label>

        <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <label htmlFor="png-res-select" className="field-label">
            PNG Resolution:
          </label>
          <select
            id="png-res-select"
            className="select"
            style={{ width: 'auto' }}
            value={pngScale}
            onChange={(e) => setPngScale(Number(e.target.value) as 1 | 2 | 3)}
          >
            <option value={1}>
              1× ({project.canvas.width} × {project.canvas.height})
            </option>
            <option value={2}>
              2× ({project.canvas.width * 2} × {project.canvas.height * 2})
            </option>
            <option value={3}>
              3× ({project.canvas.width * 3} × {project.canvas.height * 3})
            </option>
          </select>
        </div>
      </div>

      <h2
        style={{
          margin: '0 0 0.5rem 0',
          fontFamily: 'var(--font-display)',
          fontSize: '1rem',
        }}
      >
        Current Era: {activeEra?.name}
      </h2>
      <div style={{ display: 'flex', gap: '0.65rem', marginBottom: '1.1rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-primary"
          disabled={Boolean(busy)}
          onClick={() =>
            runAction('Exporting PNG…', () =>
              downloadSingleEraPng(project, activeEraId, pngScale, opts),
            )
          }
        >
          <FileImage size={18} />
          Download PNG ({pngScale}×)
        </button>

        <button
          type="button"
          className="btn"
          disabled={Boolean(busy)}
          onClick={() =>
            runAction('Exporting SVG…', () =>
              downloadSingleEraSvg(project, activeEraId, opts),
            )
          }
        >
          <Download size={18} />
          Download Vector SVG
        </button>
      </div>

      {project.eras.length > 0 && (
        <>
          <h2
            style={{
              margin: '0 0 0.5rem 0',
              fontFamily: 'var(--font-display)',
              fontSize: '1rem',
            }}
          >
            Batch Export All Eras ({project.eras.length} Eras)
          </h2>
          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn"
              disabled={Boolean(busy)}
              onClick={() =>
                runAction('Bundling PNG ZIP…', () =>
                  downloadAllErasZip(project, 'png', pngScale, opts),
                )
              }
            >
              <Archive size={18} />
              All Eras as PNG (.zip)
            </button>

            <button
              type="button"
              className="btn"
              disabled={Boolean(busy)}
              onClick={() =>
                runAction('Bundling SVG ZIP…', () =>
                  downloadAllErasZip(project, 'svg', pngScale, opts),
                )
              }
            >
              <Archive size={18} />
              All Eras as SVG (.zip)
            </button>
          </div>
        </>
      )}

      {busy && (
        <p style={{ marginTop: '0.85rem', fontWeight: 700, color: 'var(--accent)' }}>
          {busy}
        </p>
      )}
      {error && (
        <p style={{ marginTop: '0.85rem', fontWeight: 700, color: 'var(--danger)' }}>
          {error}
        </p>
      )}
    </AtlasDialog>
  );
}
