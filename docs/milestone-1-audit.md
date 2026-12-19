# Milestone 1 Audit & Map Fix Report

**Date:** 19 December 2026  
**Branch:** `fix/map-rendering-and-navigation` (branched from `main` @ `dcf7e21`)  
**Status:** Map rendering fixed, verified LGD district & 16-taluka boundaries connected, automated Vitest suite & CI added.

## 1. Repository & Branch Audit

### Branch state (critical finding)
Several substantial research milestones exist on **unmerged remote branches** and are **not** yet on `main`:

| Branch | Head | Key contents not on `main` |
|---|---|---|
| `origin/main` | `dcf7e21` | React + Vite + MapLibre shell, catalog metadata, 1 curated IDSP event (`idsp-2025-week33-nanded.json`), docs, CI |
| `origin/data/government-phc-register-baseline` | `d0d20e0` | 65 named historical PHCs (`phcs-legacy-register.json`, NRHM serial 869–933), `docs/government-facility-register-audit.md`, catalog updates, validator extension |
| `origin/data/subcentre-register-baseline` | `c97783f` | Includes merged PR #5 (67 named Sub-Centres + 2025 CHO roster attributes + 10 RH/CHC/SDH records), PR #6/#7 (4 urban NWCMC facilities: UPHC Sangavi, UPHC Shivaji Nagar, UPHC CIDCO, UCHC Hyderbagh), PR #8 (reader-friendly README) |
| `origin/data/rh-chc-sdh-register` | `641795b` | RH/CHC/SDH & Sub-Centre baseline (subset of `c97783f`) |
| `origin/data/urban-health-facility-register` | `c28e03b` | Urban register + README rewrite |

None of these research branches were modified or overwritten in Milestone 1; they should be reviewed and reconciled into `main` cleanly before/during Milestone 3.

### Baseline health on `main` before Milestone 1
- `npm run typecheck`: passed.
- `npm run build`: passed (`dist/assets/index-Dhmc_Vn1.js` 1.30 MB single chunk; no code splitting).
- `npm test`: **failed** (`No test files found, exiting with code 1`).
- `.github/workflows/ci.yml`: only ran `npm run build` (no `typecheck` or `test` step).
- `python3 scripts/validate_data_catalog.py`: passed (11 sources, 5 datasets, 1 curated event record).
- Local archive `Nanded-Health-Research.zip`: not present inside the repository; `/Users/mivishvajeet/Downloads` returned `Operation not permitted` inside sandbox.

## 2. Root Cause of the Broken Map

1. **CSS cascade collapse (primary bug):**
   - `src/main.tsx` imported `./styles.css` **before** `maplibre-gl/dist/maplibre-gl.css`.
   - In the built bundle `dist/assets/index-CdzfsiNg.css`, `.map{` appeared at byte offset `2865`, while `.maplibregl-map{position:relative;overflow:hidden;...}` appeared later at byte offset `5645`.
   - Both selectors share equal specificity `(0, 1, 0)`. Once MapLibre adds `.maplibregl-map` to the container element at runtime, `position: relative` overrides `.map { position: absolute; inset: 0; }`, causing the map element to collapse to `0px` height with no explicit `height` set.
2. **Overlay & attribution collisions:**
   - `.map-top` spanned `right: 14px`, colliding with `NavigationControl` at `top-right`.
   - `.legend` spanned `bottom: 14px; left: 14px; right: 14px`, covering OpenStreetMap attribution at `bottom-right`.
3. **Zero geographic data wired to the map:**
   - Only a raw OpenStreetMap raster basemap existed. No district boundary, taluka boundaries, click/hover interaction, `fitBounds`, layer toggles, or `ResizeObserver`.
   - Elegaon outbreak copy was hardcoded inside `src/App.tsx` instead of reading `data/curated/disease-events/idsp-2025-week33-nanded.json`.
   - The `district-link` anchor had no `href` or `onClick` handler.
4. **No tile-error / WebGL-error handling:**
   - OSM tile endpoint `https://tile.openstreetmap.org/8/182/115.png` returned HTTP `200` (`6,672` bytes) during audit, confirming tiles were reachable — the failure was the CSS collapse — yet no `error` listener or fallback existed if tiles were later blocked or offline.

## 3. Benchmark Study — The ECI Project (`labs.s1d.me/the-eci-project`)

From public sources on Sarthak Sidhant / S1d Labs' The ECI Project (Dec 2026):
- **Core strengths to adapt:** granular geographic unit exploration (every polling booth → our revenue villages & facilities), turning unstructured government PDFs into structured queryable tables with reproducible audit trails, explicit privacy-first design (no individual personal lookup), and cross-edition revision comparison.
- **Differences required for Nanded Healthcare Atlas:** distinct editorial cream/forest-green/terracotta healthcare visual identity, bilingual English/Marathi (`Noto Sans Devanagari`) support, explicit missingness vs zero semantics, and separation of facility mandates, operational capacity, service workload, and outbreak notifications.

## 4. Newly Discovered Authoritative Boundary & Health Sources

### Boundaries extracted & verified in Milestone 1
- **Repository:** `ramSeraph/indian_admin_boundaries` (compiled GeoParquet mirror of LGD / Bharatmaps boundaries; DST Geospatial Guidelines note points to Survey of India standard).
- **Nanded District (`LGD_Districts.parquet`, `dtcode11 = '511'`, `dist_lgd = 485`, `state_lgd = 27`):**
  - 1 Polygon, `ST_IsValid = true`, WGS84 (`OGC:CRS84`), unsimplified spheroidal area `10,532.4 km²` (Census 2011 reference: `10,528 km²`).
  - Curated simplified web asset: `data/curated/geography/nanded-district.geojson` (31,616 bytes, `ST_SimplifyPreserveTopology(0.0005 deg)`).
- **Nanded 16 Talukas (`LGD_Subdistricts.parquet`, `dtcode11 = '511'`, `subdt_lgd = 4095–4110`):**
  - All 16 subdistricts present, every feature `ST_IsValid = true`, MultiPolygons preserved for Hadgaon, Nanded and Mudkhed.
  - Sum of unsimplified spheroidal areas: `10,532.35 km²` (0.05 km² delta vs district polygon).
  - Curated simplified web asset: `data/curated/geography/nanded-talukas.geojson` (96,940 bytes).
- **Note on `SOI_Districts.parquet`:** initial ASCII query for `%nanded%` returned 0 rows because SOI names contain Unicode diacritics/macrons (e.g., `NANDURBĀR` / `MAHĀRĀSHTRA`); cross-check against `NĀNDED` during Milestone 2.

### High-priority leads recorded for Milestones 2–3
- Villages: `ramSeraph/indian_admin_boundaries` (`LGD_Villages.parquet`, `SOI_villages.parquet`, `Census_Villages.parquet`, `LGD_Panchayats.parquet`, `PC11_TV_DIR.csv.7z`) + `datameet/indian_village_boundaries/mh` (`mh.csv` shows **1,723** rows for `district_code_2011 == '511'` across the same 16 subdistricts `4095–4110` — to be reconciled row-by-row against the 1,628 Common Village Master and 1,620 supplied archive count in Milestone 2!).
- Facilities: `ramSeraph/indian_facilities` release `health` (`Datagov_NIN_Health_Facilties_2025.parquet`, `NHP_Hospital_Directory_2025.parquet`, `Bharatmaps_Health_Centers.parquet`, `NCOG_SOI_Hospitals.parquet`, `NCOG_SOI_Dispensaries.parquet`, `GatiShakti_ICDS_Anganvadis.parquet`, `Bhuvan_SISDP_Anganwadis.parquet`, `Datagov_NHP_Blood_Banks_2015.parquet`, `LivingAtlas_Health_Facilities.parquet`). Note: every record requires verification against primary sources and unmerged branch registers before promoting to mapped points.

## 5. Milestone 1 Fixes Implemented

- Fixed CSS import order (`maplibre-gl/dist/maplibre-gl.css` before `./styles.css` in `src/main.tsx`) and enforced `.map-stage > .map { position: absolute; inset: 0; width: 100%; height: 100%; }`.
- Extracted modular `src/components/AtlasMap.tsx`, `src/lib/geography.ts`, `src/lib/curatedData.ts`, and `src/types/atlas.ts`.
- Wired real Nanded district & 16 taluka LGD boundaries with hover tooltip, click-to-select, smooth `fitBounds`, Marathi/English HTML labels (proper Devanagari shaping, zero external glyph server needed), layer toggles, basemap switcher (OSM / Light / Boundaries only), Reset view, Fullscreen, ScaleControl, `ResizeObserver`, and tile/WebGL error recovery.
- Wired real `idsp-2025-week33-nanded.json` curated event record into the UI (removed hardcoded Elegaon duplicate strings).
- Fixed overlay/control collisions and the dead `district-link` button.
- Added code splitting in `vite.config.ts` (`maplibre` chunk).
- Extended `scripts/validate_data_catalog.py` to validate geography layers (district + 16 talukas, codes, closed rings, WGS84 extent).
- Added Vitest regression & data-invariant tests (`src/__tests__/map-css.test.ts`, `src/__tests__/geography.test.ts`, `src/__tests__/curated-data.test.ts`) and updated `.github/workflows/ci.yml` to run `typecheck`, `test`, and `build`.

## 6. Known Limitations / Blockers

- Automated live browser screenshot inspection could not run because Google Chrome remote debugging is not enabled (`DevToolsActivePort` ENOENT).
- GitHub CLI (`gh`) is not installed on this machine, so PR creation and GitHub Actions remote checks cannot be invoked automatically from the CLI unless pushed/created via web UI or `gh` is installed.
- Revenue-village polygons, verified facility coordinates, and unmerged branch facility registers remain queued for Milestones 2 and 3.
