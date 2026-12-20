# Milestone 5 — Watermark-Free Vector Basemap, Custom SVG Map Icons, Simple Health Report Card & Anganwadis

**Date:** 2026-12-20  
**Branch:** `feat/map-icons-keyless-basemap-and-simple-ux`  
**Status:** Verified locally (`typecheck`, `25/25` unit tests, `build`, `validate_data_catalog.py`); live visual check ready at `http://localhost:5173/`.

## 1. Root Cause of `"API KEY REQUIRED"` Watermark
- CARTO raster tiles (`basemaps.cartocdn.com/light_all/...`) returned `etag: "wm-da89c20e77c1-light"` (`wm-` = watermarked) on unauthenticated requests after CARTO's API-key policy enforcement.
- **Fix:** Switched default basemap to **OpenFreeMap** native MapLibre vector styles (verified live HTTP `200`, CORS `*`, zero API key, zero watermark):
  - **Clean Light:** `https://tiles.openfreemap.org/styles/positron`
  - **Dark mode:** `https://tiles.openfreemap.org/styles/fiord`
  - **Detailed Streets:** `https://tiles.openfreemap.org/styles/liberty`
  - **Keyless raster fallback:** Esri `World_Light_Gray_Base` / `World_Dark_Gray_Base` (`HTTP 200`, CORS `*`).
- Verified smooth camera easing (`smoothEase`, `800–900 ms` `fitBounds`/`flyTo`, `fadeDuration: 220`).

## 2. Custom SVG Healthcare Map Symbols (`src/lib/mapIcons.ts`)
Replaced plain dots with 11 distinct HiDPI (`pixelRatio: 2`) SVG icons registered directly into MapLibre and shared across the map, `Icons` key popover, filter bar, search results, and detail panels:
- **Medical College (`medical_college`):** Crimson shield crest with classical hospital columns
- **District Hospital (`district_hospital`):** Crimson rounded square with bold medical cross
- **Women's Hospital (`women_hospital`):** Berry-rose badge with heart + cross
- **Sub-District Hospital (`sdh`):** Amber rounded square with bold **`H`**
- **CHC / Rural Hospital (`chc_rh`):** Deep-teal octagon with medical cross
- **PHC (`phc`):** Forest-green clinic house (pitched roof) with cross
- **Urban Health Centre (`urban_centre`):** Slate-teal flat-roofed city clinic with cross
- **Blood Bank (`blood_bank`):** Ruby **blood drop** with white cross
- **Sub-Centre (`subcentre`):** Compact sage health hut
- **NHP Directory Hospital (`directory_hospital`):** Slate-blue **`H`** badge
- **Other / Admin (`other`):** Neutral stone diamond

## 3. Deeper Datasets Added
- **`nanded-anganwadis-summary.json` (`GATISHAKTI-ICDS-ANGANWADIS`):** `4,169` raw Nanded-matched rows from `GatiShakti_ICDS_Anganvadis.parquet` → **`4,121` verified inside Nanded LGD talukas (`4095–4110`)**, **`3,995` AWCs joined directly to `1,066` LGD revenue villages**, **`48` bad cross-district geocodes excluded**. Aggregated cleanly to keep the atlas uncluttered (never treating unmatched villages as confirmed zero).
- **`nanded-health-colleges.json` (`NCOG-AISHE-COLLEGES`):** Initial AISHE 2020 extract (`5` inside Nanded + `1` bad rounded coordinate flagged `Indira College of Pharmacy, Vishnupuri` `19.50001, 77.30001` non-mappable). Ownership strictly separated from MUHS/SRTMU affiliation.
- **Additional verified discovery leads (pending primary PDF retrieval):**
  - IDSP fever investigation in **Harbal, Kandhar taluka** (samples sent to GMC Nanded, Dengue IgM ELISA negative — locate exact week/year PDF before adding to `disease-events/`).
  - **Government Ayurved College, Nanded** (`gacnanded.com`, est. 1956, BAMS/PG/PhD, MUHS affiliated) — absent from the 2020 NCOG snapshot; add with primary locator + verified coordinates.
  - **LGD_panchayats.parquet**: inspected `1,446` rows (`1,296` unique `gpcode`); `pan_local` contained the Marathi *taluka/block* name (e.g., `किनवत`), not distinct Marathi GP names — avoided wrongly displaying it as GP names.

## 4. Simpler Citizen-First UX
- **NFHS-5 Report Card (`NfhsExplorer.tsx`):** Rebuilt into **6 big `"Out of 10"` visual strip cards** (Child Anaemia, 4+ Pregnancy Check-ups, Fully Vaccinated Toddlers, Safe Hospital Births, Women Anaemia, Health Insurance), plain-language tabs (`Needs attention`, `Getting better`, `Mothers & births`, `Nutrition & anaemia`, `Vaccines`, `Sugar & BP`, `Homes & water`, `All 104`), and **3 side-by-side labeled bars** (`2015–16`, `Nanded 2019–21`, `Maharashtra`) while preserving exact IIPS wording and `<25` suppressed warnings.
- **Uncluttered Taluka Charts (`DataCharts.tsx`):** 2 focused cards (`Health & childcare centres by taluka` incl. **Anganwadis** + `How complete is the map?`), with the technical cross-source fusion/LGD/IDSP audit tucked inside a clean collapsible **"For researchers"** `<details>` drawer.
