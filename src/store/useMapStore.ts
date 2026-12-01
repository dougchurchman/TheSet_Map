import { create } from 'zustand';
import { cloneLayerForEra, getSortedEras, getSortedLayers } from '../model/chronology';
import { createCleanStarterProject } from '../model/demoProject';
import {
  createBlankProject,
  createId,
  type Era,
  type EraSpan,
  type ID,
  type Layer,
  type MapAsset,
  type MapFeature,
  type MapProject,
  type PinStyle,
  type StraightLineStyle,
} from '../model/schema';

export type ToolId =
  | 'select'
  | 'pan'
  | 'icon'
  | 'straight-line'
  | 'region'
  | 'path'
  | 'label'
  | 'calibrate-scale';

export type AppMode = 'edit' | 'present' | 'compare';
export type CompareLayout = 'swipe' | 'side-by-side';
export type UiScale = 1 | 1.15 | 1.3;
export type UiTheme = 'light' | 'dark';
export type SaveStatus = 'saved' | 'saving' | 'unsaved';

export interface ToolDefaults {
  iconKey: string;
  pinStyle: PinStyle;
  iconSize: number;
  iconColor: string;
  iconFillColor: string;
  lineStyle: StraightLineStyle;
  lineColor: string;
  lineWidth: number;
  lineClosed: boolean;
  lineShowDistances: boolean;
  regionFillColor: string;
  regionFillOpacity: number;
  regionStrokeColor: string;
  pathColor: string;
  pathWidth: number;
  pathSmooth: boolean;
  labelFontSize: number;
  labelColor: string;
}

interface MapStoreState {
  project: MapProject;
  activeEraId: ID;
  ghostEraId: ID | null;
  ghostOpacity: number;
  activeTool: ToolId;
  activeLayerId: ID;
  selectedFeatureIds: ID[];
  mode: AppMode;
  compareEraAId: ID;
  compareEraBId: ID;
  compareLayout: CompareLayout;
  compareIncludeDmOnly: boolean;
  uiScale: UiScale;
  theme: UiTheme;
  leftSidebarOpen: boolean;
  saveStatus: SaveStatus;
  showOtherEraLayers: boolean;
  showWelcomeModal: boolean;
  toolDefaults: ToolDefaults;

  past: MapProject[];
  future: MapProject[];
  transactionSnapshot: MapProject | null;

  // Project lifecycle
  loadProject: (project: MapProject, closeWelcome?: boolean) => void;
  setShowWelcomeModal: (open: boolean) => void;
  setProjectName: (name: string) => void;
  setSaveStatus: (status: SaveStatus) => void;
  setUiScale: (scale: UiScale) => void;
  setTheme: (theme: UiTheme) => void;
  toggleLeftSidebar: () => void;

  // Navigation & Modes
  setActiveEra: (eraId: ID) => void;
  setGhostEra: (eraId: ID | null) => void;
  setGhostOpacity: (opacity: number) => void;
  setActiveTool: (tool: ToolId) => void;
  setActiveLayer: (layerId: ID) => void;
  setSelectedFeatureIds: (ids: ID[]) => void;
  toggleSelectFeature: (id: ID, multi: boolean) => void;
  setMode: (mode: AppMode) => void;
  setCompareConfig: (patch: {
    compareEraAId?: ID;
    compareEraBId?: ID;
    compareLayout?: CompareLayout;
    compareIncludeDmOnly?: boolean;
  }) => void;
  setShowOtherEraLayers: (show: boolean) => void;
  updateToolDefaults: (patch: Partial<ToolDefaults>) => void;

  // History
  beginHistoryTransaction: () => void;
  commitHistoryTransaction: () => void;
  undo: () => void;
  redo: () => void;

  // Eras CRUD
  addEra: (name: string, subtitle?: string) => ID;
  updateEra: (eraId: ID, patch: Partial<Pick<Era, 'name' | 'subtitle' | 'baseMapAssetId'>>) => void;
  moveEra: (eraId: ID, direction: -1 | 1) => void;
  deleteEra: (eraId: ID) => void;

  // Layers CRUD
  addLayer: (name: string, eraSpan?: EraSpan) => ID;
  updateLayer: (layerId: ID, patch: Partial<Omit<Layer, 'id'>>) => void;
  moveLayer: (layerId: ID, direction: -1 | 1) => void;
  deleteLayer: (layerId: ID) => void;
  cloneLayerToTargetEra: (layerId: ID, targetEraId: ID) => ID | null;

  // Features CRUD
  addFeature: (feature: MapFeature, select?: boolean) => void;
  addFeaturesBatch: (features: MapFeature[]) => void;
  updateFeature: (featureId: ID, updater: (f: MapFeature) => MapFeature, recordHistory?: boolean) => void;
  deleteFeatures: (ids: ID[]) => void;
  duplicateFeature: (featureId: ID) => ID | null;

  // Assets, Canvas, Scale & Grid
  setDefaultBaseMap: (asset: MapAsset) => void;
  setEraBaseMap: (eraId: ID, asset: MapAsset | null) => void;
  addCustomIconAsset: (asset: MapAsset) => void;
  updateScale: (patch: Partial<MapProject['scale']>) => void;
  updateGrid: (patch: Partial<MapProject['grid']>) => void;
}

const MAX_HISTORY = 100;

function withUpdatedTimestamp(project: MapProject): MapProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
  };
}

function pushPast(past: MapProject[], current: MapProject): MapProject[] {
  const next = [...past, current];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

function resolveInitialIds(project: MapProject) {
  const eras = getSortedEras(project.eras);
  const layers = getSortedLayers(project.layers);
  const firstEraId = eras[0]?.id ?? createId();
  const lastEraId = eras[eras.length - 1]?.id ?? firstEraId;
  const networkOrFirstLayer =
    layers.find(
      (l) =>
        l.name.toLowerCase().includes('icons') ||
        l.name.toLowerCase().includes('watchpoint'),
    ) ?? layers[0];

  return {
    activeEraId: firstEraId,
    compareEraAId: firstEraId,
    compareEraBId: lastEraId,
    activeLayerId: networkOrFirstLayer?.id ?? '',
  };
}

const initialProject = createCleanStarterProject();
const initialIds = resolveInitialIds(initialProject);

export const useMapStore = create<MapStoreState>((set, get) => ({
  project: initialProject,
  activeEraId: initialIds.activeEraId,
  ghostEraId: null,
  ghostOpacity: 0.3,
  activeTool: 'select',
  activeLayerId: initialIds.activeLayerId,
  selectedFeatureIds: [],
  mode: 'edit',
  compareEraAId: initialIds.compareEraAId,
  compareEraBId: initialIds.compareEraBId,
  compareLayout: 'swipe',
  compareIncludeDmOnly: true,
  uiScale: 1,
  theme: 'light',
  leftSidebarOpen: true,
  saveStatus: 'saved',
  showOtherEraLayers: false,
  showWelcomeModal: false,
  toolDefaults: {
    iconKey: 'node',
    pinStyle: 'circle',
    iconSize: 22,
    iconColor: '#1C1B1A',
    iconFillColor: '#F8F7F4',
    lineStyle: 'dashed',
    lineColor: '#1C1B1A',
    lineWidth: 2,
    lineClosed: false,
    lineShowDistances: true,
    regionFillColor: '#D4846A',
    regionFillOpacity: 0.3,
    regionStrokeColor: '#5B2F1F',
    pathColor: '#5C4632',
    pathWidth: 2.5,
    pathSmooth: true,
    labelFontSize: 24,
    labelColor: '#1C1B1A',
  },
  past: [],
  future: [],
  transactionSnapshot: null,

  loadProject: (project, closeWelcome = true) => {
    const ids = resolveInitialIds(project);
    set({
      project,
      activeEraId: ids.activeEraId,
      ghostEraId: null,
      activeLayerId: ids.activeLayerId,
      selectedFeatureIds: [],
      compareEraAId: ids.compareEraAId,
      compareEraBId: ids.compareEraBId,
      past: [],
      future: [],
      transactionSnapshot: null,
      saveStatus: 'unsaved',
      showWelcomeModal: closeWelcome ? false : get().showWelcomeModal,
    });
  },

  setShowWelcomeModal: (open) => set({ showWelcomeModal: open }),

  setProjectName: (name) =>
    set((s) => ({
      past: pushPast(s.past, s.project),
      future: [],
      saveStatus: 'unsaved',
      project: withUpdatedTimestamp({ ...s.project, name }),
    })),

  setSaveStatus: (saveStatus) => set({ saveStatus }),
  setUiScale: (uiScale) => set({ uiScale }),
  setTheme: (theme) => set({ theme }),
  toggleLeftSidebar: () => set((s) => ({ leftSidebarOpen: !s.leftSidebarOpen })),

  setActiveEra: (activeEraId) =>
    set((s) => ({
      activeEraId,
      ghostEraId: s.ghostEraId === activeEraId ? null : s.ghostEraId,
      selectedFeatureIds: [],
    })),

  setGhostEra: (ghostEraId) => set({ ghostEraId }),
  setGhostOpacity: (ghostOpacity) => set({ ghostOpacity }),
  setActiveTool: (activeTool) => set({ activeTool }),
  setActiveLayer: (activeLayerId) => set({ activeLayerId }),
  setSelectedFeatureIds: (selectedFeatureIds) => set({ selectedFeatureIds }),

  toggleSelectFeature: (id, multi) =>
    set((s) => {
      if (!multi) {
        return { selectedFeatureIds: [id] };
      }
      const exists = s.selectedFeatureIds.includes(id);
      return {
        selectedFeatureIds: exists
          ? s.selectedFeatureIds.filter((fid) => fid !== id)
          : [...s.selectedFeatureIds, id],
      };
    }),

  setMode: (mode) => set({ mode, selectedFeatureIds: [] }),
  setCompareConfig: (patch) => set((s) => ({ ...s, ...patch })),
  setShowOtherEraLayers: (showOtherEraLayers) => set({ showOtherEraLayers }),
  updateToolDefaults: (patch) =>
    set((s) => ({ toolDefaults: { ...s.toolDefaults, ...patch } })),

  beginHistoryTransaction: () => {
    const s = get();
    if (!s.transactionSnapshot) {
      set({ transactionSnapshot: s.project });
    }
  },

  commitHistoryTransaction: () => {
    const s = get();
    if (!s.transactionSnapshot) return;
    if (s.transactionSnapshot !== s.project) {
      set({
        past: pushPast(s.past, s.transactionSnapshot),
        future: [],
        transactionSnapshot: null,
        saveStatus: 'unsaved',
      });
    } else {
      set({ transactionSnapshot: null });
    }
  },

  undo: () =>
    set((s) => {
      if (s.past.length === 0) return s;
      const previous = s.past[s.past.length - 1]!;
      const nextPast = s.past.slice(0, -1);
      const eras = getSortedEras(previous.eras);
      const validEra = eras.some((e) => e.id === s.activeEraId)
        ? s.activeEraId
        : (eras[0]?.id ?? s.activeEraId);
      return {
        project: previous,
        past: nextPast,
        future: [s.project, ...s.future],
        activeEraId: validEra,
        selectedFeatureIds: [],
        saveStatus: 'unsaved',
      };
    }),

  redo: () =>
    set((s) => {
      if (s.future.length === 0) return s;
      const next = s.future[0]!;
      const nextFuture = s.future.slice(1);
      const eras = getSortedEras(next.eras);
      const validEra = eras.some((e) => e.id === s.activeEraId)
        ? s.activeEraId
        : (eras[0]?.id ?? s.activeEraId);
      return {
        project: next,
        past: pushPast(s.past, s.project),
        future: nextFuture,
        activeEraId: validEra,
        selectedFeatureIds: [],
        saveStatus: 'unsaved',
      };
    }),

  addEra: (name, subtitle) => {
    const id = createId();
    set((s) => {
      const sorted = getSortedEras(s.project.eras);
      const maxOrder = sorted.reduce((m, e) => Math.max(m, e.order), -1);
      const newEra: Era = {
        id,
        name: name.trim() || `Era ${sorted.length + 1}`,
        subtitle: subtitle?.trim() || undefined,
        order: maxOrder + 1,
        baseMapAssetId: null,
      };
      return {
        past: pushPast(s.past, s.project),
        future: [],
        saveStatus: 'unsaved',
        activeEraId: id,
        project: withUpdatedTimestamp({
          ...s.project,
          eras: [...s.project.eras, newEra],
        }),
      };
    });
    return id;
  },

  updateEra: (eraId, patch) =>
    set((s) => ({
      past: pushPast(s.past, s.project),
      future: [],
      saveStatus: 'unsaved',
      project: withUpdatedTimestamp({
        ...s.project,
        eras: s.project.eras.map((e) => (e.id === eraId ? { ...e, ...patch } : e)),
      }),
    })),

  moveEra: (eraId, direction) =>
    set((s) => {
      const sorted = getSortedEras(s.project.eras);
      const idx = sorted.findIndex((e) => e.id === eraId);
      const targetIdx = idx + direction;
      if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return s;

      const reordered = [...sorted];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(targetIdx, 0, moved!);
      const normalized = reordered.map((e, i) => ({ ...e, order: i }));

      return {
        past: pushPast(s.past, s.project),
        future: [],
        saveStatus: 'unsaved',
        project: withUpdatedTimestamp({ ...s.project, eras: normalized }),
      };
    }),

  deleteEra: (eraId) =>
    set((s) => {
      if (s.project.eras.length <= 1) return s;
      const sorted = getSortedEras(s.project.eras).filter((e) => e.id !== eraId);
      const fallbackEraId = sorted[0]!.id;
      const remainingSet = new Set(sorted.map((e) => e.id));

      const fixSpan = (span: EraSpan): EraSpan => {
        if (span.mode === 'timeless') return span;
        const startOk = span.startEraId && remainingSet.has(span.startEraId);
        const endOk = span.endEraId && remainingSet.has(span.endEraId);
        return {
          mode: 'range',
          startEraId: startOk ? span.startEraId : fallbackEraId,
          endEraId: span.endEraId === null ? null : endOk ? span.endEraId : fallbackEraId,
        };
      };

      const normalizedEras = sorted.map((e, idx) => ({ ...e, order: idx }));

      return {
        past: pushPast(s.past, s.project),
        future: [],
        saveStatus: 'unsaved',
        activeEraId: s.activeEraId === eraId ? fallbackEraId : s.activeEraId,
        ghostEraId: s.ghostEraId === eraId ? null : s.ghostEraId,
        compareEraAId: s.compareEraAId === eraId ? fallbackEraId : s.compareEraAId,
        compareEraBId:
          s.compareEraBId === eraId
            ? (normalizedEras[normalizedEras.length - 1]?.id ?? fallbackEraId)
            : s.compareEraBId,
        project: withUpdatedTimestamp({
          ...s.project,
          eras: normalizedEras,
          layers: s.project.layers.map((l) => ({
            ...l,
            eraSpan: fixSpan(l.eraSpan),
          })),
          features: s.project.features.map((f) =>
            f.eraSpanOverride ? { ...f, eraSpanOverride: fixSpan(f.eraSpanOverride) } : f,
          ),
        }),
      };
    }),

  addLayer: (name, eraSpan) => {
    const id = createId();
    set((s) => {
      const maxOrder = s.project.layers.reduce((m, l) => Math.max(m, l.order), -1);
      const newLayer: Layer = {
        id,
        name: name.trim() || `Layer ${s.project.layers.length + 1}`,
        order: maxOrder + 1,
        visible: true,
        locked: false,
        opacity: 1,
        dmOnly: false,
        eraSpan: eraSpan ?? { mode: 'timeless' },
      };
      return {
        past: pushPast(s.past, s.project),
        future: [],
        saveStatus: 'unsaved',
        activeLayerId: id,
        project: withUpdatedTimestamp({
          ...s.project,
          layers: [...s.project.layers, newLayer],
        }),
      };
    });
    return id;
  },

  updateLayer: (layerId, patch) =>
    set((s) => ({
      past: pushPast(s.past, s.project),
      future: [],
      saveStatus: 'unsaved',
      project: withUpdatedTimestamp({
        ...s.project,
        layers: s.project.layers.map((l) => (l.id === layerId ? { ...l, ...patch } : l)),
      }),
    })),

  moveLayer: (layerId, direction) =>
    set((s) => {
      const sorted = getSortedLayers(s.project.layers);
      const idx = sorted.findIndex((l) => l.id === layerId);
      const targetIdx = idx + direction;
      if (idx < 0 || targetIdx < 0 || targetIdx >= sorted.length) return s;

      const reordered = [...sorted];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(targetIdx, 0, moved!);
      const normalized = reordered.map((l, i) => ({ ...l, order: i }));

      return {
        past: pushPast(s.past, s.project),
        future: [],
        saveStatus: 'unsaved',
        project: withUpdatedTimestamp({ ...s.project, layers: normalized }),
      };
    }),

  deleteLayer: (layerId) =>
    set((s) => {
      if (s.project.layers.length <= 1) return s;
      const remaining = getSortedLayers(s.project.layers)
        .filter((l) => l.id !== layerId)
        .map((l, idx) => ({ ...l, order: idx }));
      const nextActive =
        s.activeLayerId === layerId ? (remaining[0]?.id ?? '') : s.activeLayerId;
      return {
        past: pushPast(s.past, s.project),
        future: [],
        saveStatus: 'unsaved',
        activeLayerId: nextActive,
        selectedFeatureIds: [],
        project: withUpdatedTimestamp({
          ...s.project,
          layers: remaining,
          features: s.project.features.filter((f) => f.layerId !== layerId),
        }),
      };
    }),

  cloneLayerToTargetEra: (layerId, targetEraId) => {
    const s = get();
    const cloned = cloneLayerForEra(s.project, layerId, targetEraId);
    if (!cloned) return null;

    set({
      past: pushPast(s.past, s.project),
      future: [],
      saveStatus: 'unsaved',
      activeEraId: targetEraId,
      activeLayerId: cloned.layer.id,
      selectedFeatureIds: [],
      project: withUpdatedTimestamp({
        ...s.project,
        layers: [...s.project.layers, cloned.layer],
        features: [...s.project.features, ...cloned.features],
      }),
    });

    return cloned.layer.id;
  },

  addFeature: (feature, select = true) =>
    set((s) => ({
      past: pushPast(s.past, s.project),
      future: [],
      saveStatus: 'unsaved',
      selectedFeatureIds: select ? [feature.id] : s.selectedFeatureIds,
      project: withUpdatedTimestamp({
        ...s.project,
        features: [...s.project.features, feature],
      }),
    })),

  addFeaturesBatch: (features) =>
    set((s) => ({
      past: pushPast(s.past, s.project),
      future: [],
      saveStatus: 'unsaved',
      project: withUpdatedTimestamp({
        ...s.project,
        features: [...s.project.features, ...features],
      }),
    })),

  updateFeature: (featureId, updater, recordHistory = true) =>
    set((s) => {
      const updated = withUpdatedTimestamp({
        ...s.project,
        features: s.project.features.map((f) => (f.id === featureId ? updater(f) : f)),
      });
      if (!recordHistory) {
        return { project: updated, saveStatus: 'unsaved' };
      }
      return {
        past: pushPast(s.past, s.project),
        future: [],
        saveStatus: 'unsaved',
        project: updated,
      };
    }),

  deleteFeatures: (ids) =>
    set((s) => {
      if (ids.length === 0) return s;
      const delSet = new Set(ids);
      // Remove features and also clean up straight-line endpoints pointing to deleted icons
      const remaining: MapFeature[] = [];
      for (const f of s.project.features) {
        if (delSet.has(f.id)) continue;
        if (f.type === 'straight-line') {
          const nextNodes = f.nodes.filter(
            (n) => !(n.kind === 'icon' && delSet.has(n.iconId)),
          );
          if (nextNodes.length >= 2) {
            remaining.push({ ...f, nodes: nextNodes });
          }
        } else {
          remaining.push(f);
        }
      }

      return {
        past: pushPast(s.past, s.project),
        future: [],
        saveStatus: 'unsaved',
        selectedFeatureIds: [],
        project: withUpdatedTimestamp({
          ...s.project,
          features: remaining,
        }),
      };
    }),

  duplicateFeature: (featureId) => {
    const s = get();
    const source = s.project.features.find((f) => f.id === featureId);
    if (!source) return null;
    const newId = createId();

    let copy: MapFeature;
    if (source.type === 'icon') {
      copy = { ...source, id: newId, name: `${source.name} Copy`, x: source.x + 28, y: source.y + 28, externalRef: undefined };
    } else if (source.type === 'label') {
      copy = { ...source, id: newId, name: `${source.name} Copy`, x: source.x + 28, y: source.y + 28, externalRef: undefined };
    } else if (source.type === 'region') {
      copy = {
        ...source,
        id: newId,
        name: `${source.name} Copy`,
        points: source.points.map((p) => ({ x: p.x + 28, y: p.y + 28 })),
        externalRef: undefined,
      };
    } else if (source.type === 'path') {
      copy = {
        ...source,
        id: newId,
        name: `${source.name} Copy`,
        points: source.points.map((p) => ({ x: p.x + 28, y: p.y + 28 })),
        externalRef: undefined,
      };
    } else {
      copy = {
        ...source,
        id: newId,
        name: `${source.name} Copy`,
        nodes: source.nodes.map((n) =>
          n.kind === 'point' ? { kind: 'point', x: n.x + 28, y: n.y + 28 } : { ...n },
        ),
        externalRef: undefined,
      };
    }

    set({
      past: pushPast(s.past, s.project),
      future: [],
      saveStatus: 'unsaved',
      selectedFeatureIds: [newId],
      project: withUpdatedTimestamp({
        ...s.project,
        features: [...s.project.features, copy],
      }),
    });

    return newId;
  },

  setDefaultBaseMap: (asset) =>
    set((s) => ({
      past: pushPast(s.past, s.project),
      future: [],
      saveStatus: 'unsaved',
      project: withUpdatedTimestamp({
        ...s.project,
        canvas: {
          ...s.project.canvas,
          width: asset.width > 0 ? asset.width : s.project.canvas.width,
          height: asset.height > 0 ? asset.height : s.project.canvas.height,
          defaultBaseMapAssetId: asset.id,
        },
        assets: {
          ...s.project.assets,
          [asset.id]: asset,
        },
      }),
    })),

  setEraBaseMap: (eraId, asset) =>
    set((s) => ({
      past: pushPast(s.past, s.project),
      future: [],
      saveStatus: 'unsaved',
      project: withUpdatedTimestamp({
        ...s.project,
        eras: s.project.eras.map((e) =>
          e.id === eraId ? { ...e, baseMapAssetId: asset ? asset.id : null } : e,
        ),
        assets: asset
          ? { ...s.project.assets, [asset.id]: asset }
          : s.project.assets,
      }),
    })),

  addCustomIconAsset: (asset) =>
    set((s) => ({
      past: pushPast(s.past, s.project),
      future: [],
      saveStatus: 'unsaved',
      project: withUpdatedTimestamp({
        ...s.project,
        assets: { ...s.project.assets, [asset.id]: asset },
      }),
    })),

  updateScale: (patch) =>
    set((s) => ({
      past: pushPast(s.past, s.project),
      future: [],
      saveStatus: 'unsaved',
      project: withUpdatedTimestamp({
        ...s.project,
        scale: { ...s.project.scale, ...patch },
      }),
    })),

  updateGrid: (patch) =>
    set((s) => ({
      past: pushPast(s.past, s.project),
      future: [],
      saveStatus: 'unsaved',
      project: withUpdatedTimestamp({
        ...s.project,
        grid: { ...s.project.grid, ...patch },
      }),
    })),
}));

export function createNewEmptyProject(name: string): MapProject {
  return createBlankProject(name);
}
