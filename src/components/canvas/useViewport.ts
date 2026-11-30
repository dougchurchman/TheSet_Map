import { useCallback, useState } from 'react';

export interface ViewportState {
  tx: number;
  ty: number;
  zoom: number;
}

export function useViewport(canvasWidth: number, canvasHeight: number) {
  const [viewport, setViewport] = useState<ViewportState>({
    tx: 40,
    ty: 30,
    zoom: 0.55,
  });

  const fitToContainer = useCallback(
    (containerWidth: number, containerHeight: number) => {
      if (containerWidth <= 0 || containerHeight <= 0) return;
      const padding = 36;
      const availW = Math.max(100, containerWidth - padding * 2);
      const availH = Math.max(100, containerHeight - padding * 2);
      const zoom = Math.min(availW / canvasWidth, availH / canvasHeight);
      const tx = (containerWidth - canvasWidth * zoom) / 2;
      const ty = (containerHeight - canvasHeight * zoom) / 2;
      setViewport({ tx, ty, zoom });
    },
    [canvasWidth, canvasHeight],
  );

  const zoomAtPoint = useCallback(
    (factor: number, screenX: number, screenY: number) => {
      setViewport((prev) => {
        const nextZoom = Math.min(8, Math.max(0.12, prev.zoom * factor));
        const ratio = nextZoom / prev.zoom;
        return {
          zoom: nextZoom,
          tx: screenX - (screenX - prev.tx) * ratio,
          ty: screenY - (screenY - prev.ty) * ratio,
        };
      });
    },
    [],
  );

  const panBy = useCallback((dx: number, dy: number) => {
    setViewport((prev) => ({
      ...prev,
      tx: prev.tx + dx,
      ty: prev.ty + dy,
    }));
  }, []);

  const resetTo100 = useCallback(
    (containerWidth: number, containerHeight: number) => {
      const tx = (containerWidth - canvasWidth) / 2;
      const ty = (containerHeight - canvasHeight) / 2;
      setViewport({ tx, ty, zoom: 1 });
    },
    [canvasWidth, canvasHeight],
  );

  const screenToMap = useCallback(
    (clientX: number, clientY: number, svgRect: DOMRect) => {
      const sx = clientX - svgRect.left;
      const sy = clientY - svgRect.top;
      return {
        x: (sx - viewport.tx) / viewport.zoom,
        y: (sy - viewport.ty) / viewport.zoom,
      };
    },
    [viewport],
  );

  return {
    viewport,
    setViewport,
    fitToContainer,
    zoomAtPoint,
    panBy,
    resetTo100,
    screenToMap,
  };
}
