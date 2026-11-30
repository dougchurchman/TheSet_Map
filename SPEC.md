# `TheSet_Map` — Technical Specification & Schema (`schemaVersion: 1`)

## 1. Purpose
`TheSet_Map` is a browser-based, local-first cartography tool focused on **chronological worldbuilding** over imported base maps (such as exports from Azgaar's Fantasy Map Generator) or a blank parchment canvas.

## 2. Explicit v1 Scope & Non-Goals
- **Included:** Named ordered Eras, hybrid Layer + Feature Era spans, Layer cloning across Eras, Ghost Reference Era overlay, Azgaar base image/SVG + GeoJSON import, built-in & custom icons, dynamic node-linked straight lines with live distance calculation, editable polygons (regions), smooth curves (paths), curved map labels, calibrated scale bar, square/hex grids, DM-only visibility flags, Player Presentation Mode, Swipe/Side-by-Side Comparison, single & batch SVG/PNG/ZIP export, IndexedDB auto-save, `.setmap.json` portable file format.
- **Deferred (Out of Scope for v1):** LegendKeeper API sync (supported structurally via stable UUIDs + `externalRef` on Eras, Layers, and Features), full Markdown wiki engine, procedural landmass/climate generation, cloud accounts/databases.

## 3. Portable `.setmap.json` Format
All project data is stored in a single UTF-8 JSON file (`schemaVersion: 1`) with:
- `assets`: Deduplicated base maps and custom icons keyed by UUID.
- `eras`: Ordered timeline entries (`order`, `name`, `subtitle`, optional `baseMapAssetId`).
- `layers`: Z-ordered layers (`order`, `visible`, `locked`, `opacity`, `dmOnly`, `eraSpan`).
- `features`: Discriminated union of `icon | straight-line | region | path | label`, each with a stable `id`, `layerId`, `tags`, optional `dmOnly`, optional `eraSpanOverride`, and optional `externalRef: { provider, id, url }`.
