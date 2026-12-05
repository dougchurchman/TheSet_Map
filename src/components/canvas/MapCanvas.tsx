import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  Hand,
  MapPin,
  Maximize2,
  Minus,
  MousePointer,
  Pentagon,
  Plus,
  Spline,
  Type,
  Waypoints,
} from 'lucide-react';
import { resolveBuiltInIcon } from '../../assets/fantasyIcons';
import { getVisibleFeaturesForEra } from '../../model/chronology';
import {
  distanceBetween,
  formatDistance,
  pointsToPolygonPath,
  snapAnglePoint,
  type Point,
} from '../../model/geometry';
import {
  createId,
  type IconFeature,
  type ID,
  type LineEndpoint,
  type StraightLineFeature,
} from '../../model/schema';
import { useMapStore, type ToolId } from '../../store/useMapStore';
import { SymbolPalettePopover } from '../panels/SymbolPalettePopover';
import { ScaleBarHud } from './ScaleBarHud';
import { SvgMapContent, type SvgMapHandlers } from './SvgMapContent';
import { useViewport } from './useViewport';

const FLOATING_TOOLS: Array<{
  id: ToolId;
  label: string;
  shortcut: string;
  icon: typeof MousePointer;
}> = [
  { id: 'select', label: 'Select', shortcut: 'V (or Esc)', icon: MousePointer },
  { id: 'pan', label: 'Pan', shortcut: 'H · Hold Space / Shift / Cmd', icon: Hand },
  { id: 'icon', label: 'Icon', shortcut: 'I', icon: MapPin },
  { id: 'straight-line', label: 'Line', shortcut: 'L', icon: Waypoints },
  { id: 'region', label: 'Region', shortcut: 'R', icon: Pentagon },
  { id: 'path', label: 'Path', shortcut: 'P', icon: Spline },
  { id: 'label', label: 'Label', shortcut: 'T', icon: Type },
];

type DragOperation =
  | { kind: 'pan'; lastClientX: number; lastClientY: number }
  | { kind: 'icon'; iconId: ID; offsetX: number; offsetY: number }
  | { kind: 'label'; labelId: ID; offsetX: number; offsetY: number }
  | { kind: 'region-vertex'; regionId: ID; index: number }
  | { kind: 'path-vertex'; pathId: ID; index: number }
  | { kind: 'free-node'; lineId: ID; index: number };

export function MapCanvas() {
  const project = useMapStore((s) => s.project);
  const activeEraId = useMapStore((s) => s.activeEraId);
  const ghostEraId = useMapStore((s) => s.ghostEraId);
  const ghostOpacity = useMapStore((s) => s.ghostOpacity);
  const activeTool = useMapStore((s) => s.activeTool);
  const activeLayerId = useMapStore((s) => s.activeLayerId);
  const selectedFeatureIds = useMapStore((s) => s.selectedFeatureIds);
  const toolDefaults = useMapStore((s) => s.toolDefaults);

  const setActiveTool = useMapStore((s) => s.setActiveTool);
  const setSelectedFeatureIds = useMapStore((s) => s.setSelectedFeatureIds);
  const toggleSelectFeature = useMapStore((s) => s.toggleSelectFeature);
  const addFeature = useMapStore((s) => s.addFeature);
  const updateFeature = useMapStore((s) => s.updateFeature);
  const deleteFeatures = useMapStore((s) => s.deleteFeatures);
  const updateScale = useMapStore((s) => s.updateScale);
  const updateToolDefaults = useMapStore((s) => s.updateToolDefaults);
  const addCustomIconAsset = useMapStore((s) => s.addCustomIconAsset);
  const beginHistoryTransaction = useMapStore((s) => s.beginHistoryTransaction);
  const commitHistoryTransaction = useMapStore((s) => s.commitHistoryTransaction);
  const undo = useMapStore((s) => s.undo);
  const redo = useMapStore((s) => s.redo);

  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const {
    viewport,
    fitToContainer,
    zoomAtPoint,
    panBy,
    resetTo100,
    screenToMap,
  } = useViewport(project.canvas.width, project.canvas.height);

  const [spacePressed, setSpacePressed] = useState(false);
  const [shiftPressed, setShiftPressed] = useState(false);
  const [metaPressed, setMetaPressed] = useState(false);
  const [dragOp, setDragOp] = useState<DragOperation | null>(null);
  const [cursorMapPt, setCursorMapPt] = useState<Point | null>(null);

  // Drafting states for multi-point tools
  const [draftLineNodes, setDraftLineNodes] = useState<LineEndpoint[]>([]);
  const [draftPoints, setDraftPoints] = useState<Point[]>([]);
  const [calibrationPts, setCalibrationPts] = useState<Point[]>([]);
  const [calibrationDist, setCalibrationDist] = useState('500');
  const [calibrationUnit, setCalibrationUnit] = useState<'mi' | 'km'>(project.scale.unit);
  const [toolPaletteOpen, setToolPaletteOpen] = useState(false);

  // Fit canvas on mount and when project ID changes
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    fitToContainer(el.clientWidth, el.clientHeight);
  }, [project.id, fitToContainer]);

  // Visible icons in the active Era (for magnetic straight-line snapping)
  const visibleIcons = useMemo(() => {
    const groups = getVisibleFeaturesForEra(project, activeEraId, {
      includeDmOnly: true,
    });
    const icons: IconFeature[] = [];
    for (const g of groups) {
      for (const f of g.features) {
        if (f.type === 'icon') icons.push(f);
      }
    }
    return icons;
  }, [project, activeEraId]);

  const findNearestIcon = useCallback(
    (pt: Point, thresholdPx = 28): IconFeature | null => {
      const scaledThreshold = thresholdPx / Math.max(0.4, viewport.zoom);
      let best: IconFeature | null = null;
      let bestDist = scaledThreshold;
      for (const icon of visibleIcons) {
        const d = distanceBetween(pt, { x: icon.x, y: icon.y });
        if (d <= bestDist) {
          bestDist = d;
          best = icon;
        }
      }
      return best;
    },
    [visibleIcons, viewport.zoom],
  );

  const snapIconTarget = useMemo(() => {
    if (!cursorMapPt) return null;
    if (activeTool === 'straight-line' || dragOp?.kind === 'free-node') {
      return findNearestIcon(cursorMapPt);
    }
    return null;
  }, [cursorMapPt, activeTool, dragOp, findNearestIcon]);

  const activeLayerLocked = useMemo(() => {
    const layer = project.layers.find((l) => l.id === activeLayerId);
    return layer?.locked ?? false;
  }, [project.layers, activeLayerId]);

  const finishDraftLine = useCallback(
    (closed: boolean) => {
      if (draftLineNodes.length < 2 || !activeLayerId) {
        setDraftLineNodes([]);
        return;
      }
      addFeature({
        id: createId(),
        layerId: activeLayerId,
        name: closed ? 'Geometric Network' : 'Straight Line',
        tags: [],
        type: 'straight-line',
        nodes: draftLineNodes,
        closed,
        strokeColor: toolDefaults.lineColor,
        strokeWidth: toolDefaults.lineWidth,
        lineStyle: toolDefaults.lineStyle,
        arrowEnd: false,
        showDistances: toolDefaults.lineShowDistances,
        distanceLabelSize: 16,
      });
      setDraftLineNodes([]);
    },
    [draftLineNodes, activeLayerId, addFeature, toolDefaults],
  );

  const finishDraftRegionOrPath = useCallback(() => {
    if (!activeLayerId) {
      setDraftPoints([]);
      return;
    }
    if (activeTool === 'region' && draftPoints.length >= 3) {
      addFeature({
        id: createId(),
        layerId: activeLayerId,
        name: 'New Region',
        tags: [],
        type: 'region',
        points: draftPoints,
        fillColor: toolDefaults.regionFillColor,
        fillOpacity: toolDefaults.regionFillOpacity,
        strokeColor: toolDefaults.regionStrokeColor,
        strokeWidth: 2,
        strokeStyle: 'solid',
        showLabel: true,
        labelFontSize: 30,
        labelColor: '#231A11',
      });
    } else if (activeTool === 'path' && draftPoints.length >= 2) {
      addFeature({
        id: createId(),
        layerId: activeLayerId,
        name: 'New Route',
        tags: [],
        type: 'path',
        points: draftPoints,
        smooth: toolDefaults.pathSmooth,
        strokeColor: toolDefaults.pathColor,
        strokeWidth: toolDefaults.pathWidth,
        lineStyle: 'dashed',
      });
    }
    setDraftPoints([]);
  }, [activeLayerId, activeTool, draftPoints, addFeature, toolDefaults]);

  // Auto-open floating Symbol Palette when switching to Icon tool; clear drafts on tool/era change
  useEffect(() => {
    setDraftLineNodes([]);
    setDraftPoints([]);
    setCalibrationPts([]);
    setToolPaletteOpen(activeTool === 'icon');
  }, [activeTool, activeEraId]);

  // Keyboard shortcuts
  useEffect(() => {
    const isTypingTarget = (el: EventTarget | null) =>
      el instanceof HTMLInputElement ||
      el instanceof HTMLTextAreaElement ||
      el instanceof HTMLSelectElement;

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setSpacePressed(true);
      }
      if (e.key === 'Shift') setShiftPressed(true);
      if (e.key === 'Meta' || e.key === 'Control') setMetaPressed(true);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }

      if (e.key === 'Escape') {
        setDraftLineNodes([]);
        setDraftPoints([]);
        setCalibrationPts([]);
        setSelectedFeatureIds([]);
        setActiveTool('select');
      } else if (e.key === 'Enter') {
        if (activeTool === 'straight-line' && draftLineNodes.length >= 2) {
          finishDraftLine(toolDefaults.lineClosed);
        } else if (
          (activeTool === 'region' && draftPoints.length >= 3) ||
          (activeTool === 'path' && draftPoints.length >= 2)
        ) {
          finishDraftRegionOrPath();
        }
      } else if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedFeatureIds.length > 0
      ) {
        e.preventDefault();
        deleteFeatures(selectedFeatureIds);
      } else if (e.key === '0' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        const el = stageRef.current;
        if (el) fitToContainer(el.clientWidth, el.clientHeight);
      } else if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        const lower = e.key.toLowerCase();
        const toolByKey: Record<string, ToolId> = {
          v: 'select',
          h: 'pan',
          i: 'icon',
          l: 'straight-line',
          r: 'region',
          p: 'path',
          t: 'label',
        };
        const nextTool = toolByKey[lower];
        if (nextTool) {
          e.preventDefault();
          setDraftLineNodes([]);
          setDraftPoints([]);
          setCalibrationPts([]);
          setActiveTool(nextTool);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
      if (e.key === 'Shift') setShiftPressed(false);
      if (e.key === 'Meta' || e.key === 'Control') setMetaPressed(false);
    };

    const onWindowBlur = () => {
      setSpacePressed(false);
      setShiftPressed(false);
      setMetaPressed(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [
    activeTool,
    draftLineNodes,
    draftPoints,
    selectedFeatureIds,
    toolDefaults.lineClosed,
    finishDraftLine,
    finishDraftRegionOrPath,
    deleteFeatures,
    fitToContainer,
    setActiveTool,
    setSelectedFeatureIds,
    undo,
    redo,
  ]);

  const toMapPoint = useCallback(
    (clientX: number, clientY: number): Point | null => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return null;
      return screenToMap(clientX, clientY, rect);
    },
    [screenToMap],
  );

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    zoomAtPoint(factor, e.clientX - rect.left, e.clientY - rect.top);
  };

  const isLineDrafting = activeTool === 'straight-line' && draftLineNodes.length > 0;
  const isPanOverride = spacePressed || metaPressed || (shiftPressed && !isLineDrafting);
  const effectiveTool: ToolId = isPanOverride ? 'pan' : activeTool;

  const handleStagePointerDownCapture = (e: React.PointerEvent<SVGSVGElement>) => {
    const modifierPan = e.metaKey || e.ctrlKey || (e.shiftKey && !isLineDrafting);
    if (e.button === 1 || isPanOverride || activeTool === 'pan' || modifierPan) {
      e.stopPropagation();
      setDragOp({
        kind: 'pan',
        lastClientX: e.clientX,
        lastClientY: e.clientY,
      });
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handleStagePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button === 1 || isPanOverride || activeTool === 'pan') {
      setDragOp({
        kind: 'pan',
        lastClientX: e.clientX,
        lastClientY: e.clientY,
      });
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (e.button !== 0) return;

    const pt = toMapPoint(e.clientX, e.clientY);
    if (!pt) return;

    if (activeTool === 'select') {
      setSelectedFeatureIds([]);
      return;
    }

    if (activeTool === 'calibrate-scale') {
      if (calibrationPts.length === 0) {
        setCalibrationPts([pt]);
      } else if (calibrationPts.length === 1) {
        setCalibrationPts([calibrationPts[0]!, pt]);
      } else {
        setCalibrationPts([pt]);
      }
      return;
    }

    if (activeLayerLocked || !activeLayerId) {
      return;
    }

    if (activeTool === 'icon') {
      setToolPaletteOpen(false);
      addFeature({
        id: createId(),
        layerId: activeLayerId,
        name: 'New Marker',
        tags: [],
        type: 'icon',
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        iconKey: toolDefaults.iconKey,
        size: toolDefaults.iconSize,
        pinStyle: toolDefaults.pinStyle,
        color: toolDefaults.iconColor,
        fillColor: toolDefaults.iconFillColor,
        showLabel: true,
        labelOffsetY: Math.round(toolDefaults.iconSize * 0.72 + 6),
      });
      return;
    }

    if (activeTool === 'label') {
      addFeature({
        id: createId(),
        layerId: activeLayerId,
        name: 'New Label',
        tags: [],
        type: 'label',
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        text: 'New Territory',
        fontSize: toolDefaults.labelFontSize,
        fontFamily: 'display',
        color: toolDefaults.labelColor,
        haloColor: '#F4ECD8',
        letterSpacing: 3,
        rotation: 0,
        curveAmount: 0,
      });
      return;
    }

    if (activeTool === 'straight-line') {
      const snappedIcon = findNearestIcon(pt);
      // Check if clicking the first node closes the loop
      if (draftLineNodes.length >= 3) {
        const firstNode = draftLineNodes[0]!;
        if (
          (firstNode.kind === 'icon' && snappedIcon?.id === firstNode.iconId) ||
          (firstNode.kind === 'point' &&
            distanceBetween(pt, { x: firstNode.x, y: firstNode.y }) < 18 / viewport.zoom)
        ) {
          finishDraftLine(true);
          return;
        }
      }

      if (snappedIcon) {
        setDraftLineNodes((prev) => [
          ...prev,
          { kind: 'icon', iconId: snappedIcon.id },
        ]);
      } else {
        let finalPt = pt;
        if (shiftPressed && draftLineNodes.length > 0) {
          const prevNode = draftLineNodes[draftLineNodes.length - 1]!;
          const origin =
            prevNode.kind === 'point'
              ? prevNode
              : visibleIcons.find((i) => i.id === prevNode.iconId) ?? pt;
          finalPt = snapAnglePoint(origin, pt, 15);
        }
        setDraftLineNodes((prev) => [
          ...prev,
          { kind: 'point', x: Math.round(finalPt.x), y: Math.round(finalPt.y) },
        ]);
      }
      return;
    }

    if (activeTool === 'region') {
      if (
        draftPoints.length >= 3 &&
        distanceBetween(pt, draftPoints[0]!) < 18 / viewport.zoom
      ) {
        finishDraftRegionOrPath();
        return;
      }
      setDraftPoints((prev) => [...prev, { x: Math.round(pt.x), y: Math.round(pt.y) }]);
      return;
    }

    if (activeTool === 'path') {
      setDraftPoints((prev) => [...prev, { x: Math.round(pt.x), y: Math.round(pt.y) }]);
    }
  };

  const handleStageDoubleClick = () => {
    if (activeTool === 'straight-line' && draftLineNodes.length >= 2) {
      finishDraftLine(toolDefaults.lineClosed);
    } else if (
      (activeTool === 'region' && draftPoints.length >= 3) ||
      (activeTool === 'path' && draftPoints.length >= 2)
    ) {
      finishDraftRegionOrPath();
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = toMapPoint(e.clientX, e.clientY);
    if (pt) {
      setCursorMapPt(pt);
    }

    if (!dragOp) return;

    if (dragOp.kind === 'pan') {
      const dx = e.clientX - dragOp.lastClientX;
      const dy = e.clientY - dragOp.lastClientY;
      panBy(dx, dy);
      setDragOp({ ...dragOp, lastClientX: e.clientX, lastClientY: e.clientY });
      return;
    }

    if (!pt) return;

    if (dragOp.kind === 'icon') {
      updateFeature(
        dragOp.iconId,
        (f) =>
          f.type === 'icon'
            ? {
                ...f,
                x: Math.round(pt.x - dragOp.offsetX),
                y: Math.round(pt.y - dragOp.offsetY),
              }
            : f,
        false,
      );
    } else if (dragOp.kind === 'label') {
      updateFeature(
        dragOp.labelId,
        (f) =>
          f.type === 'label'
            ? {
                ...f,
                x: Math.round(pt.x - dragOp.offsetX),
                y: Math.round(pt.y - dragOp.offsetY),
              }
            : f,
        false,
      );
    } else if (dragOp.kind === 'region-vertex') {
      updateFeature(
        dragOp.regionId,
        (f) => {
          if (f.type !== 'region') return f;
          const pts = [...f.points];
          pts[dragOp.index] = { x: Math.round(pt.x), y: Math.round(pt.y) };
          return { ...f, points: pts };
        },
        false,
      );
    } else if (dragOp.kind === 'path-vertex') {
      updateFeature(
        dragOp.pathId,
        (f) => {
          if (f.type !== 'path') return f;
          const pts = [...f.points];
          pts[dragOp.index] = { x: Math.round(pt.x), y: Math.round(pt.y) };
          return { ...f, points: pts };
        },
        false,
      );
    } else if (dragOp.kind === 'free-node') {
      updateFeature(
        dragOp.lineId,
        (f) => {
          if (f.type !== 'straight-line') return f;
          const nodes = [...f.nodes];
          nodes[dragOp.index] = {
            kind: 'point',
            x: Math.round(pt.x),
            y: Math.round(pt.y),
          };
          return { ...f, nodes };
        },
        false,
      );
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragOp) return;

    // If finishing a free-node drag near an icon, snap-bind to that icon!
    if (dragOp.kind === 'free-node' && cursorMapPt) {
      const snap = findNearestIcon(cursorMapPt);
      if (snap) {
        updateFeature(
          dragOp.lineId,
          (f) => {
            if (f.type !== 'straight-line') return f;
            const nodes = [...f.nodes];
            nodes[dragOp.index] = { kind: 'icon', iconId: snap.id };
            return { ...f, nodes };
          },
          false,
        );
      }
    }

    if (dragOp.kind !== 'pan') {
      commitHistoryTransaction();
    }
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragOp(null);
  };

  const svgHandlers = useMemo<SvgMapHandlers>(
    () => ({
      onSelectFeature: (id, e) => {
        if (activeTool !== 'select') return;
        toggleSelectFeature(id, e.shiftKey);
      },
      onIconPointerDown: (id, e) => {
        if (activeTool === 'straight-line') {
          if (draftLineNodes.length >= 3) {
            const first = draftLineNodes[0]!;
            if (first.kind === 'icon' && first.iconId === id) {
              finishDraftLine(true);
              return;
            }
          }
          setDraftLineNodes((prev) => [...prev, { kind: 'icon', iconId: id }]);
          return;
        }

        if (activeTool !== 'select') return;
        toggleSelectFeature(id, e.shiftKey);
        const feat = project.features.find((f) => f.id === id);
        const layer = feat ? project.layers.find((l) => l.id === feat.layerId) : undefined;
        const pt = toMapPoint(e.clientX, e.clientY);
        if (!feat || feat.type !== 'icon' || !pt || layer?.locked) return;

        beginHistoryTransaction();
        setDragOp({
          kind: 'icon',
          iconId: id,
          offsetX: pt.x - feat.x,
          offsetY: pt.y - feat.y,
        });
      },
      onLabelPointerDown: (id, e) => {
        if (activeTool !== 'select') return;
        toggleSelectFeature(id, e.shiftKey);
        const feat = project.features.find((f) => f.id === id);
        const layer = feat ? project.layers.find((l) => l.id === feat.layerId) : undefined;
        const pt = toMapPoint(e.clientX, e.clientY);
        if (!feat || feat.type !== 'label' || !pt || layer?.locked) return;

        beginHistoryTransaction();
        setDragOp({
          kind: 'label',
          labelId: id,
          offsetX: pt.x - feat.x,
          offsetY: pt.y - feat.y,
        });
      },
      onRegionVertexPointerDown: (regionId, index) => {
        beginHistoryTransaction();
        setDragOp({ kind: 'region-vertex', regionId, index });
      },
      onInsertRegionVertex: (regionId, afterIndex, pt) => {
        updateFeature(regionId, (f) => {
          if (f.type !== 'region') return f;
          const pts = [...f.points];
          pts.splice(afterIndex + 1, 0, {
            x: Math.round(pt.x),
            y: Math.round(pt.y),
          });
          return { ...f, points: pts };
        });
      },
      onDeleteRegionVertex: (regionId, index) => {
        updateFeature(regionId, (f) => {
          if (f.type !== 'region' || f.points.length <= 3) return f;
          const pts = f.points.filter((_, i) => i !== index);
          return { ...f, points: pts };
        });
      },
      onPathVertexPointerDown: (pathId, index) => {
        beginHistoryTransaction();
        setDragOp({ kind: 'path-vertex', pathId, index });
      },
      onDeletePathVertex: (pathId, index) => {
        updateFeature(pathId, (f) => {
          if (f.type !== 'path' || f.points.length <= 2) return f;
          const pts = f.points.filter((_, i) => i !== index);
          return { ...f, points: pts };
        });
      },
      onFreeNodePointerDown: (lineId, nodeIndex) => {
        beginHistoryTransaction();
        setDragOp({ kind: 'free-node', lineId, index: nodeIndex });
      },
    }),
    [
      activeTool,
      draftLineNodes,
      finishDraftLine,
      toggleSelectFeature,
      project.features,
      project.layers,
      toMapPoint,
      beginHistoryTransaction,
      updateFeature,
    ],
  );

  // Resolve draft straight-line preview coordinates
  const draftLineResolvedPoints = useMemo(() => {
    const iconMap = new Map(visibleIcons.map((i) => [i.id, i]));
    const pts: Point[] = [];
    for (const node of draftLineNodes) {
      if (node.kind === 'point') {
        pts.push({ x: node.x, y: node.y });
      } else {
        const icon = iconMap.get(node.iconId);
        if (icon) pts.push({ x: icon.x, y: icon.y });
      }
    }
    return pts;
  }, [draftLineNodes, visibleIcons]);

  const applyScaleCalibration = () => {
    if (calibrationPts.length !== 2) return;
    const dist = Number(calibrationDist);
    if (!Number.isFinite(dist) || dist <= 0) return;
    const px = distanceBetween(calibrationPts[0]!, calibrationPts[1]!);
    if (px < 4) return;
    updateScale({
      pixelsPerUnit: px / dist,
      unit: calibrationUnit,
    });
    setCalibrationPts([]);
    setActiveTool('select');
  };

  const cursorCss =
    isPanOverride || activeTool === 'pan' || dragOp?.kind === 'pan'
      ? dragOp?.kind === 'pan'
        ? 'grabbing'
        : 'grab'
      : activeTool === 'select'
        ? 'default'
        : 'crosshair';

  const ghostEra = ghostEraId ? project.eras.find((e) => e.id === ghostEraId) : null;

  return (
    <div className="map-stage" ref={stageRef}>
      <svg
        ref={svgRef}
        className="map-svg-viewport"
        style={{ cursor: cursorCss }}
        onWheel={handleWheel}
        onPointerDownCapture={handleStagePointerDownCapture}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onDoubleClick={handleStageDoubleClick}
      >
        <g transform={`translate(${viewport.tx}, ${viewport.ty}) scale(${viewport.zoom})`}>
          <SvgMapContent
            project={project}
            eraId={activeEraId}
            includeDmOnly={true}
            svgIdPrefix="main"
            includeGrid={true}
            ghostEraId={ghostEraId}
            ghostOpacity={ghostOpacity}
            selectedFeatureIds={selectedFeatureIds}
            snapIconId={snapIconTarget?.id ?? null}
            interactive={true}
            handlers={svgHandlers}
          />

          {/* Draft preview for Straight Line tool */}
          {activeTool === 'straight-line' && draftLineResolvedPoints.length > 0 && (
            <g pointerEvents="none">
              <path
                d={pointsToPolygonPath(
                  cursorMapPt
                    ? [
                        ...draftLineResolvedPoints,
                        snapIconTarget
                          ? { x: snapIconTarget.x, y: snapIconTarget.y }
                          : shiftPressed && draftLineResolvedPoints.length > 0
                            ? snapAnglePoint(
                                draftLineResolvedPoints[draftLineResolvedPoints.length - 1]!,
                                cursorMapPt,
                                15,
                              )
                            : cursorMapPt,
                      ]
                    : draftLineResolvedPoints,
                  false,
                )}
                fill="none"
                stroke="#2C5E6E"
                strokeWidth={2.5}
                strokeDasharray="8 5"
              />
              {draftLineResolvedPoints.map((p, idx) => (
                <circle
                  key={idx}
                  cx={p.x}
                  cy={p.y}
                  r={idx === 0 ? 7 : 5}
                  fill={idx === 0 ? '#2C5E6E' : '#F8F7F4'}
                  stroke="#2C5E6E"
                  strokeWidth={2}
                />
              ))}
              {cursorMapPt && draftLineResolvedPoints.length > 0 && (
                <text
                  x={
                    (draftLineResolvedPoints[draftLineResolvedPoints.length - 1]!.x +
                      cursorMapPt.x) /
                    2
                  }
                  y={
                    (draftLineResolvedPoints[draftLineResolvedPoints.length - 1]!.y +
                      cursorMapPt.y) /
                      2 -
                    12
                  }
                  textAnchor="middle"
                  fontFamily="'Source Sans 3', sans-serif"
                  fontSize={14}
                  fontWeight={700}
                  fill="#2C5E6E"
                  stroke="#F8F7F4"
                  strokeWidth={4}
                  paintOrder="stroke"
                >
                  {formatDistance(
                    distanceBetween(
                      draftLineResolvedPoints[draftLineResolvedPoints.length - 1]!,
                      snapIconTarget
                        ? { x: snapIconTarget.x, y: snapIconTarget.y }
                        : cursorMapPt,
                    ) / (project.scale.pixelsPerUnit || 1),
                    project.scale.unit,
                  )}
                </text>
              )}
            </g>
          )}

          {/* Draft preview for Region & Path tools */}
          {(activeTool === 'region' || activeTool === 'path') && draftPoints.length > 0 && (
            <g pointerEvents="none">
              <path
                d={pointsToPolygonPath(
                  cursorMapPt ? [...draftPoints, cursorMapPt] : draftPoints,
                  false,
                )}
                fill={activeTool === 'region' ? 'rgba(44, 94, 110, 0.2)' : 'none'}
                stroke="#2C5E6E"
                strokeWidth={2.5}
                strokeDasharray="7 5"
              />
              {draftPoints.map((p, idx) => (
                <circle
                  key={idx}
                  cx={p.x}
                  cy={p.y}
                  r={idx === 0 && activeTool === 'region' ? 7 : 5}
                  fill={idx === 0 ? '#2C5E6E' : '#F8F7F4'}
                  stroke="#2C5E6E"
                  strokeWidth={2}
                />
              ))}
            </g>
          )}

          {/* Scale Calibration 2-point preview */}
          {activeTool === 'calibrate-scale' && calibrationPts.length > 0 && (
            <g pointerEvents="none">
              {calibrationPts.length === 2 && (
                <line
                  x1={calibrationPts[0]!.x}
                  y1={calibrationPts[0]!.y}
                  x2={calibrationPts[1]!.x}
                  y2={calibrationPts[1]!.y}
                  stroke="#2C5E6E"
                  strokeWidth={3}
                />
              )}
              {calibrationPts.map((p, idx) => (
                <circle
                  key={idx}
                  cx={p.x}
                  cy={p.y}
                  r={7}
                  fill="#2C5E6E"
                  stroke="#F8F7F4"
                  strokeWidth={2.5}
                />
              ))}
            </g>
          )}
        </g>
      </svg>

      {/* Sleek Floating Tool Pill */}
      <div className="floating-tool-dock">
        <div className="floating-tool-pill" role="toolbar" aria-label="Map tools">
          {FLOATING_TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                className="tool-pill-btn"
                title={`${tool.label} (${tool.shortcut})`}
                aria-pressed={effectiveTool === tool.id}
                onClick={() => setActiveTool(tool.id)}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{tool.label}</span>
              </button>
            );
          })}
        </div>

        {/* Compact contextual sub-bars ONLY when actively placing or drawing */}
        {activeTool === 'icon' && (() => {
          const customAssets = Object.values(project.assets).filter(
            (a) => a.kind === 'custom-icon',
          );
          const customSelected = toolDefaults.iconKey.startsWith('asset:')
            ? project.assets[toolDefaults.iconKey.slice('asset:'.length)]
            : undefined;
          const builtInDef = resolveBuiltInIcon(toolDefaults.iconKey);
          const ActiveSymbolIcon = builtInDef.component;

          return (
            <>
              <div className="floating-subbar">
                <button
                  type="button"
                  className="btn btn-ghost btn-compact"
                  aria-expanded={toolPaletteOpen}
                  onClick={() => setToolPaletteOpen((o) => !o)}
                >
                  {customSelected ? (
                    <img
                      src={customSelected.dataUrl}
                      alt=""
                      style={{ width: 16, height: 16, objectFit: 'contain' }}
                    />
                  ) : (
                    <ActiveSymbolIcon size={16} />
                  )}
                  <span>{customSelected?.name ?? builtInDef.label}</span>
                  <ChevronDown size={14} />
                </button>
                <span style={{ color: 'var(--ink-secondary)' }}>Click map to place</span>
              </div>

              {toolPaletteOpen && (
                <SymbolPalettePopover
                  title="Choose Placement Symbol"
                  selectedKey={toolDefaults.iconKey}
                  customAssets={customAssets}
                  onSelect={(key) => {
                    updateToolDefaults({ iconKey: key });
                    setToolPaletteOpen(false);
                  }}
                  onUploadCustom={async (file) => {
                    const dataUrl = await new Promise<string>((resolve, reject) => {
                      const reader = new FileReader();
                      reader.onload = () => resolve(String(reader.result));
                      reader.onerror = () => reject(new Error('Failed to read icon file'));
                      reader.readAsDataURL(file);
                    });
                    const assetId = createId();
                    addCustomIconAsset({
                      id: assetId,
                      kind: 'custom-icon',
                      name: file.name.replace(/\.[^.]+$/, ''),
                      mimeType: file.type || 'image/png',
                      dataUrl,
                      width: 64,
                      height: 64,
                    });
                    updateToolDefaults({ iconKey: `asset:${assetId}` });
                    setToolPaletteOpen(false);
                  }}
                  onClose={() => setToolPaletteOpen(false)}
                />
              )}
            </>
          );
        })()}

        {activeTool === 'straight-line' && (
          <div className="floating-subbar">
            <select
              aria-label="Default line style"
              className="select"
              style={{ width: 'auto', minHeight: '32px' }}
              value={toolDefaults.lineStyle}
              onChange={(e) =>
                updateToolDefaults({
                  lineStyle: e.target.value as StraightLineFeature['lineStyle'],
                })
              }
            >
              <option value="solid">Solid</option>
              <option value="dashed">Dashed</option>
              <option value="dotted">Dotted</option>
              <option value="double">Double</option>
              <option value="glow">Glow</option>
            </select>
            <span style={{ color: 'var(--ink-secondary)' }}>
              {draftLineNodes.length >= 2
                ? 'Enter to finish or click start to close'
                : 'Click icons or canvas (Shift = 15°)'}
            </span>
            {draftLineNodes.length >= 2 && (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-compact"
                  onClick={() => finishDraftLine(false)}
                >
                  Finish
                </button>
                {draftLineNodes.length >= 3 && (
                  <button
                    type="button"
                    className="btn btn-compact"
                    onClick={() => finishDraftLine(true)}
                  >
                    Close Loop
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {(activeTool === 'region' || activeTool === 'path') && (
          <div className="floating-subbar">
            <span style={{ color: 'var(--ink-secondary)' }}>
              {activeTool === 'region'
                ? 'Click vertices; click start or press Enter to close'
                : 'Click points; double-click or press Enter to finish'}
            </span>
            {((activeTool === 'region' && draftPoints.length >= 3) ||
              (activeTool === 'path' && draftPoints.length >= 2)) && (
              <button
                type="button"
                className="btn btn-primary btn-compact"
                onClick={finishDraftRegionOrPath}
              >
                Finish
              </button>
            )}
          </div>
        )}

        {activeTool === 'calibrate-scale' && (
          <div className="floating-subbar">
            {calibrationPts.length < 2 ? (
              <span>
                Click <strong>{calibrationPts.length === 0 ? 'Point A' : 'Point B'}</strong>{' '}
                across a known distance
              </span>
            ) : (
              <>
                <label htmlFor="cal-dist" className="field-label">
                  Distance:
                </label>
                <input
                  id="cal-dist"
                  type="number"
                  min={1}
                  className="input"
                  style={{ width: '90px', minHeight: '32px' }}
                  value={calibrationDist}
                  onChange={(e) => setCalibrationDist(e.target.value)}
                />
                <select
                  aria-label="Distance unit"
                  className="select"
                  style={{ width: '72px', minHeight: '32px' }}
                  value={calibrationUnit}
                  onChange={(e) => setCalibrationUnit(e.target.value as 'mi' | 'km')}
                >
                  <option value="mi">mi</option>
                  <option value="km">km</option>
                </select>
                <button
                  type="button"
                  className="btn btn-primary btn-compact"
                  onClick={applyScaleCalibration}
                >
                  Apply
                </button>
              </>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-compact"
              onClick={() => setActiveTool('select')}
            >
              Cancel
            </button>
          </div>
        )}

        {(ghostEra ||
          activeLayerLocked ||
          (!activeLayerId &&
            ['icon', 'straight-line', 'region', 'path', 'label'].includes(activeTool))) && (
          <div className="floating-subbar" style={{ fontSize: '0.875rem' }}>
            {ghostEra && (
              <span>
                Ghost: <strong>{ghostEra.name}</strong> ({Math.round(ghostOpacity * 100)}%)
              </span>
            )}
            {activeLayerLocked && (
              <span style={{ color: 'var(--danger)' }}>Active layer is locked</span>
            )}
            {!activeLayerId &&
              ['icon', 'straight-line', 'region', 'path', 'label'].includes(activeTool) && (
                <span style={{ color: 'var(--danger)' }}>
                  No layers yet — create a layer first
                </span>
              )}
          </div>
        )}
      </div>

      {/* Bottom Zoom Controls & Calibrated Scale Bar */}
      <div className="canvas-hud-bottom">
        <div className="zoom-pill">
          <button
            type="button"
            className="btn btn-ghost btn-compact"
            aria-label="Zoom out"
            onClick={() => {
              const el = stageRef.current;
              if (el) zoomAtPoint(0.82, el.clientWidth / 2, el.clientHeight / 2);
            }}
          >
            <Minus size={16} />
          </button>
          <span style={{ padding: '0 0.35rem', fontSize: '0.875rem', fontWeight: 600 }}>
            {Math.round(viewport.zoom * 100)}%
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-compact"
            aria-label="Zoom in"
            onClick={() => {
              const el = stageRef.current;
              if (el) zoomAtPoint(1.22, el.clientWidth / 2, el.clientHeight / 2);
            }}
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-compact"
            onClick={() => {
              const el = stageRef.current;
              if (el) fitToContainer(el.clientWidth, el.clientHeight);
            }}
          >
            <Maximize2 size={15} />
            Fit
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-compact"
            onClick={() => {
              const el = stageRef.current;
              if (el) resetTo100(el.clientWidth, el.clientHeight);
            }}
          >
            100%
          </button>
        </div>

        {project.scale.showScaleBar && (
          <div className="canvas-hud-bottom-right">
            <ScaleBarHud
              pixelsPerUnit={project.scale.pixelsPerUnit}
              unit={project.scale.unit}
              zoom={viewport.zoom}
            />
          </div>
        )}
      </div>
    </div>
  );
}
