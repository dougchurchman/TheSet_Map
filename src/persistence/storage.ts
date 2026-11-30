import { openDB, type DBSchema } from 'idb';
import { validateProjectJson, type ID, type MapProject } from '../model/schema';

interface TheSetMapDb extends DBSchema {
  projects: {
    key: ID;
    value: MapProject;
  };
  meta: {
    key: string;
    value: string;
  };
}

export interface ProjectSummary {
  id: ID;
  name: string;
  updatedAt: string;
  eraCount: number;
  featureCount: number;
}

const DB_NAME = 'theset-map-db';
const DB_VERSION = 1;

async function getDb() {
  return openDB<TheSetMapDb>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('projects')) {
        db.createObjectStore('projects', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta');
      }
    },
  });
}

export async function saveProjectToDb(project: MapProject): Promise<void> {
  const db = await getDb();
  await db.put('projects', project);
  await db.put('meta', project.id, 'lastProjectId');
}

export async function loadProjectFromDb(id: ID): Promise<MapProject | null> {
  const db = await getDb();
  const project = await db.get('projects', id);
  return project ?? null;
}

export async function loadLastProjectFromDb(): Promise<MapProject | null> {
  const db = await getDb();
  const lastId = await db.get('meta', 'lastProjectId');
  if (!lastId) return null;
  const project = await db.get('projects', lastId);
  return project ?? null;
}

export async function listSavedProjects(): Promise<ProjectSummary[]> {
  const db = await getDb();
  const all = await db.getAll('projects');
  return all
    .map((p) => ({
      id: p.id,
      name: p.name,
      updatedAt: p.updatedAt,
      eraCount: p.eras.length,
      featureCount: p.features.length,
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function deleteSavedProject(id: ID): Promise<void> {
  const db = await getDb();
  await db.delete('projects', id);
}

export function serializeProjectToJson(project: MapProject): string {
  return JSON.stringify(project, null, 2);
}

export function parseProjectFromJson(
  rawText: string,
): { ok: true; project: MapProject } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }
  return validateProjectJson(parsed);
}

export function sanitizeFileName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'theset_map';
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
