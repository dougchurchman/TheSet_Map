import JSZip from 'jszip';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { computeScaleBarSpec } from '../components/canvas/ScaleBarHud';
import { SvgMapContent } from '../components/canvas/SvgMapContent';
import { getSortedEras } from '../model/chronology';
import type { ID, MapProject } from '../model/schema';
import { sanitizeFileName, triggerBlobDownload } from '../persistence/storage';

export interface ExportOptions {
  includeDmOnly: boolean;
  includeGrid: boolean;
  includeScaleBar: boolean;
}

export function buildStandaloneSvgString(
  project: MapProject,
  eraId: ID,
  options: ExportOptions,
): string {
  const era = project.eras.find((e) => e.id === eraId);
  const { width, height } = project.canvas;

  let scaleBarNode: ReturnType<typeof createElement> | null = null;
  if (options.includeScaleBar && project.scale.showScaleBar) {
    const spec = computeScaleBarSpec(project.scale.pixelsPerUnit, 1, 220);
    const halfUnits = spec.units >= 10 ? Math.round(spec.units / 2) : spec.units / 2;
    const boxW = spec.widthPx + 28;
    const boxX = width - boxW - 28;
    const boxY = height - 74;
    scaleBarNode = createElement(
      'g',
      { transform: `translate(${boxX}, ${boxY})` },
      createElement('rect', {
        x: 0,
        y: 0,
        width: boxW,
        height: 48,
        rx: 6,
        fill: '#FCF9F2',
        fillOpacity: 0.92,
        stroke: '#7B6543',
        strokeWidth: 2,
      }),
      createElement(
        'text',
        {
          x: 14,
          y: 18,
          fontFamily: "'Source Sans 3', sans-serif",
          fontSize: 14,
          fontWeight: 700,
          fill: '#231A11',
        },
        '0',
      ),
      createElement(
        'text',
        {
          x: 14 + spec.widthPx / 2,
          y: 18,
          textAnchor: 'middle',
          fontFamily: "'Source Sans 3', sans-serif",
          fontSize: 14,
          fontWeight: 700,
          fill: '#231A11',
        },
        String(halfUnits),
      ),
      createElement(
        'text',
        {
          x: 14 + spec.widthPx,
          y: 18,
          textAnchor: 'end',
          fontFamily: "'Source Sans 3', sans-serif",
          fontSize: 14,
          fontWeight: 700,
          fill: '#231A11',
        },
        `${spec.units} ${project.scale.unit}`,
      ),
      createElement('rect', {
        x: 14,
        y: 26,
        width: spec.widthPx / 2,
        height: 9,
        fill: '#231A11',
        stroke: '#231A11',
        strokeWidth: 1.5,
      }),
      createElement('rect', {
        x: 14 + spec.widthPx / 2,
        y: 26,
        width: spec.widthPx / 2,
        height: 9,
        fill: '#FCF9F2',
        stroke: '#231A11',
        strokeWidth: 1.5,
      }),
    );
  }

  const svgMarkup = renderToStaticMarkup(
    createElement(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        xmlnsXlink: 'http://www.w3.org/1999/xlink',
        width,
        height,
        viewBox: `0 0 ${width} ${height}`,
      },
      createElement('title', null, `${project.name} — ${era?.name ?? 'Map'}`),
      createElement(SvgMapContent, {
        project,
        eraId,
        includeDmOnly: options.includeDmOnly,
        svgIdPrefix: `export-${eraId.slice(0, 8)}`,
        includeGrid: options.includeGrid,
        interactive: false,
      }),
      scaleBarNode,
    ),
  );

  return `<?xml version="1.0" encoding="UTF-8"?>\n${svgMarkup}`;
}

export async function rasterizeSvgToPngBlob(
  svgString: string,
  width: number,
  height: number,
  scaleMultiplier: 1 | 2 | 3,
): Promise<Blob> {
  const outW = Math.round(width * scaleMultiplier);
  const outH = Math.round(height * scaleMultiplier);

  const svgBlob = new Blob([svgString], {
    type: 'image/svg+xml;charset=utf-8',
  });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to render SVG into PNG image.'));
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context.');
    }
    ctx.drawImage(img, 0, 0, outW, outH);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('PNG encoding failed.'));
        },
        'image/png',
        1,
      );
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function downloadSingleEraSvg(
  project: MapProject,
  eraId: ID,
  options: ExportOptions,
): Promise<void> {
  const era = project.eras.find((e) => e.id === eraId);
  const svg = buildStandaloneSvgString(project, eraId, options);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const filename = `${sanitizeFileName(project.name)}_${sanitizeFileName(era?.name ?? 'era')}.svg`;
  triggerBlobDownload(blob, filename);
}

export async function downloadSingleEraPng(
  project: MapProject,
  eraId: ID,
  scaleMultiplier: 1 | 2 | 3,
  options: ExportOptions,
): Promise<void> {
  const era = project.eras.find((e) => e.id === eraId);
  const svg = buildStandaloneSvgString(project, eraId, options);
  const pngBlob = await rasterizeSvgToPngBlob(
    svg,
    project.canvas.width,
    project.canvas.height,
    scaleMultiplier,
  );
  const filename = `${sanitizeFileName(project.name)}_${sanitizeFileName(era?.name ?? 'era')}_${scaleMultiplier}x.png`;
  triggerBlobDownload(pngBlob, filename);
}

export async function downloadAllErasZip(
  project: MapProject,
  format: 'png' | 'svg',
  scaleMultiplier: 1 | 2 | 3,
  options: ExportOptions,
): Promise<void> {
  const zip = new JSZip();
  const sorted = getSortedEras(project.eras);

  for (let i = 0; i < sorted.length; i += 1) {
    const era = sorted[i]!;
    const prefix = String(i + 1).padStart(2, '0');
    const baseName = `${prefix}_${sanitizeFileName(era.name)}`;
    const svg = buildStandaloneSvgString(project, era.id, options);

    if (format === 'svg') {
      zip.file(`${baseName}.svg`, svg);
    } else {
      const pngBlob = await rasterizeSvgToPngBlob(
        svg,
        project.canvas.width,
        project.canvas.height,
        scaleMultiplier,
      );
      zip.file(`${baseName}.png`, pngBlob);
    }
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(
    zipBlob,
    `${sanitizeFileName(project.name)}_all_eras_${format}.zip`,
  );
}
