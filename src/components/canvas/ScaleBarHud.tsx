interface ScaleBarHudProps {
  pixelsPerUnit: number;
  unit: 'mi' | 'km';
  zoom: number;
}

const NICE_STEPS = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];

export function computeScaleBarSpec(
  pixelsPerUnit: number,
  zoom: number,
  targetWidthPx = 150,
): { units: number; widthPx: number } {
  const safePpu = pixelsPerUnit > 0 ? pixelsPerUnit : 1;
  const safeZoom = zoom > 0 ? zoom : 1;
  const rawUnits = targetWidthPx / (safePpu * safeZoom);

  let chosen = NICE_STEPS[0]!;
  for (const step of NICE_STEPS) {
    if (step <= rawUnits * 1.25) {
      chosen = step;
    }
  }
  return {
    units: chosen,
    widthPx: Math.max(48, chosen * safePpu * safeZoom),
  };
}

export function ScaleBarHud({ pixelsPerUnit, unit, zoom }: ScaleBarHudProps) {
  const { units, widthPx } = computeScaleBarSpec(pixelsPerUnit, zoom);
  const halfUnits = units >= 10 ? Math.round(units / 2) : units / 2;

  return (
    <div className="scale-bar-card" aria-label={`Map scale ${units} ${unit}`}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.875rem',
          fontWeight: 600,
          color: 'var(--ink-primary)',
          marginBottom: '3px',
          width: `${widthPx}px`,
        }}
      >
        <span>0</span>
        <span>{halfUnits}</span>
        <span>
          {units} {unit}
        </span>
      </div>
      <div
        style={{
          width: `${widthPx}px`,
          height: '8px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          border: '1.5px solid var(--ink-primary)',
          borderRadius: '2px',
          overflow: 'hidden',
        }}
      >
        <div style={{ background: 'var(--ink-primary)' }} />
        <div style={{ background: 'var(--bg-card)' }} />
      </div>
    </div>
  );
}
