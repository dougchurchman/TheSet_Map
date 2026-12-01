import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Columns2, Maximize2, MoveHorizontal } from 'lucide-react';
import { getSortedEras } from '../../model/chronology';
import { useMapStore } from '../../store/useMapStore';
import { SvgMapContent } from '../canvas/SvgMapContent';
import { useViewport } from '../canvas/useViewport';

export function EraCompareView() {
  const project = useMapStore((s) => s.project);
  const compareEraAId = useMapStore((s) => s.compareEraAId);
  const compareEraBId = useMapStore((s) => s.compareEraBId);
  const compareLayout = useMapStore((s) => s.compareLayout);
  const compareIncludeDmOnly = useMapStore((s) => s.compareIncludeDmOnly);

  const setCompareConfig = useMapStore((s) => s.setCompareConfig);
  const setMode = useMapStore((s) => s.setMode);

  const stageRef = useRef<HTMLDivElement>(null);
  const { viewport, fitToContainer, zoomAtPoint, panBy } = useViewport(
    project.canvas.width,
    project.canvas.height,
  );

  const [splitPct, setSplitPct] = useState(50);
  const [draggingDivider, setDraggingDivider] = useState(false);
  const [panning, setPanning] = useState<{ x: number; y: number } | null>(null);

  const sortedEras = getSortedEras(project.eras);
  const eraA = sortedEras.find((e) => e.id === compareEraAId) ?? sortedEras[0]!;
  const eraB =
    sortedEras.find((e) => e.id === compareEraBId) ??
    sortedEras[sortedEras.length - 1] ??
    eraA;

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const width =
      compareLayout === 'side-by-side' ? el.clientWidth / 2 : el.clientWidth;
    fitToContainer(width, el.clientHeight);
  }, [compareLayout, fitToContainer, project.id]);

  const handlePanPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    setPanning({ x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePanPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!panning) return;
    panBy(e.clientX - panning.x, e.clientY - panning.y);
    setPanning({ x: e.clientX, y: e.clientY });
  };

  const handlePanPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setPanning(null);
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    zoomAtPoint(
      e.deltaY < 0 ? 1.12 : 1 / 1.12,
      e.clientX - rect.left,
      e.clientY - rect.top,
    );
  };

  return (
    <div className="fullscreen-mode">
      <header className="topbar">
        <div className="topbar-left" style={{ gap: '0.6rem' }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setMode('edit')}
          >
            <ArrowLeft size={16} />
            Back
          </button>

          <label className="field-label" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span>Era A (Left):</span>
            <select
              className="select"
              style={{ width: 'auto' }}
              value={eraA.id}
              onChange={(e) => setCompareConfig({ compareEraAId: e.target.value })}
            >
              {sortedEras.map((era) => (
                <option key={era.id} value={era.id}>
                  {era.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field-label" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span>Era B (Right):</span>
            <select
              className="select"
              style={{ width: 'auto' }}
              value={eraB.id}
              onChange={(e) => setCompareConfig({ compareEraBId: e.target.value })}
            >
              {sortedEras.map((era) => (
                <option key={era.id} value={era.id}>
                  {era.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="topbar-right" style={{ gap: '0.6rem' }}>
          <div className="mode-tabs" role="group" aria-label="Comparison layout">
            <button
              type="button"
              aria-pressed={compareLayout === 'swipe'}
              onClick={() => setCompareConfig({ compareLayout: 'swipe' })}
            >
              <MoveHorizontal size={15} />
              Swipe
            </button>
            <button
              type="button"
              aria-pressed={compareLayout === 'side-by-side'}
              onClick={() => setCompareConfig({ compareLayout: 'side-by-side' })}
            >
              <Columns2 size={15} />
              Side-by-Side
            </button>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={compareIncludeDmOnly}
              onChange={(e) =>
                setCompareConfig({ compareIncludeDmOnly: e.target.checked })
              }
            />
            <span>Show DM Secrets</span>
          </label>

          <button
            type="button"
            className="btn"
            onClick={() => {
              const el = stageRef.current;
              if (!el) return;
              const width =
                compareLayout === 'side-by-side'
                  ? el.clientWidth / 2
                  : el.clientWidth;
              fitToContainer(width, el.clientHeight);
            }}
          >
            <Maximize2 size={17} />
            Fit View
          </button>
        </div>
      </header>

      {compareLayout === 'swipe' ? (
        <div
          ref={stageRef}
          className="compare-swipe-stage"
          onPointerMove={(e) => {
            if (!draggingDivider) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const pct = ((e.clientX - rect.left) / rect.width) * 100;
            setSplitPct(Math.min(95, Math.max(5, pct)));
          }}
          onPointerUp={() => setDraggingDivider(false)}
        >
          <div className="compare-pane-badge">{eraA.name}</div>
          <div
            className="compare-pane-badge"
            style={{ left: 'auto', right: '0.8rem' }}
          >
            {eraB.name}
          </div>

          {/* Right Era (Full Base Layer) */}
          <svg
            className="map-svg-viewport"
            style={{
              position: 'absolute',
              inset: 0,
              cursor: panning ? 'grabbing' : 'grab',
            }}
            onWheel={handleWheel}
            onPointerDown={handlePanPointerDown}
            onPointerMove={handlePanPointerMove}
            onPointerUp={handlePanPointerUp}
          >
            <g transform={`translate(${viewport.tx}, ${viewport.ty}) scale(${viewport.zoom})`}>
              <SvgMapContent
                project={project}
                eraId={eraB.id}
                includeDmOnly={compareIncludeDmOnly}
                svgIdPrefix="compare-b"
                includeGrid={true}
                interactive={false}
              />
            </g>
          </svg>

          {/* Left Era (Clipped by Swipe Curtain) */}
          <svg
            className="map-svg-viewport"
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
              pointerEvents: 'none',
            }}
          >
            <g transform={`translate(${viewport.tx}, ${viewport.ty}) scale(${viewport.zoom})`}>
              <SvgMapContent
                project={project}
                eraId={eraA.id}
                includeDmOnly={compareIncludeDmOnly}
                svgIdPrefix="compare-a"
                includeGrid={true}
                interactive={false}
              />
            </g>
          </svg>

          {/* Draggable Brass/Wax Divider */}
          <div
            className="swipe-divider"
            style={{ left: `${splitPct}%` }}
            onPointerDown={(e) => {
              e.stopPropagation();
              setDraggingDivider(true);
            }}
          >
            <div className="swipe-handle" title="Drag left or right to compare Eras">
              <MoveHorizontal size={20} />
            </div>
          </div>
        </div>
      ) : (
        <div ref={stageRef} className="compare-split-stage">
          <div className="compare-pane">
            <div className="compare-pane-badge">{eraA.name}</div>
            <svg
              className="map-svg-viewport"
              style={{ cursor: panning ? 'grabbing' : 'grab' }}
              onWheel={handleWheel}
              onPointerDown={handlePanPointerDown}
              onPointerMove={handlePanPointerMove}
              onPointerUp={handlePanPointerUp}
            >
              <g transform={`translate(${viewport.tx}, ${viewport.ty}) scale(${viewport.zoom})`}>
                <SvgMapContent
                  project={project}
                  eraId={eraA.id}
                  includeDmOnly={compareIncludeDmOnly}
                  svgIdPrefix="split-a"
                  includeGrid={true}
                  interactive={false}
                />
              </g>
            </svg>
          </div>

          <div className="compare-pane">
            <div className="compare-pane-badge">{eraB.name}</div>
            <svg
              className="map-svg-viewport"
              style={{ cursor: panning ? 'grabbing' : 'grab' }}
              onWheel={handleWheel}
              onPointerDown={handlePanPointerDown}
              onPointerMove={handlePanPointerMove}
              onPointerUp={handlePanPointerUp}
            >
              <g transform={`translate(${viewport.tx}, ${viewport.ty}) scale(${viewport.zoom})`}>
                <SvgMapContent
                  project={project}
                  eraId={eraB.id}
                  includeDmOnly={compareIncludeDmOnly}
                  svgIdPrefix="split-b"
                  includeGrid={true}
                  interactive={false}
                />
              </g>
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
