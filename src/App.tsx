import { useEffect, useState } from 'react';
import { MapCanvas } from './components/canvas/MapCanvas';
import { BaseMapModal } from './components/modals/BaseMapModal';
import { ExportModal } from './components/modals/ExportModal';
import { GeoJsonImportModal } from './components/modals/GeoJsonImportModal';
import { WelcomeModal } from './components/modals/WelcomeModal';
import { EraCompareView } from './components/modes/EraCompareView';
import { PlayerPresentationView } from './components/modes/PlayerPresentationView';
import { InspectorPanel } from './components/panels/InspectorPanel';
import { LayerPanel } from './components/panels/LayerPanel';
import { TopBar } from './components/panels/TopBar';
import { EraTimeline } from './components/timeline/EraTimeline';
import { createTheSetTerrainProject } from './model/demoProject';
import { loadLastProjectFromDb, saveProjectToDb } from './persistence/storage';
import { useMapStore } from './store/useMapStore';

export function App() {
  const project = useMapStore((s) => s.project);
  const mode = useMapStore((s) => s.mode);
  const uiScale = useMapStore((s) => s.uiScale);
  const theme = useMapStore((s) => s.theme);
  const leftSidebarOpen = useMapStore((s) => s.leftSidebarOpen);
  const showWelcomeModal = useMapStore((s) => s.showWelcomeModal);

  const loadProject = useMapStore((s) => s.loadProject);
  const setSaveStatus = useMapStore((s) => s.setSaveStatus);
  const setShowWelcomeModal = useMapStore((s) => s.setShowWelcomeModal);

  const [baseMapModalOpen, setBaseMapModalOpen] = useState(false);
  const [geoJsonModalOpen, setGeoJsonModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  // Sync UI Text Scale and Theme attributes
  useEffect(() => {
    document.documentElement.style.setProperty('--ui-scale', String(uiScale));
  }, [uiScale]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Restore last opened project from IndexedDB on boot (migrating pre-cleanup demo maps if found)
  useEffect(() => {
    loadLastProjectFromDb()
      .then((saved) => {
        if (!saved) return;
        const hasOldDemoAsset = Object.values(saved.assets).some(
          (a) =>
            a.name === 'Heartland Coastline (Era 1)' ||
            a.name === 'Azgaar Reference Map',
        );
        const isUntouchedOldStarter =
          saved.features.length === 0 &&
          (Object.values(saved.assets).some(
            (a) =>
              (a.name === 'Clean World Base Map' && a.width === 1376) ||
              a.name === 'Clean World Base Map (1800x1800)' ||
              a.name === 'Clean World Base Map (1800x1800 Fit)',
          ) ||
            (saved.name === 'TheSet_Full' &&
              saved.layers.length === 0 &&
              (saved.eras.length !== 1 || saved.eras[0]?.name !== 'Pre-History')));
        if (hasOldDemoAsset || isUntouchedOldStarter) {
          loadProject(createTheSetTerrainProject(), true);
        } else {
          loadProject(saved, true);
        }
      })
      .catch(() => {
        // Keep clean starter project if IndexedDB is unavailable
      });
  }, [loadProject]);

  // Debounced IndexedDB auto-save whenever project changes
  useEffect(() => {
    setSaveStatus('saving');
    const timer = window.setTimeout(() => {
      saveProjectToDb(project)
        .then(() => setSaveStatus('saved'))
        .catch(() => setSaveStatus('unsaved'));
    }, 650);

    return () => window.clearTimeout(timer);
  }, [project, setSaveStatus]);

  if (mode === 'present') {
    return <PlayerPresentationView />;
  }

  if (mode === 'compare') {
    return <EraCompareView />;
  }

  return (
    <div className="studio-shell">
      <TopBar
        onOpenBaseMapModal={() => setBaseMapModalOpen(true)}
        onOpenGeoJsonModal={() => setGeoJsonModalOpen(true)}
        onOpenExportModal={() => setExportModalOpen(true)}
      />

      <main className="workspace-body">
        {leftSidebarOpen && (
          <aside className="sidebar-left" aria-label="Layers">
            <LayerPanel />
          </aside>
        )}

        <MapCanvas />

        <InspectorPanel />
      </main>

      <EraTimeline />

      <WelcomeModal
        open={showWelcomeModal}
        onClose={() => setShowWelcomeModal(false)}
        onChooseBaseMapImport={() => setBaseMapModalOpen(true)}
      />

      <BaseMapModal
        open={baseMapModalOpen}
        onClose={() => setBaseMapModalOpen(false)}
      />

      <GeoJsonImportModal
        open={geoJsonModalOpen}
        onClose={() => setGeoJsonModalOpen(false)}
      />

      <ExportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
      />
    </div>
  );
}
export default App;
