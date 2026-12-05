import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Ghost,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { getSortedEras } from '../../model/chronology';
import { useMapStore } from '../../store/useMapStore';
import { AtlasDialog } from '../modals/AtlasDialog';

export function EraTimeline() {
  const project = useMapStore((s) => s.project);
  const activeEraId = useMapStore((s) => s.activeEraId);
  const ghostEraId = useMapStore((s) => s.ghostEraId);
  const ghostOpacity = useMapStore((s) => s.ghostOpacity);

  const setActiveEra = useMapStore((s) => s.setActiveEra);
  const setGhostEra = useMapStore((s) => s.setGhostEra);
  const setGhostOpacity = useMapStore((s) => s.setGhostOpacity);
  const addEra = useMapStore((s) => s.addEra);
  const updateEra = useMapStore((s) => s.updateEra);
  const moveEra = useMapStore((s) => s.moveEra);
  const deleteEra = useMapStore((s) => s.deleteEra);

  const [editingEraId, setEditingEraId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');

  const sortedEras = getSortedEras(project.eras);
  if (sortedEras.length === 0) {
    return null;
  }

  const editingEra = editingEraId
    ? sortedEras.find((e) => e.id === editingEraId)
    : undefined;

  const openEditDialog = (id: string) => {
    const era = sortedEras.find((e) => e.id === id);
    if (!era) return;
    setEditingEraId(id);
    setEditName(era.name);
    setEditSubtitle(era.subtitle ?? '');
  };

  const handleSaveEraEdit = () => {
    if (!editingEraId) return;
    updateEra(editingEraId, {
      name: editName.trim() || 'Untitled Era',
      subtitle: editSubtitle.trim() || undefined,
    });
    setEditingEraId(null);
  };

  const handleAddEra = () => {
    const newId = addEra(`Era ${sortedEras.length + 1}`, 'New Chronicle');
    openEditDialog(newId);
  };

  return (
    <>
      <footer className="timeline-bar" aria-label="Chronological Eras">
        <div className="era-cards-strip">
          {sortedEras.map((era, idx) => {
            const isActive = era.id === activeEraId;
            return (
              <div
                key={era.id}
                className={`era-tab ${isActive ? 'active' : ''}`}
              >
                <button
                  type="button"
                  className="era-tab-btn"
                  onClick={() => setActiveEra(era.id)}
                >
                  <span>
                    {idx + 1}. {era.name}
                  </span>
                  {era.subtitle && (
                    <span className="era-tab-sub">{era.subtitle}</span>
                  )}
                </button>

                <button
                  type="button"
                  className="btn btn-ghost btn-compact era-edit-btn"
                  style={{ minHeight: '28px', padding: '0 0.25rem' }}
                  aria-label={`Edit ${era.name}`}
                  onClick={() => openEditDialog(era.id)}
                >
                  <Pencil size={14} />
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-compact"
          style={{ flexShrink: 0 }}
          onClick={handleAddEra}
        >
          <Plus size={16} />
          Add Era
        </button>

        {/* Ghost Reference Era Onion-Skin */}
        <div className="ghost-controls">
          <Ghost size={16} color="var(--ink-secondary)" aria-hidden="true" />
          <label htmlFor="ghost-era-select" className="field-label">
            Ghost:
          </label>
          <select
            id="ghost-era-select"
            className="select"
            style={{ width: 'auto', minWidth: '140px', minHeight: '32px' }}
            value={ghostEraId ?? ''}
            onChange={(e) => setGhostEra(e.target.value || null)}
          >
            <option value="">Off</option>
            {sortedEras
              .filter((e) => e.id !== activeEraId)
              .map((era) => (
                <option key={era.id} value={era.id}>
                  {era.name}
                </option>
              ))}
          </select>

          {ghostEraId && (
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.875rem',
                color: 'var(--ink-secondary)',
              }}
            >
              <span>{Math.round(ghostOpacity * 100)}%</span>
              <input
                aria-label="Ghost era opacity"
                type="range"
                min={0.1}
                max={0.7}
                step={0.05}
                style={{ width: '76px' }}
                value={ghostOpacity}
                onChange={(e) => setGhostOpacity(Number(e.target.value))}
              />
            </label>
          )}
        </div>
      </footer>

      <AtlasDialog
        open={Boolean(editingEra)}
        onClose={() => setEditingEraId(null)}
        title="Edit Chronological Era"
        width="480px"
        footer={
          <>
            {editingEra && sortedEras.length > 1 && (
              <button
                type="button"
                className="btn btn-danger"
                style={{ marginRight: 'auto' }}
                onClick={() => {
                  deleteEra(editingEra.id);
                  setEditingEraId(null);
                }}
              >
                <Trash2 size={16} />
                Delete Era
              </button>
            )}
            <button
              type="button"
              className="btn"
              onClick={() => setEditingEraId(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSaveEraEdit}
            >
              Save
            </button>
          </>
        }
      >
        {editingEra && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div className="field-group">
              <label htmlFor="era-name-input" className="field-label">
                Era Name
              </label>
              <input
                id="era-name-input"
                type="text"
                className="input"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                autoFocus
              />
            </div>

            <div className="field-group">
              <label htmlFor="era-sub-input" className="field-label">
                Years / Subtitle
              </label>
              <input
                id="era-sub-input"
                type="text"
                className="input"
                placeholder="e.g. Years 413 – 489"
                value={editSubtitle}
                onChange={(e) => setEditSubtitle(e.target.value)}
              />
            </div>

            <div className="field-group">
              <span className="field-label">Order</span>
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => moveEra(editingEra.id, -1)}
                >
                  <ChevronLeft size={16} />
                  Earlier
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => moveEra(editingEra.id, 1)}
                >
                  Later
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}
      </AtlasDialog>
    </>
  );
}
