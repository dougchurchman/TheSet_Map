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
import { ToolRail } from './components/panels/ToolRail';
import { TopBar } from './components/panels/TopBar';
import { EraTimeline } from './components/timeline/EraTimeline';
import { loadLastProjectFromDb, saveProjectToDb } from './persistence/storage';
import { useMapStore } from './store/useMapStore';

export function App() {
  const project = useMapStore((s) => s.project);
  const mode = useMapStore((s) => s.mode);
  const uiScale = useMapStore((s) => s.uiScale);
  const showWelcomeModal = useMapStore((s) => s.showWelcomeModal);

  const loadProject = useMapStore((s) => s.loadProject);
  const setSaveStatus = useMapStore((s) => s.setSaveStatus);
  const setShowWelcomeModal = useMapStore((s) => s.setShowWelcomeModal);

  const [baseMapModalOpen, setBaseMapModalOpen] = useState(false);
  const [geoJsonModalOpen, setGeoJsonModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  // Sync UI Text Scale CSS variable
  useEffect(() => {
    document.documentElement.style.setProperty('--ui-scale', String(uiScale));
  }, [uiScale]);

  // Restore last opened project from IndexedDB on initial boot if available
  useEffect(() => {
    loadLastProjectFromDb()
      .then((saved) => {
        if (saved) {
          loadProject(saved, true);
        }
      })
      .catch(() => {
        // Keep starter demo project if IndexedDB is unavailable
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
        <aside className="sidebar sidebar-left" aria-label="Tools and layers">
          <ToolRail />
          <LayerPanel />
        </aside>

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
