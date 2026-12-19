# Project Rules: TheSet_Map

A local-first chronological D&D setting cartography studio built with React, TypeScript, Vite, and SVG.

## Source of Truth & Commands
- Read `SPEC.md` and `README.md` before proposing architectural changes.
- Development & verification commands:
  - `npm run dev` — local Vite dev server
  - `npm run typecheck` — strict TypeScript check
  - `npm run lint` — ESLint check
  - `npm test` — Vitest unit tests
  - `npm run build` — typecheck + production build in `dist/`
- Stop any background dev servers you start once verification is done.

## UX & Design Guardrails
- Maintain the warm **Naturalist Field-Atlas** aesthetic with generous, highly readable typography and strong contrast.
- Respect **Player Presentation Mode**: never expose DM-only secrets or switches visibly in player-facing views.
- Keep `.setmap.json` exports self-contained with stable UUIDs and optional `externalRef` fields for future LegendKeeper integration.
- When modifying TypeScript/React code, run `npm run typecheck` and `npm test` before finishing.
