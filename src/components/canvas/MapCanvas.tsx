import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';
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
} from '../../model/schema';
import { useMapStore } from '../../store/useMapStore';
import { ScaleBarHud } from './ScaleBarHud';
import { SvgMapContent, type SvgMapHandlers } from './SvgMapContent';
import { useViewport } from './useViewport';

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
  const [dragOp, setDragOp] = useState<DragOperation | null>(null);
  const [cursorMapPt, setCursorMapPt] = useState<Point | null>(null);

  // Drafting states for multi-point tools
  const [draftLineNodes, setDraftLineNodes] = useState<LineEndpoint[]>([]);
  const [draftPoints, setDraftPoints] = useState<Point[]>([]);
  const [calibrationPts, setCalibrationPts] = useState<Point[]>([]);
  const [calibrationDist, setCalibrationDist] = useState('500');
  const [calibrationUnit, setCalibrationUnit] = useState<'mi' | 'km'>(project.scale.unit);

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

  // Clear drafts if tool changes
  useEffect(() => {
    setDraftLineNodes([]);
    setDraftPoints([]);
    setCalibrationPts([]);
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
        if (activeTool === 'calibrate-scale') {
          setActiveTool('select');
        }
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
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
      if (e.key === 'Shift') setShiftPressed(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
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

  const handleStagePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button === 1 || spacePressed || activeTool === 'pan') {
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
    spacePressed || activeTool === 'pan' || dragOp?.kind === 'pan'
      ? dragOp?.kind === 'pan'
        ? 'grabbing'
        : 'grab'
      : activeTool === 'select'
        ? 'default'
        : 'crosshair';

  const activeEra = project.eras.find((e) => e.id === activeEraId);
  const ghostEra = ghostEraId ? project.eras.find((e) => e.id === ghostEraId) : null;

  return (
    <div className="map-stage" ref={stageRef}>
      <svg
        ref={svgRef}
        className="map-svg-viewport"
        style={{ cursor: cursorCss }}
        onWheel={handleWheel}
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
                stroke="#8E3728"
                strokeWidth={3}
                strokeDasharray="10 6"
              />
              {draftLineResolvedPoints.map((p, idx) => (
                <circle
                  key={idx}
                  cx={p.x}
                  cy={p.y}
                  r={idx === 0 ? 9 : 6}
                  fill={idx === 0 ? '#8E3728' : '#FCF9F2'}
                  stroke="#8E3728"
                  strokeWidth={2.5}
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
                    14
                  }
                  textAnchor="middle"
                  fontFamily="'Source Sans 3', sans-serif"
                  fontSize={16}
                  fontWeight={700}
                  fill="#8E3728"
                  stroke="#F6F0E2"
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
                fill={activeTool === 'region' ? 'rgba(212, 132, 106, 0.25)' : 'none'}
                stroke="#2A5B4E"
                strokeWidth={3}
                strokeDasharray="8 5"
              />
              {draftPoints.map((p, idx) => (
                <circle
                  key={idx}
                  cx={p.x}
                  cy={p.y}
                  r={idx === 0 && activeTool === 'region' ? 9 : 6}
                  fill={idx === 0 ? '#2A5B4E' : '#FCF9F2'}
                  stroke="#2A5B4E"
                  strokeWidth={2.5}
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
                  stroke="#8E3728"
                  strokeWidth={4}
                />
              )}
              {calibrationPts.map((p, idx) => (
                <circle
                  key={idx}
                  cx={p.x}
                  cy={p.y}
                  r={9}
                  fill="#8E3728"
                  stroke="#FCF9F2"
                  strokeWidth={3}
                />
              ))}
            </g>
          )}
        </g>
      </svg>

      {/* Top Floating HUD */}
      <div className="canvas-hud-top">
        <div className="hud-pill">
          <span>Era:</span>
          <strong style={{ fontFamily: 'var(--font-display)' }}>
            {activeEra?.name}
          </strong>
          {ghostEra && (
            <span className="badge-era">
              Ghost: {ghostEra.name} ({Math.round(ghostOpacity * 100)}%)
            </span>
          )}
          {activeLayerLocked && (
            <span className="badge-dm">Active Layer Locked</span>
          )}
        </div>

        {/* Interactive prompts for drafting or scale calibration */}
        {activeTool === 'straight-line' && (
          <div className="hud-pill">
            <span>
              Click icons to bind or click canvas.{' '}
              {draftLineNodes.length >= 2
                ? 'Double-click / Enter to finish, or click start node to close loop.'
                : 'Hold Shift for 15° snap.'}
            </span>
            {draftLineNodes.length >= 2 && (
              <>
                <button
                  type="button"
                  className="btn btn-compact btn-primary"
                  onClick={() => finishDraftLine(false)}
                >
                  Finish Line
                </button>
                {draftLineNodes.length >= 3 && (
                  <button
                    type="button"
                    className="btn btn-compact btn-atlas"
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
          <div className="hud-pill">
            <span>
              {activeTool === 'region'
                ? 'Click vertices; click first point or press Enter to close region.'
                : 'Click waypoints; double-click or press Enter to finish route.'}
            </span>
            {((activeTool === 'region' && draftPoints.length >= 3) ||
              (activeTool === 'path' && draftPoints.length >= 2)) && (
              <button
                type="button"
                className="btn btn-compact btn-atlas"
                onClick={finishDraftRegionOrPath}
              >
                Finish
              </button>
            )}
          </div>
        )}

        {activeTool === 'calibrate-scale' && (
          <div className="hud-pill">
            {calibrationPts.length < 2 ? (
              <span>
                Click <strong>{calibrationPts.length === 0 ? 'Point A' : 'Point B'}</strong>{' '}
                across a known distance (e.g. your Azgaar scale bar).
              </span>
            ) : (
              <>
                <label htmlFor="cal-dist" style={{ fontWeight: 700 }}>
                  Distance:
                </label>
                <input
                  id="cal-dist"
                  type="number"
                  min={1}
                  className="input"
                  style={{ width: '96px', minHeight: '36px' }}
                  value={calibrationDist}
                  onChange={(e) => setCalibrationDist(e.target.value)}
                />
                <select
                  aria-label="Distance unit"
                  className="select"
                  style={{ width: '78px', minHeight: '36px' }}
                  value={calibrationUnit}
                  onChange={(e) => setCalibrationUnit(e.target.value as 'mi' | 'km')}
                >
                  <option value="mi">mi</option>
                  <option value="km">km</option>
                </select>
                <button
                  type="button"
                  className="btn btn-compact btn-primary"
                  onClick={applyScaleCalibration}
                >
                  Apply Scale
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Bottom Zoom Controls & Calibrated Scale Bar (non-overlapping flex row) */}
      <div className="canvas-hud-bottom">
        <div className="canvas-hud-bottom-left">
          <button
            type="button"
            className="btn btn-compact"
            aria-label="Zoom out"
            onClick={() => {
              const el = stageRef.current;
              if (el) zoomAtPoint(0.82, el.clientWidth / 2, el.clientHeight / 2);
            }}
          >
            <Minus size={18} />
          </button>
          <span className="hud-pill" style={{ minHeight: '38px' }}>
            {Math.round(viewport.zoom * 100)}%
          </span>
          <button
            type="button"
            className="btn btn-compact"
            aria-label="Zoom in"
            onClick={() => {
              const el = stageRef.current;
              if (el) zoomAtPoint(1.22, el.clientWidth / 2, el.clientHeight / 2);
            }}
          >
            <Plus size={18} />
          </button>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => {
              const el = stageRef.current;
              if (el) fitToContainer(el.clientWidth, el.clientHeight);
            }}
          >
            <Maximize2 size={16} />
            Fit
          </button>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => {
              const el = stageRef.current;
              if (el) resetTo100(el.clientWidth, el.clientHeight);
            }}
          >
            <RotateCcw size={16} />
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
