import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Maximize2, Minus, Plus } from 'lucide-react';
import { getSortedEras } from '../../model/chronology';
import { useMapStore } from '../../store/useMapStore';
import { ScaleBarHud } from '../canvas/ScaleBarHud';
import { SvgMapContent } from '../canvas/SvgMapContent';
import { useViewport } from '../canvas/useViewport';

export function PlayerPresentationView() {
  const project = useMapStore((s) => s.project);
  const activeEraId = useMapStore((s) => s.activeEraId);
  const setActiveEra = useMapStore((s) => s.setActiveEra);
  const setMode = useMapStore((s) => s.setMode);

  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const { viewport, fitToContainer, zoomAtPoint, panBy } = useViewport(
    project.canvas.width,
    project.canvas.height,
  );

  const [panning, setPanning] = useState<{ x: number; y: number } | null>(null);
  const sortedEras = getSortedEras(project.eras);

  useEffect(() => {
    const el = stageRef.current;
    if (el) fitToContainer(el.clientWidth, el.clientHeight);
  }, [fitToContainer, project.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMode('edit');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setMode]);

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    zoomAtPoint(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - rect.left, e.clientY - rect.top);
  };

  return (
    <div className="fullscreen-mode" ref={stageRef}>
      <div
        style={{
          position: 'absolute',
          top: '0.75rem',
          left: '0.75rem',
          right: '0.75rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pointerEvents: 'none',
          zIndex: 25,
        }}
      >
        <div className="floating-subbar">
          <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
            Player View — DM Secrets Hidden
          </span>
        </div>

        <button
          type="button"
          className="btn"
          style={{ pointerEvents: 'auto' }}
          onClick={() => setMode('edit')}
        >
          <ArrowLeft size={16} />
          Exit (Esc)
        </button>
      </div>

      <svg
        ref={svgRef}
        className="map-svg-viewport"
        style={{ cursor: panning ? 'grabbing' : 'grab', flex: 1 }}
        onWheel={handleWheel}
        onPointerDown={(e) => {
          setPanning({ x: e.clientX, y: e.clientY });
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!panning) return;
          panBy(e.clientX - panning.x, e.clientY - panning.y);
          setPanning({ x: e.clientX, y: e.clientY });
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
          setPanning(null);
        }}
      >
        <g transform={`translate(${viewport.tx}, ${viewport.ty}) scale(${viewport.zoom})`}>
          <SvgMapContent
            project={project}
            eraId={activeEraId}
            includeDmOnly={false}
            svgIdPrefix="present"
            includeGrid={true}
            interactive={false}
          />
        </g>
      </svg>

      {project.scale.showScaleBar && (
        <div className="canvas-hud-bottom">
          <div className="canvas-hud-bottom-right">
            <ScaleBarHud
              pixelsPerUnit={project.scale.pixelsPerUnit}
              unit={project.scale.unit}
              zoom={viewport.zoom}
            />
          </div>
        </div>
      )}

      <div className="present-dock" role="region" aria-label="Presentation Era Switcher">
        {sortedEras.map((era, idx) => (
          <button
            key={era.id}
            type="button"
            className={`btn ${era.id === activeEraId ? 'btn-primary' : ''}`}
            onClick={() => setActiveEra(era.id)}
          >
            {idx + 1}. {era.name}
          </button>
        ))}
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
      </div>
    </div>
  );
}
