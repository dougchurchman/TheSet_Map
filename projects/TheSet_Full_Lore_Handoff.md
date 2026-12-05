# TheSet_Full — Geographic & Cartographic Handoff (For Lore & History Pass)

Generated from the finalized `3600 × 3600` plain Azgaar base map (`projects/TheSet_Full_azgaar_plain_base.png`) and committed editor project (`projects/TheSet_Full.setmap.json`).

---

## 1. World Scale & Projection Math
- **Map Canvas:** `3600 × 3600 px` (plain base layer: neutral landmass, rivers, lakes, very light contour lines).
- **Calibrated Scale (`The Course` = `10,800 miles` perimeter):**
  - Regular hexagon side = **`1,800 miles`** (`655.0 px` on `3600 × 3600`).
  - `pixelsPerUnit = 655 / 1800 ≈ 0.363889 px/mi` (**`2.748 mi/px`**).
  - Full `3600 × 3600` map spans **`~9,893 × 9,893 miles`** (`10 × 10` heightmap reference grid `A1–J10` = `~994 mi` per square).
  - **Hexagon Center (`The Null` anchor):** `(2333.0, 1985.0)` — `1,800 mi` from every Citadel vertex, `~1,559 mi` from the midpoint of every leg.

---

## 2. The 6 Citadel Vertices of `The Course` (All On Land)
| Vertex | Stele ID | Canvas `(x, y)` | Grid | Elev (ft) | Geographic Site |
|---|---|---:|---|---:|---|
| **N** (`North Node`) | `S01` | `(2333.0, 1330.0)` | `G4` | `472 ft` | Narrow land-bridge isthmus connecting the northern landmass |
| **NE** (`Blue Keep`) | `S11` | `(2900.0, 1657.5)` | `I5` | `5,249 ft` | Built into the eastern flank of the `I5` Himalayan-scale mountain massif (`max ~18,950 ft`) |
| **SE** (`Bay Mouth`) | `S21` | `(2900.0, 2312.5)` | `I6` | `161 ft` | Southern peninsula tip guarding a San Francisco–style inland bay (`~55-mi` Golden Gate mouth, fed by two major rivers from `H5` and the `G6` divide) |
| **S** (`Oculus`) | `S31` | `(2333.0, 2640.0)` | `G7` | `3,573 ft` | Central plateau island inside the Oculus ring-island & double-lake structure |
| **SW** (`Southwest Node`) | `S41` | `(1766.0, 2312.5)` | `E6` | `210 ft` | Western coastal lowlands near deep western fjord/river mouth |
| **NW** (`Northwest Node`) | `S51` | `(1766.0, 1657.5)` | `E5` | `397 ft` | Center of the **Rakhati Richat Structure** (`216-mi` radius / `432-mi` diameter concentric dome) |

---

## 3. Major Continental & Metaphysical Features
- **`The Null (Dead-Magic Field)`** (non-physical overlay across all Ages `0–6`, centered at `(2333.0, 1985.0)`):
  - **Dead Core:** `180-mi` radius (`360-mi` diameter, `65.5 px` radius) — totally dead magic; normal central highlands and radial outward-flowing river headwaters lie visibly underneath.
  - **Outer Attenuation Halo:** `180–720 mi` radius (`1,440-mi` diameter, `262.0 px` radius) — smooth inverse-square radial fade with no hard outer wall (`-1` magic penalty, dimmed Bottled Sparks, organic Kinweft longevity gradient).
  - **Normal Magic Margin (`720` to `~1,559–1,800 mi`):** Open margin out to the 64 Stelae tensers.
- **Rakhati Structure (`NW`):** Richat-style concentric geological structure centered on `NW (1766.0, 1657.5)`, exact **`216-mi` outer radius** (`78.6 px`) with inner `108-mi` concentric reference ring.
- **Central Watershed Divide (`F5–G7`):** Non-uniform S-curving highland spine separating western rivers from eastern rivers draining into the `SE` inland bay.
- **SW Archipelago (`A8–F9`):** Rotated `+30°` clockwise and shifted south to preserve ocean margins; large low-relief island chain (`avg ~118 ft`, `max ~1,312 ft`).

---

## 4. The 64 Stelae (`60` Baseline + `4` Spare Counter-Stones)
Full terrain-sampled dataset (with elevation, grid cell, terrain hit, and river/coast proximity for all 64 points):
- **CSV:** `projects/TheSet_Full_Stelae_64.csv`
- **JSON:** `projects/TheSet_Full_Stelae_64.json`

### Key Notable Stelae & Lore Flags
- **High Alpine Peaks:** `S11` (`Blue Keep`, `5,249 ft`), `S12` (`10,659 ft` on Leg 2 immediately south of Blue Keep), `S10` (`4,738 ft` climbing into Blue Keep).
- **Oculus Ring & Center:** `S30` (`2,572 ft`, east ring), `S31` (`3,573 ft`, center plateau), `S32` (`3,793 ft`, west ring).
- **Submerged / Water-Crossing Baseline Stelae (8 total):**
  - `S02` (Leg 1, `42 mi` offshore east of `N`), `S59` & `S60` (Leg 6, `51–52 mi` offshore west of `N`).
  - `S17` (Leg 2, `28 mi` offshore in eastern coastal inlet).
  - **`S18` (Leg 2, `(2900, 2116)`):** Just out to sea (`~3 mi` offshore) — visible from shore, easily mistaken for a mostly submerged lighthouse.
  - **`S42` (Leg 5, `(1766, 2247)`):** Within the western lake/fjord shallows — visible from shore like a mostly submerged lighthouse (similar to `S18`).
  - `S29` (Leg 3, `51 mi` from shore in Oculus outer lake) & `S33` (Leg 4, `38 mi` from shore in Oculus outer lake).
- **Biome Consideration:**
  - **`S40` (Leg 4, `(1823, 2345)`, `161 ft`):** Marked `CONSIDERATION: swamp / wetland` rather than open steppe for the future biome pass.
- **The 4 Spare Stelae (Locked Positions):**
  - **`Oculus East Shore` (`SP-O1`, `(2429.0, 2485.0)`, `G7`, `82 ft`):** NE shore of Oculus outer basin (`18 mi` from lake, `19 mi` from river).
  - **`Oculus West Shore` (`SP-O2`, `(2253.0, 2487.0)`, `G7`, `0 ft`):** NW shore of Oculus outer basin (`16 mi` from lake, `17 mi` from river).
  - **`Rakhati East Rim` (`SP-R2`, `(1843.4, 1671.1)`, `F5`, `554 ft`):** Inside Course on exact `216-mi` Rakhati Richat rim (`+10°`, `40°` inside Leg 6).
  - **`Rakhati South Rim` (`SP-R1`, `(1816.5, 1717.7)`, `F5`, `643 ft`):** Inside Course on exact `216-mi` Rakhati Richat rim (`+50°`, `40°` inside Leg 5).

---

## 5. Project Structure (`projects/TheSet_Full.setmap.json`)
- **7 Eras:** `Pre-History`, `First Age`, `Second Age`, `Third Age`, `Fourth Age`, `Fifth Age`, `Sixth Age`.
- **10 Layers:**
  - All-Age foundations (`Pre-History` onward): `The Null (Dead-Magic Field)`, `The Course`, `Rakhati Structure (Reference)`, `Stelae`.
  - Age-scoped layers (`range` locked to each era): `First Age`, `Second Age`, `Third Age`, `Fourth Age`, `Fifth Age`, `Sixth Age`.
- **Reusable Tools & Backups:**
  - Standalone Heightmap Inspector: `tools/heightmap-inspector/index.html`
  - Pristine pre-morph heightmap backup: `projects/TheSet_Full_heightmap_pristine.png`
  - Final morphed heightmap: `projects/TheSet_Full_heightmap.png` (`v2` backup: `projects/TheSet_Full_heightmap_v2_morphed.png`)
