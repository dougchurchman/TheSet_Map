import { describe, expect, it } from 'vitest';
import {
  createCleanStarterProject,
  createDemoProject,
  createTheSetTerrainProject,
} from '../model/demoProject';
import { parseProjectFromJson, sanitizeFileName, serializeProjectToJson } from './storage';

describe('storage serialization', () => {
  it('creates TheSet_Full terrain project with zero layers, Pre-History era, and Azgaar terrain base map', () => {
    const terrain = createTheSetTerrainProject();
    expect(terrain.name).toBe('TheSet_Full');
    expect(terrain.layers).toHaveLength(0);
    expect(terrain.features).toHaveLength(0);
    expect(terrain.eras).toHaveLength(1);
    expect(terrain.eras[0]?.name).toBe('Pre-History');
    expect(terrain.canvas.width).toBe(3600);
    expect(terrain.canvas.height).toBe(3600);
    expect(Object.keys(terrain.assets)).toHaveLength(1);
  });

  it('creates a clean starter project with zero pre-placed features and one clean base map', () => {
    const starter = createCleanStarterProject();
    expect(starter.features).toHaveLength(0);
    expect(starter.eras).toHaveLength(3);
    expect(starter.layers).toHaveLength(5);
    expect(Object.keys(starter.assets)).toHaveLength(1);
    expect(starter.canvas.width).toBe(1800);
    expect(starter.canvas.height).toBe(1800);
  });

  it('round-trips a full project including assets, eras, layers, and bound features', () => {
    const demo = createDemoProject();
    const json = serializeProjectToJson(demo);
    const parsed = parseProjectFromJson(json);

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.project.id).toBe(demo.id);
      expect(parsed.project.eras).toHaveLength(3);
      expect(parsed.project.layers).toHaveLength(5);
      expect(parsed.project.features.length).toBe(demo.features.length);
      expect(Object.keys(parsed.project.assets)).toHaveLength(1);
    }
  });

  it('rejects malformed or wrong-version JSON safely', () => {
    expect(parseProjectFromJson('{bad').ok).toBe(false);
    const wrongVer = parseProjectFromJson(JSON.stringify({ schemaVersion: 99 }));
    expect(wrongVer.ok).toBe(false);
  });

  it('sanitizes filenames cleanly', () => {
    expect(sanitizeFileName('Age of Myth: Vol 1!')).toBe('Age_of_Myth_Vol_1');
    expect(sanitizeFileName('   ')).toBe('theset_map');
  });
});
