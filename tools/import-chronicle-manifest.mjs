#!/usr/bin/env node
/**
 * Imports stelae_64_chronicle_manifest.json into TheSet_Full.setmap.json:
 * - Updates all 7 Eras (Ages 0–6) with canonical Chronicle titles & timeframes
 * - Preserves foundation layers: The Null (Dead-Magic Field), The Course (canonical Citadel names), Rakhati Structure (Reference)
 * - Generates per-Era Stelae State layers (Ages 0–3 populated + Ages 4–6 pending) with state_tag semiotics & full lore notes
 * - Generates per-Era Overlay Trails (Age 1 dry-shelf/Richat circuits, Age 2 overland caravans & Oculus ferry, Age 3 Ironwood rutters & Whispered Set temple circuit)
 * - Preserves dedicated empty Age working layers for manual drawing in Ages 4–6
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const manifestPath = process.argv[2] || path.join(repoRoot, 'projects', 'stelae_64_chronicle_manifest.json');
const projectPath = process.argv[3] || path.join(repoRoot, 'projects', 'TheSet_Full.setmap.json');
const chronicleOutPath = path.join(repoRoot, 'projects', 'TheSet_Full_Chronicle.setmap.json');

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const proj = JSON.parse(fs.readFileSync(projectPath, 'utf8'));

// 1. Sync Eras (Ages 0–6) from manifest
const existingErasByOrder = new Map(proj.eras.map((e) => [e.order, e]));
const syncedEras = manifest.eras.map((me) => {
  const prev = existingErasByOrder.get(me.era_index);
  return {
    id: prev ? prev.id : crypto.randomUUID(),
    name: me.title,
    subtitle: me.timeframe,
    order: me.era_index,
    baseMapAssetId: prev ? prev.baseMapAssetId : null,
  };
});
proj.eras = syncedEras;
const eraByIdx = (idx) => syncedEras.find((e) => e.order === idx);
const era0 = eraByIdx(0);

// 2. Keep core foundation layers (The Null, The Course, Rakhati Structure) & update Citadel names on The Course
const keepNames = new Set([
  'The Null (Dead-Magic Field)',
  'The Course',
  'Rakhati Structure (Reference)',
]);
const keptLayers = proj.layers.filter((l) => keepNames.has(l.name));
const keptLayerIds = new Set(keptLayers.map((l) => l.id));
proj.features = proj.features.filter((f) => keptLayerIds.has(f.layerId));

for (const l of keptLayers) {
  l.eraSpan = { mode: 'from', startEraId: era0.id, endEraId: null };
}

// Update The Course Citadel vertex labels to canonical chronicle names
const courseLayer = keptLayers.find((l) => l.name === 'The Course');
if (courseLayer) {
  const citadelNames = [
    { matchY: 1330, name: 'Rithwic (N)' },
    { matchY: 1657.5, matchX: 2900, name: 'Blue Keep (NE)' },
    { matchY: 2312.5, matchX: 2900, name: 'Mayoi (SE)' },
    { matchY: 2640, name: 'Oculus (S)' },
    { matchY: 2312.5, matchX: 1766, name: 'Rama (SW)' },
    { matchY: 1657.5, matchX: 1766, name: 'Rakhati (NW)' },
  ];
  for (const f of proj.features) {
    if (f.layerId === courseLayer.id && f.type === 'icon') {
      const hit = citadelNames.find(
        (c) => Math.abs(f.y - c.matchY) < 10 && (c.matchX === undefined || Math.abs(f.x - c.matchX) < 10),
      );
      if (hit) f.name = hit.name;
    }
  }
}

proj.layers = [...keptLayers];

// Helper: map manifest state_tag -> clean visual semiotics
function styleForState(stele, state) {
  const tag = state.state_tag;
  const isOculusSpare = stele.category === 'spare_oculus';
  const isRakhatiSpare = stele.category === 'spare_rakhati';

  switch (tag) {
    case 'vertex_citadel':
    case 'vertex_pre_scar':
      return { iconKey: 'ley-hex', pinStyle: 'badge', color: '#1C1B1A', fillColor: '#E6D5A8', size: 24, showLabel: false };
    case 'contested_vertex':
      return { iconKey: 'swords', pinStyle: 'badge', color: '#991B1B', fillColor: '#FDE68A', size: 24, showLabel: false };
    case 'temple_absorbed':
      return { iconKey: 'temple', pinStyle: 'shield', color: '#5B21B6', fillColor: '#EDE9FE', size: 22, showLabel: false };
    case 'active_hub':
      return { iconKey: 'town', pinStyle: 'badge', color: '#0F766E', fillColor: '#CCFBF1', size: 20, showLabel: false };
    case 'waystation_relay':
      return { iconKey: 'waypoint', pinStyle: 'badge', color: '#92400E', fillColor: '#FEF3C7', size: 16, showLabel: false };
    case 'seasonal_sanctuary':
      return { iconKey: 'campfire', pinStyle: 'badge', color: '#3F6212', fillColor: '#ECFCCB', size: 16, showLabel: false };
    case 'dry_coastal_camp':
      return { iconKey: 'camp', pinStyle: 'badge', color: '#115E59', fillColor: '#CCFBF1', size: 16, showLabel: false };
    case 'patch_camp':
    case 'patch_stone':
      return {
        iconKey: 'arcane',
        pinStyle: 'shield',
        color: isOculusSpare ? '#0F766E' : isRakhatiSpare ? '#B45309' : '#334155',
        fillColor: isOculusSpare ? '#CCFBF1' : isRakhatiSpare ? '#FEF3C7' : '#F1F5F9',
        size: 22,
        showLabel: true,
      };
    case 'buried_mound_sanctuary':
      return { iconKey: 'mountain', pinStyle: 'ring', color: '#9A3412', fillColor: '#FFEDD5', size: 18, showLabel: false };
    case 'dead_tell':
      return { iconKey: 'skull', pinStyle: 'badge', color: '#475569', fillColor: '#E2E8F0', size: 17, showLabel: false };
    case 'resettled_tell':
      return { iconKey: 'flag', pinStyle: 'badge', color: '#0E7490', fillColor: '#CFFAFE', size: 18, showLabel: false };
    case 'iconoclast_cairn':
      return { iconKey: 'shield', pinStyle: 'badge', color: '#9A3412', fillColor: '#FED7AA', size: 18, showLabel: false };
    case 'encased_palimpsest':
      return { iconKey: 'arcane', pinStyle: 'shield', color: '#78350F', fillColor: '#FDE68A', size: 20, showLabel: false };
    case 'overgrown_wild':
      return { iconKey: 'forest', pinStyle: 'badge', color: '#166534', fillColor: '#DCFCE7', size: 17, showLabel: false };
    case 'submerged':
      return { iconKey: 'port', pinStyle: 'ring', color: '#B84A39', fillColor: '#FEE2E2', size: 18, showLabel: false };
    case 'submerged_lighthouse':
      return { iconKey: 'fortress', pinStyle: 'ring', color: '#0369A1', fillColor: '#E0F2FE', size: 21, showLabel: true };
    case 'sea_waypoint':
      return { iconKey: 'ship', pinStyle: 'ring', color: '#1D4ED8', fillColor: '#DBEAFE', size: 19, showLabel: false };
    case 'dry_coastal_shelf':
      return { iconKey: 'node', pinStyle: 'badge', color: '#0F766E', fillColor: '#F0FDFA', size: 16, showLabel: false };
    case 'dry_foundation':
      return { iconKey: 'node', pinStyle: 'badge', color: '#334155', fillColor: '#F1F5F9', size: 15, showLabel: false };
    default:
      return { iconKey: 'pin', pinStyle: 'badge', color: '#64748B', fillColor: '#F8FAFC', size: 15, showLabel: false };
  }
}

function formatSteleNotes(stele, eraMeta, state) {
  const flags = [];
  if (state.is_submerged) flags.push('Submerged');
  if (state.is_temple_absorbed) flags.push('Temple-Absorbed');
  if (state.has_casing) flags.push('Stone Casing');
  if (state.has_iconoclast_cairn) flags.push('Iconoclast Cairn');
  if (state.is_dead_tell) flags.push('Dead Tell');
  if (state.is_buried_mound) flags.push('Buried Mound');

  const lines = [
    `${stele.stele_index} · ${stele.local_name}`,
    `Era: ${eraMeta.title} (${eraMeta.timeframe})`,
    `State: [${state.state_tag}] ${state.status || 'Pending Era Brief'}`,
    state.summary ? `\n${state.summary}` : '',
    '',
    `Hexagram ${stele.hexagram_code} (${stele.hexagram_binary}) — ${stele.hexagram_name}`,
    `Active Forces: ${(stele.active_forces || []).join(', ') || 'None (All Receptive)'}`,
    `Receptive Forces: ${(stele.receptive_forces || []).join(', ') || 'None'}`,
    `Peoples: ${stele.primary_peoples}`,
    `Location: ${stele.leg} (${stele.hex_position}, ${stele.mile_marker.toLocaleString()} mi) · Grid ${stele.grid_cell} · ${stele.elevation_ft.toLocaleString()} ft`,
    `Terrain: ${stele.terrain_hit} (${stele.nearby_features})`,
    flags.length ? `Chronicle Flags: ${flags.join(' · ')}` : '',
    `Source: ${stele.stele_file}`,
  ];
  return lines.filter((l) => l !== '').join('\n');
}

const steleById = new Map(manifest.stelae.map((s) => [s.stele_index, s]));
const ptOf = (id) => {
  const s = steleById.get(id);
  if (!s) throw new Error(`Missing stele ${id}`);
  return { x: s.canvas_x, y: s.canvas_y };
};

function addLayer(name, kind, eraSpan, opacity = 1) {
  const id = crypto.randomUUID();
  proj.layers.push({
    id,
    name,
    kind,
    visible: true,
    locked: false,
    opacity,
    order: proj.layers.length,
    gmOnly: false,
    eraSpan,
  });
  return id;
}

function addPath(layerId, name, notes, idsOrPts, opts) {
  const points = idsOrPts.map((p) => (typeof p === 'string' ? ptOf(p) : p));
  proj.features.push({
    id: crypto.randomUUID(),
    layerId,
    name,
    notes,
    tags: opts.tags || ['trail', 'chronicle'],
    type: 'path',
    points,
    smooth: opts.smooth ?? true,
    strokeColor: opts.strokeColor,
    strokeWidth: opts.strokeWidth ?? 4,
    lineStyle: opts.lineStyle ?? 'dashed',
    arrowEnd: opts.arrowEnd ?? false,
    showLabel: opts.showLabel ?? false,
    labelFontSize: 18,
    labelColor: opts.strokeColor,
  });
}

// 3. Build per-Era Overlay Trails + Per-Era Stelae State layers for populated Eras 0–3
for (const eraMeta of manifest.eras) {
  const era = eraByIdx(eraMeta.era_index);
  const eraSpan = { mode: 'range', startEraId: era.id, endEraId: era.id };

  if (!eraMeta.populated) {
    // Pending eras (Ages 4–6): add clean dedicated Age working layer for future edits
    addLayer(eraMeta.title, 'mixed', eraSpan, 1);
    continue;
  }

  // Era-specific Overlay Trails layer (Ages 1, 2, 3)
  if (eraMeta.era_index === 1) {
    const trailLayerId = addLayer('1st Age — Dry-Shelf & Sanctuary Trails', 'paths', eraSpan, 0.85);
    addPath(
      trailLayerId,
      'North Dry-Shelf Forager Circuit',
      '1st Age lower-sea coastal plain trail linking dry-shelf seasonal camps S58–S59–S60–S01–S02–S03 before post-glacial seas drowned the shelf in Age 2.',
      ['S58', 'S59', 'S60', 'S01', 'S02', 'S03'],
      { strokeColor: '#4D7C0F', strokeWidth: 4.5, lineStyle: 'dashed', tags: ['trail', 'age1', 'dry-shelf'] },
    );
    addPath(
      trailLayerId,
      'East Dry-Shelf Sanctuary Circuit',
      '1st Age coastal forager path across the exposed eastern shelf (S16–S17–S18–S19–S20–S21) prior to Age 2 sea-level rise.',
      ['S16', 'S17', 'S18', 'S19', 'S20', 'S21'],
      { strokeColor: '#4D7C0F', strokeWidth: 4.5, lineStyle: 'dashed', tags: ['trail', 'age1', 'dry-shelf'] },
    );
    addPath(
      trailLayerId,
      'Green Richat Seasonal Circuit',
      '1st Age lush Green Richat sanctuary loop connecting Rakhati (S51) with its counter-stones SP-R1 and SP-R2.',
      ['SP-R1', 'S51', 'SP-R2'],
      { strokeColor: '#15803D', strokeWidth: 4, lineStyle: 'dotted', tags: ['trail', 'age1', 'rakhati'] },
    );
  } else if (eraMeta.era_index === 2) {
    const trailLayerId = addLayer('2nd Age — Steppe-Gate & Bronze Trade Trails', 'paths', eraSpan, 0.88);
    addPath(
      trailLayerId,
      'Overland Steppe-Gate Trail (Bypassing Drowned North Shelf)',
      '2nd Age overland caravan bypass curving inland south of the newly drowned S59–S60 & S02 shoals to reach contested Rithwic (S01).',
      ['S57', 'S58', { x: 2235, y: 1455 }, 'S01', { x: 2415, y: 1425 }, 'S03', 'S04'],
      { strokeColor: '#B45309', strokeWidth: 5, lineStyle: 'solid', tags: ['trail', 'age2', 'caravan'] },
    );
    addPath(
      trailLayerId,
      'Eastern Lighthouse & Bay Coastal Route',
      '2nd Age bronze maritime-and-shore route skirting half-submerged lighthouse S18 and the Golden Gate mouth to Mayoi (S21).',
      ['S15', 'S16', { x: 2848, y: 2055 }, 'S18', 'S19', 'S20', 'S21'],
      { strokeColor: '#0369A1', strokeWidth: 4.5, lineStyle: 'dashed', tags: ['trail', 'age2', 'maritime'] },
    );
    addPath(
      trailLayerId,
      'Oculus Outer-Lake Crossing (Wicker Beacon to Salt-Gate Shoal)',
      '2nd Age crossing between Oculus shore stones SP-O1 and SP-O2 via the ring island and Eye Terrace (S31).',
      ['SP-O1', 'S30', 'S31', 'S32', 'SP-O2'],
      { strokeColor: '#0F766E', strokeWidth: 4.5, lineStyle: 'dotted', tags: ['trail', 'age2', 'oculus'] },
    );
  } else if (eraMeta.era_index === 3) {
    const trailLayerId = addLayer('3rd Age — Ironwood Rutters & Set Pilgrimage', 'paths', eraSpan, 0.9);
    addPath(
      trailLayerId,
      'Kest Boreal-Ironwood Northern Sea-Rutter & NW Island Probe',
      '3rd Age Kest Ironwood longship patrol lane across drowned sea-waypoints S59–S60–S01–S02 with exploratory probe toward the uncharted NW Island.',
      [{ x: 1520, y: 1420 }, 'S59', 'S60', 'S01', 'S02', { x: 2490, y: 1295 }],
      { strokeColor: '#1D4ED8', strokeWidth: 5, lineStyle: 'dashed', arrowEnd: true, tags: ['trail', 'age3', 'ironwood-sea'] },
    );
    addPath(
      trailLayerId,
      'Eastern Ironwood Maritime Lane (Blue Keep Coast to Mayoi)',
      '3rd Age Ironwood shipping lane linking the eastern sea-waypoints and half-submerged lighthouse S18 down to Mayoi (S21).',
      ['S14', 'S16', 'S17', 'S18', 'S20', 'S21'],
      { strokeColor: '#1D4ED8', strokeWidth: 4.5, lineStyle: 'dashed', tags: ['trail', 'age3', 'ironwood-sea'] },
    );
    addPath(
      trailLayerId,
      'Great Southern Lake (Breathing Sea) Ironwood Crossing',
      '3rd Age Ironwood hulls crossing the enclosed Great Southern Lake around The Blind Crag (Oculus) and touching outer shores.',
      ['SP-O1', 'S29', 'S30', 'S31', 'S32', 'S33', 'SP-O2'],
      { strokeColor: '#0E7490', strokeWidth: 4.5, lineStyle: 'dashed', tags: ['trail', 'age3', 'oculus-sea'] },
    );
    const templeStelae = manifest.stelae.filter((s) => s.era_states['3']?.is_temple_absorbed);
    if (templeStelae.length >= 2) {
      addPath(
        trailLayerId,
        'Whispered Set Temple-Inspection Circuit (12 Urban Stelae)',
        '3rd Age clandestine pilgrimage route of whispered Set inspectors carrying hexagonal Ironwood staves between the 12 temple-absorbed urban Stelae.',
        [...templeStelae.map((s) => s.stele_index), templeStelae[0].stele_index],
        { strokeColor: '#6D28D9', strokeWidth: 3.2, lineStyle: 'dotted', smooth: false, tags: ['trail', 'age3', 'set-pilgrimage'] },
      );
    }
  }

  // Per-Era Stelae State layer (all 64 stelae styled by their exact era_states[era_index])
  const stelaeLayerId = addLayer(`Stelae — ${eraMeta.title.split('—')[0].trim()}`, 'icons', eraSpan, 1);
  for (const s of manifest.stelae) {
    const st = s.era_states[String(eraMeta.era_index)];
    const visual = styleForState(s, st);
    const isSpare = s.category.startsWith('spare_');
    const shortLabel = isSpare
      ? s.local_name
      : st.state_tag === 'submerged_lighthouse'
        ? `${s.stele_index} · ${s.local_name}`
        : `${s.stele_index} · ${s.local_name}`;

    proj.features.push({
      id: crypto.randomUUID(),
      layerId: stelaeLayerId,
      name: shortLabel,
      notes: formatSteleNotes(s, eraMeta, st),
      tags: ['stele', `age${eraMeta.era_index}`, st.state_tag, s.category, st.is_submerged ? 'submerged' : 'dry'],
      type: 'icon',
      x: s.canvas_x,
      y: s.canvas_y,
      iconKey: visual.iconKey,
      size: visual.size,
      pinStyle: visual.pinStyle,
      color: visual.color,
      fillColor: visual.fillColor,
      showLabel: visual.showLabel,
      labelOffsetY: 22,
    });
  }
}

// 4. Add a clean Pending Stelae layer spanning Ages 4–6 so Stelae remain visible when browsing unpopulated future ages
const era4 = eraByIdx(4);
const era6 = eraByIdx(6);
const pendingLayerId = addLayer(
  'Stelae — Ages 4–6 (Pending Chronicle)',
  'icons',
  { mode: 'range', startEraId: era4.id, endEraId: era6.id },
  0.9,
);
for (const s of manifest.stelae) {
  const st = s.era_states['4'];
  const isSpare = s.category.startsWith('spare_');
  const isVertex = s.category === 'vertex';
  const visual = isVertex
    ? styleForState(s, { state_tag: 'vertex_citadel' })
    : isSpare
      ? styleForState(s, { state_tag: 'patch_stone' })
      : st.is_submerged
        ? styleForState(s, { state_tag: 'submerged' })
        : styleForState(s, { state_tag: 'tbd' });

  proj.features.push({
    id: crypto.randomUUID(),
    layerId: pendingLayerId,
    name: `${s.stele_index} · ${s.local_name}`,
    notes: formatSteleNotes(s, manifest.eras[4], st),
    tags: ['stele', 'pending', s.category, st.is_submerged ? 'submerged' : 'dry'],
    type: 'icon',
    x: s.canvas_x,
    y: s.canvas_y,
    iconKey: visual.iconKey,
    size: visual.size,
    pinStyle: visual.pinStyle,
    color: visual.color,
    fillColor: visual.fillColor,
    showLabel: isSpare,
    labelOffsetY: 22,
  });
}

// Re-normalize layer order cleanly
proj.layers = proj.layers.map((l, idx) => ({ ...l, order: idx }));
proj.updatedAt = new Date().toISOString();

const serialized = JSON.stringify(proj, null, 2);
fs.writeFileSync(projectPath, serialized);
fs.writeFileSync(chronicleOutPath, serialized);

console.log(`Imported chronicle manifest v${manifest.schema_version}:`);
console.log(`  Eras: ${proj.eras.length}`);
console.log(`  Layers: ${proj.layers.length}`);
console.log(`  Total features: ${proj.features.length}`);
for (const l of proj.layers) {
  const cnt = proj.features.filter((f) => f.layerId === l.id).length;
  console.log(`    - [${l.kind}] ${l.name}: ${cnt} features`);
}
