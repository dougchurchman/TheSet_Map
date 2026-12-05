import { useEffect, useState } from 'react';
import { Compass, FilePlus2, Image as ImageIcon, Map as MapIcon, Trash2 } from 'lucide-react';
import {
  createCleanStarterProject,
  createDemoProject,
  createTheSetTerrainProject,
} from '../../model/demoProject';
import { createBlankProject } from '../../model/schema';
import {
  deleteSavedProject,
  listSavedProjects,
  loadProjectFromDb,
  type ProjectSummary,
} from '../../persistence/storage';
import { useMapStore } from '../../store/useMapStore';
import { AtlasDialog } from './AtlasDialog';

interface WelcomeModalProps {
  open: boolean;
  onClose: () => void;
  onChooseBaseMapImport: () => void;
}

export function WelcomeModal({
  open,
  onClose,
  onChooseBaseMapImport,
}: WelcomeModalProps) {
  const loadProject = useMapStore((s) => s.loadProject);
  const [recent, setRecent] = useState<ProjectSummary[]>([]);

  useEffect(() => {
    if (!open) return;
    listSavedProjects()
      .then(setRecent)
      .catch(() => setRecent([]));
  }, [open]);

  const handleOpenTerrainStarter = () => {
    loadProject(createTheSetTerrainProject(), true);
  };

  const handleOpenCleanStarter = () => {
    loadProject(createCleanStarterProject(), true);
  };

  const handleOpenDemo = () => {
    loadProject(createDemoProject(), true);
  };

  const handleBlank = () => {
    loadProject(createBlankProject('New Campaign Atlas'), true);
  };

  const handleImportBaseFirst = () => {
    loadProject(createBlankProject('Imported Azgaar Atlas'), true);
    onChooseBaseMapImport();
  };

  return (
    <AtlasDialog
      open={open}
      onClose={onClose}
      title="Welcome to TheSet_Map"
      width="680px"
    >
      <p style={{ marginTop: 0, fontSize: '1.02rem' }}>
        A chronological D&D cartography studio built for working with{' '}
        <strong>Eras</strong>, <strong>node-linked straight lines</strong>,{' '}
        <strong>icons</strong>, and <strong>Azgaar Fantasy Map Generator</strong>{' '}
        exports.
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '0.65rem',
          marginBottom: '1.1rem',
        }}
      >
        <button
          type="button"
          className="btn btn-primary"
          style={{
            flexDirection: 'column',
            minHeight: '108px',
            padding: '0.8rem',
            whiteSpace: 'normal',
            textAlign: 'center',
          }}
          onClick={handleOpenTerrainStarter}
        >
          <MapIcon size={24} />
          <span>TheSet_Full Terrain</span>
          <span style={{ fontSize: '0.84rem', fontWeight: 400, opacity: 0.92 }}>
            Azgaar terrain, 0 layers, Pre-History
          </span>
        </button>

        <button
          type="button"
          className="btn"
          style={{
            flexDirection: 'column',
            minHeight: '108px',
            padding: '0.8rem',
            whiteSpace: 'normal',
            textAlign: 'center',
          }}
          onClick={handleOpenCleanStarter}
        >
          <MapIcon size={24} />
          <span>Clean Starter Map</span>
          <span style={{ fontSize: '0.84rem', fontWeight: 400, color: 'var(--ink-secondary)' }}>
            Uncolored borders & water
          </span>
        </button>

        <button
          type="button"
          className="btn"
          style={{
            flexDirection: 'column',
            minHeight: '108px',
            padding: '0.8rem',
            whiteSpace: 'normal',
            textAlign: 'center',
          }}
          onClick={handleOpenDemo}
        >
          <Compass size={24} />
          <span>Interactive Demo</span>
          <span style={{ fontSize: '0.84rem', fontWeight: 400, color: 'var(--ink-secondary)' }}>
            Sample Eras, lines & secrets
          </span>
        </button>

        <button
          type="button"
          className="btn"
          style={{
            flexDirection: 'column',
            minHeight: '108px',
            padding: '0.9rem',
            whiteSpace: 'normal',
            textAlign: 'center',
          }}
          onClick={handleImportBaseFirst}
        >
          <ImageIcon size={26} />
          <span>Import Azgaar / Map Image</span>
          <span style={{ fontSize: '0.85rem', fontWeight: 400, opacity: 0.92 }}>
            PNG, JPG, or SVG base map
          </span>
        </button>

        <button
          type="button"
          className="btn"
          style={{
            flexDirection: 'column',
            minHeight: '108px',
            padding: '0.9rem',
            whiteSpace: 'normal',
            textAlign: 'center',
          }}
          onClick={handleBlank}
        >
          <FilePlus2 size={26} />
          <span>Start Blank Canvas</span>
          <span style={{ fontSize: '0.85rem', fontWeight: 400, color: 'var(--ink-secondary)' }}>
            Draw fresh on parchment
          </span>
        </button>
      </div>

      {recent.length > 0 && (
        <div>
          <h2
            style={{
              margin: '0 0 0.5rem 0',
              fontFamily: 'var(--font-display)',
              fontSize: '1rem',
            }}
          >
            Saved Locally in Browser
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {recent.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                  padding: '0.55rem 0.75rem',
                  background: 'var(--bg-card)',
                  border: '1.5px solid var(--border-warm)',
                  borderRadius: 'var(--radius-sm)',
                }}
              >
                <div>
                  <strong>{item.name}</strong>
                  <div style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
                    {item.eraCount} Eras • {item.featureCount} features
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button
                    type="button"
                    className="btn btn-compact btn-primary"
                    onClick={async () => {
                      const loaded = await loadProjectFromDb(item.id);
                      if (loaded) loadProject(loaded, true);
                    }}
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    className="btn btn-compact btn-danger"
                    aria-label={`Delete ${item.name}`}
                    onClick={async () => {
                      await deleteSavedProject(item.id);
                      setRecent((prev) => prev.filter((r) => r.id !== item.id));
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </AtlasDialog>
  );
}
