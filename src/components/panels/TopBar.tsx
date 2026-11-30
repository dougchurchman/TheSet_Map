import type React from 'react';
import { useRef } from 'react';
import {
  Compass,
  Download,
  Eye,
  FileJson,
  FolderOpen,
  GitCompare,
  Image as ImageIcon,
  Map as MapIcon,
  Redo2,
  Save,
  Sparkles,
  Undo2,
} from 'lucide-react';
import {
  parseProjectFromJson,
  sanitizeFileName,
  serializeProjectToJson,
  triggerBlobDownload,
} from '../../persistence/storage';
import { useMapStore, type UiScale } from '../../store/useMapStore';

interface TopBarProps {
  onOpenBaseMapModal: () => void;
  onOpenGeoJsonModal: () => void;
  onOpenExportModal: () => void;
}

export function TopBar({
  onOpenBaseMapModal,
  onOpenGeoJsonModal,
  onOpenExportModal,
}: TopBarProps) {
  const project = useMapStore((s) => s.project);
  const saveStatus = useMapStore((s) => s.saveStatus);
  const uiScale = useMapStore((s) => s.uiScale);
  const mode = useMapStore((s) => s.mode);
  const pastLen = useMapStore((s) => s.past.length);
  const futureLen = useMapStore((s) => s.future.length);

  const setProjectName = useMapStore((s) => s.setProjectName);
  const setUiScale = useMapStore((s) => s.setUiScale);
  const setMode = useMapStore((s) => s.setMode);
  const setShowWelcomeModal = useMapStore((s) => s.setShowWelcomeModal);
  const loadProject = useMapStore((s) => s.loadProject);
  const undo = useMapStore((s) => s.undo);
  const redo = useMapStore((s) => s.redo);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveJson = () => {
    const json = serializeProjectToJson(project);
    const blob = new Blob([json], { type: 'application/json' });
    triggerBlobDownload(blob, `${sanitizeFileName(project.name)}.setmap.json`);
  };

  const handleLoadJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const parsed = parseProjectFromJson(text);
    if (!parsed.ok) {
      window.alert(`Could not open project: ${parsed.error}`);
      return;
    }
    loadProject(parsed.project);
  };

  return (
    <header className="topbar">
      <div className="topbar-group">
        <div className="brand-mark">
          <Compass size={24} color="var(--accent-seal)" aria-hidden="true" />
          <span className="brand-title">TheSet_Map</span>
        </div>

        <input
          type="text"
          aria-label="Project title"
          className="project-name-input"
          value={project.name}
          onChange={(e) => setProjectName(e.target.value)}
        />

        <span className="save-pill" title="Auto-saved locally in browser IndexedDB">
          {saveStatus === 'saved'
            ? 'Saved Locally'
            : saveStatus === 'saving'
              ? 'Saving…'
              : 'Unsaved'}
        </span>

        <button
          type="button"
          className="btn btn-compact"
          disabled={pastLen === 0}
          onClick={undo}
          title="Undo (Ctrl/Cmd+Z)"
        >
          <Undo2 size={17} />
          Undo
        </button>
        <button
          type="button"
          className="btn btn-compact"
          disabled={futureLen === 0}
          onClick={redo}
          title="Redo (Ctrl/Cmd+Shift+Z)"
        >
          <Redo2 size={17} />
          Redo
        </button>
      </div>

      <div className="topbar-group">
        <button
          type="button"
          className="btn btn-compact"
          onClick={() => setShowWelcomeModal(true)}
        >
          <Sparkles size={17} />
          Projects
        </button>
        <button
          type="button"
          className="btn btn-compact"
          onClick={onOpenBaseMapModal}
        >
          <ImageIcon size={17} />
          Base Map
        </button>
        <button
          type="button"
          className="btn btn-compact"
          onClick={onOpenGeoJsonModal}
        >
          <FileJson size={17} />
          Import GeoJSON
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.setmap.json"
          style={{ display: 'none' }}
          onChange={handleLoadJson}
        />
        <button
          type="button"
          className="btn btn-compact"
          onClick={() => fileInputRef.current?.click()}
        >
          <FolderOpen size={17} />
          Open
        </button>
        <button
          type="button"
          className="btn btn-compact"
          onClick={handleSaveJson}
        >
          <Save size={17} />
          Save File
        </button>
        <button
          type="button"
          className="btn btn-compact btn-primary"
          onClick={onOpenExportModal}
        >
          <Download size={17} />
          Export
        </button>
      </div>

      <div className="topbar-group">
        <div className="segmented" role="group" aria-label="Workspace mode">
          <button
            type="button"
            aria-pressed={mode === 'edit'}
            onClick={() => setMode('edit')}
          >
            <MapIcon size={16} />
            Edit
          </button>
          <button
            type="button"
            aria-pressed={mode === 'compare'}
            onClick={() => setMode('compare')}
          >
            <GitCompare size={16} />
            Compare Eras
          </button>
          <button
            type="button"
            aria-pressed={mode === 'present'}
            onClick={() => setMode('present')}
          >
            <Eye size={16} />
            Present
          </button>
        </div>

        <label
          htmlFor="ui-scale-select"
          style={{ fontWeight: 700, fontSize: '0.875rem', marginLeft: '0.25rem' }}
        >
          Text Size:
        </label>
        <select
          id="ui-scale-select"
          className="select"
          style={{ width: 'auto', minHeight: '38px' }}
          value={uiScale}
          onChange={(e) => setUiScale(Number(e.target.value) as UiScale)}
        >
          <option value={1}>100%</option>
          <option value={1.15}>115%</option>
          <option value={1.3}>130%</option>
        </select>
      </div>
    </header>
  );
}
