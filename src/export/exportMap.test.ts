import { describe, expect, it } from 'vitest';
import { createDemoProject } from '../model/demoProject';
import { buildStandaloneSvgString } from './exportMap';

describe('exportMap', () => {
  it('renders a standalone SVG and omits DM-only secrets when includeDmOnly is false', () => {
    const demo = createDemoProject();
    const era1Id = demo.eras[0]!.id;

    const dmSvg = buildStandaloneSvgString(demo, era1Id, {
      includeDmOnly: true,
      includeGrid: false,
      includeScaleBar: true,
    });
    expect(dmSvg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(dmSvg).toContain('Sunken Rift Gate');
    expect(dmSvg).toContain('mi</text>');

    const playerSvg = buildStandaloneSvgString(demo, era1Id, {
      includeDmOnly: false,
      includeGrid: false,
      includeScaleBar: true,
    });
    expect(playerSvg).not.toContain('Sunken Rift Gate');
    expect(playerSvg).not.toContain('Under-Caldera Sanctum');
    expect(playerSvg).toContain('North Crown Spire');
  });
});
