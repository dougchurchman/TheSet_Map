# Heightmap Inspector & Comparator

Standalone browser tool for inspecting, comparing, and measuring Azgaar-compatible grayscale heightmaps (`0–255`, sea level = `51` / Azgaar `20`).

## Features
- **Version Toggles:** `Base / Existing`, `Current / Proposed`, and `Diff Overlay` (cyan = newly reclaimed land, amber = raised elevation, violet = lowered elevation).
- **Shading Modes:** `Raw Grayscale`, `High Contrast`, and `Azgaar Elevation Preview`.
- **Overlays & Coordinates:** `A–J / 1–10` grid, live cursor readout (`grid cell`, pixel `(x, y)`, grayscale `0–255`, Azgaar height `0–100`, approximate feet, Land/Water, and `Δgray` in Diff mode), click-to-pin coordinates (double-click to clear), and optional `Course Hexagon` overlay for `1800 × 1800` maps.
- **Reusable:** Use **Load Base…** and **Load Compare…** to open any PNG/JPEG/WebP heightmaps from disk.

## Quick Launch
Run from the repository root (`TheSet_Map/`):

```bash
python3 -m http.server 4179
```

Then open `http://127.0.0.1:4179/tools/heightmap-inspector/` (it automatically loads `projects/TheSet_Full_heightmap_pristine.png` and `projects/TheSet_Full_heightmap.png` when served from the repo root).
