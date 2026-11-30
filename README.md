# TheSet_Map

A local-first **chronological D&D setting cartography studio** designed for worldbuilders and Dungeon Masters. Built with React, TypeScript, Vite, and an interactive SVG canvas in a warm **Naturalist Field-Atlas** theme tailored for high readability.

## Core Capabilities

- **Chronological Eras & Hybrid Visibility:** Ordered Eras with per-layer and per-feature Era spans, one-click Layer Cloning to a new Era, **Ghost Reference Era** onion-skinning, **Swipe / Side-by-Side Era Comparison**, and **Player Presentation Mode** (hiding DM-only secrets).
- **Azgaar Fantasy Map Generator Interop:** Import PNG, JPG, or SVG base maps (swappable per Era) and Azgaar GeoJSON exports (Polygons, Rivers/Routes, Markers).
- **Dynamic Straight-Line Networks & Icons:** Built-in fantasy cartographic SVG icons + custom SVG/PNG uploads, magnetic snap-to-icon line binding, live auto-calculated upright mileage/kilometer labels, and closed geometric shapes.
- **Full Fantasy Map Layers:** Editable political regions, smooth Catmull-Rom curved paths/rivers/roads, straight & curved `<textPath>` typography, calibrated scale bar, and square/hex grid overlays.
- **Local-First Persistence & Export:** Auto-saves in IndexedDB, imports/exports self-contained `.setmap.json` files (with stable UUIDs and optional `externalRef` fields for future LegendKeeper integration), and exports single-Era SVG/PNG or batch-all-Eras `.zip`.

## Development Commands

```bash
npm install
npm run dev         # Start local Vite dev server
npm run typecheck   # Strict TypeScript check
npm run lint        # ESLint check
npm test            # Run Vitest unit tests
npm run build       # Typecheck and build production bundle in dist/
```
