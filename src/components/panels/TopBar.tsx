import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Download,
  FileJson,
  FolderOpen,
  Image as ImageIcon,
  Moon,
  PanelLeft,
  Redo2,
  Ruler,
  Save,
  Sparkles,
  Sun,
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
  const theme = useMapStore((s) => s.theme);
  const mode = useMapStore((s) => s.mode);
  const leftSidebarOpen = useMapStore((s) => s.leftSidebarOpen);
  const pastLen = useMapStore((s) => s.past.length);
  const futureLen = useMapStore((s) => s.future.length);

  const setProjectName = useMapStore((s) => s.setProjectName);
  const setUiScale = useMapStore((s) => s.setUiScale);
  const setTheme = useMapStore((s) => s.setTheme);
  const setMode = useMapStore((s) => s.setMode);
  const setActiveTool = useMapStore((s) => s.setActiveTool);
  const toggleLeftSidebar = useMapStore((s) => s.toggleLeftSidebar);
  const setShowWelcomeModal = useMapStore((s) => s.setShowWelcomeModal);
  const loadProject = useMapStore((s) => s.loadProject);
  const updateGrid = useMapStore((s) => s.updateGrid);
  const updateScale = useMapStore((s) => s.updateScale);
  const undo = useMapStore((s) => s.undo);
  const redo = useMapStore((s) => s.redo);

  const [openMenu, setOpenMenu] = useState<'file' | 'view' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  // Close menus on outside click or Esc
  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu]);

  const handleSaveJson = () => {
    setOpenMenu(null);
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
    <header className="topbar" ref={headerRef}>
      <div className="topbar-left">
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          aria-label={leftSidebarOpen ? 'Hide layers sidebar' : 'Show layers sidebar'}
          aria-pressed={leftSidebarOpen}
          title={leftSidebarOpen ? 'Hide Layers' : 'Show Layers'}
          onClick={toggleLeftSidebar}
        >
          <PanelLeft size={18} />
        </button>

        {/* File Menu */}
        <div className="menu-anchor">
          <button
            type="button"
            className="btn btn-ghost"
            aria-expanded={openMenu === 'file'}
            onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
          >
            <span>File</span>
            <ChevronDown size={15} />
          </button>

          {openMenu === 'file' && (
            <div className="menu-popover" role="menu">
              <button
                type="button"
                className="menu-item"
                role="menuitem"
                onClick={() => {
                  setOpenMenu(null);
                  setShowWelcomeModal(true);
                }}
              >
                <span className="menu-item-left">
                  <Sparkles size={16} />
                  Projects & Templates…
                </span>
              </button>
              <button
                type="button"
                className="menu-item"
                role="menuitem"
                onClick={() => {
                  setOpenMenu(null);
                  onOpenBaseMapModal();
                }}
              >
                <span className="menu-item-left">
                  <ImageIcon size={16} />
                  Import Base Map…
                </span>
              </button>
              <button
                type="button"
                className="menu-item"
                role="menuitem"
                onClick={() => {
                  setOpenMenu(null);
                  onOpenGeoJsonModal();
                }}
              >
                <span className="menu-item-left">
                  <FileJson size={16} />
                  Import Azgaar GeoJSON…
                </span>
              </button>

              <div className="menu-divider" />

              <button
                type="button"
                className="menu-item"
                role="menuitem"
                onClick={() => {
                  setOpenMenu(null);
                  fileInputRef.current?.click();
                }}
              >
                <span className="menu-item-left">
                  <FolderOpen size={16} />
                  Open .setmap.json…
                </span>
              </button>
              <button
                type="button"
                className="menu-item"
                role="menuitem"
                onClick={handleSaveJson}
              >
                <span className="menu-item-left">
                  <Save size={16} />
                  Save .setmap.json
                </span>
              </button>

              <div className="menu-divider" />

              <button
                type="button"
                className="menu-item"
                role="menuitem"
                onClick={() => {
                  setOpenMenu(null);
                  onOpenExportModal();
                }}
              >
                <span className="menu-item-left">
                  <Download size={16} />
                  Export PNG / SVG / ZIP…
                </span>
              </button>
            </div>
          )}
        </div>

        {/* View Menu */}
        <div className="menu-anchor">
          <button
            type="button"
            className="btn btn-ghost"
            aria-expanded={openMenu === 'view'}
            onClick={() => setOpenMenu(openMenu === 'view' ? null : 'view')}
          >
            <span>View</span>
            <ChevronDown size={15} />
          </button>

          {openMenu === 'view' && (
            <div className="menu-popover" role="menu" style={{ minWidth: '270px' }}>
              <div className="menu-section-label">Theme</div>
              <button
                type="button"
                className="menu-item"
                onClick={() => setTheme('light')}
              >
                <span className="menu-item-left">
                  <Sun size={16} />
                  Light Stone
                </span>
                {theme === 'light' && <Check size={16} />}
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => setTheme('dark')}
              >
                <span className="menu-item-left">
                  <Moon size={16} />
                  Obsidian Dark
                </span>
                {theme === 'dark' && <Check size={16} />}
              </button>

              <div className="menu-divider" />
              <div className="menu-section-label">Text Size</div>
              {([1, 1.15, 1.3] as UiScale[]).map((scaleVal) => (
                <button
                  key={scaleVal}
                  type="button"
                  className="menu-item"
                  onClick={() => setUiScale(scaleVal)}
                >
                  <span>{Math.round(scaleVal * 100)}%</span>
                  {uiScale === scaleVal && <Check size={16} />}
                </button>
              ))}

              <div className="menu-divider" />
              <div className="menu-section-label">Map Grid & Scale</div>
              {(['none', 'hex', 'square'] as const).map((gType) => (
                <button
                  key={gType}
                  type="button"
                  className="menu-item"
                  onClick={() => updateGrid({ type: gType })}
                >
                  <span>
                    {gType === 'none'
                      ? 'No Grid'
                      : gType === 'hex'
                        ? 'Hex Grid'
                        : 'Square Grid'}
                  </span>
                  {project.grid.type === gType && <Check size={16} />}
                </button>
              ))}
              {project.grid.type !== 'none' && (
                <div style={{ padding: '0.3rem 0.65rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <label htmlFor="menu-grid-size" className="field-label" style={{ whiteSpace: 'nowrap' }}>
                    Cell ({project.scale.unit}):
                  </label>
                  <input
                    id="menu-grid-size"
                    type="number"
                    min={10}
                    className="input"
                    style={{ minHeight: '32px' }}
                    value={project.grid.cellSizeUnits}
                    onChange={(e) =>
                      updateGrid({
                        cellSizeUnits: Math.max(10, Number(e.target.value) || 50),
                      })
                    }
                  />
                </div>
              )}

              <button
                type="button"
                className="menu-item"
                onClick={() =>
                  updateScale({ showScaleBar: !project.scale.showScaleBar })
                }
              >
                <span>Show Scale Bar ({project.scale.unit})</span>
                {project.scale.showScaleBar && <Check size={16} />}
              </button>

              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setOpenMenu(null);
                  setActiveTool('calibrate-scale');
                }}
              >
                <span className="menu-item-left">
                  <Ruler size={16} />
                  Calibrate Map Scale…
                </span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-icon"
          disabled={pastLen === 0}
          onClick={undo}
          aria-label="Undo"
          title="Undo (Ctrl/Cmd+Z)"
        >
          <Undo2 size={17} />
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          disabled={futureLen === 0}
          onClick={redo}
          aria-label="Redo"
          title="Redo (Ctrl/Cmd+Shift+Z)"
        >
          <Redo2 size={17} />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.setmap.json"
          style={{ display: 'none' }}
          onChange={handleLoadJson}
        />
      </div>

      <div className="topbar-center">
        <input
          type="text"
          aria-label="Project title"
          className="project-name-input"
          value={project.name}
          onChange={(e) => setProjectName(e.target.value)}
        />
        <span className="save-status-text" title="Auto-saved locally in IndexedDB">
          {saveStatus === 'saved'
            ? 'Saved'
            : saveStatus === 'saving'
              ? 'Saving…'
              : 'Unsaved'}
        </span>
      </div>

      <div className="topbar-right">
        <div className="mode-tabs" role="group" aria-label="Workspace mode">
          <button
            type="button"
            aria-pressed={mode === 'edit'}
            onClick={() => setMode('edit')}
          >
            Edit
          </button>
          {project.eras.length >= 2 && (
            <button
              type="button"
              aria-pressed={mode === 'compare'}
              onClick={() => setMode('compare')}
            >
              Compare
            </button>
          )}
          <button
            type="button"
            aria-pressed={mode === 'present'}
            onClick={() => setMode('present')}
          >
            Present
          </button>
        </div>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={onOpenExportModal}
        >
          <Download size={16} />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
}
