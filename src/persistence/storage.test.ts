import { describe, expect, it } from 'vitest';
import { createDemoProject } from '../model/demoProject';
import { parseProjectFromJson, sanitizeFileName, serializeProjectToJson } from './storage';

describe('storage serialization', () => {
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
