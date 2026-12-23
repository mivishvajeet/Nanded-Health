<div align="center">

# Nanded Health Atlas
### नांदेड आरोग्य नकाशा

**An evidence-backed public-health atlas for exploring healthcare infrastructure, health indicators, verified outbreak bulletins, Anganwadis, and medical education across all 16 talukas and 1,588 revenue villages of Nanded district, Maharashtra.**

[What is this?](#what-is-this) · [Pages & experience](#pages-and-experience) · [Map & layers](#map-and-geographic-layers) · [Data & QA highlights](#data-evidence-and-qa-highlights) · [Run locally](#run-and-verify-locally) · [Roadmap](#roadmap)

![Status](https://img.shields.io/badge/status-active%20development-1b4d38)
![Languages](https://img.shields.io/badge/languages-English%20%7C%20Marathi-285970)
![Map](https://img.shields.io/badge/map-MapLibre%20GL%20%2B%20OpenFreeMap-1b4d38)
![Data](https://img.shields.io/badge/sources-112%20catalogued-b44527)
![Tests](https://img.shields.io/badge/tests-34%2F34%20passing-1b4d38)

</div>

---

## What is this?

**Nanded Health Atlas** is an independent, map-first public-information platform built for citizens, students, researchers, journalists, public-health teams, and policymakers. It reconciles fragmented government directories, PDF outbreak bulletins, Census tables, household survey data, and geospatial mirrors onto one traceable district hierarchy.

It is **not** a hospital booking app, live emergency bed tracker, medical advice tool, or measure of population-wide disease prevalence.

## At a glance

| Metric | Current Verified Value |
|---|---|
| Study area | Nanded district, Maharashtra (`LGD 485`, Census 2011 `511`, ~10,532 km²) |
| Administrative hierarchy | **16 talukas** (`LGD 4095–4110`) → **1,588 revenue villages** |
| Published records | **6,386** core (`1,588` villages + `508` facilities + `4,121` Anganwadis + `104` NFHS-5 + `5` mapped colleges + `60` IDSP bulletins) + **285** WASH/One Health/context points, **93** provisional NFHS-6 rows, **54** HMIS 2017–19 rows |
| Census 2011 population | **3,361,292** (`2,447,394` rural + `913,898` urban; exact sum verified vs `nanded.gov.in`) |
| Healthcare facilities | **508 mapped** (`116` cross-repaired, `345` cross-verified, **85 quarantined** rather than guessed) + **GMC Nanded Form 26G Blood Centre licence (2026–31) & RTI budget** |
| ICDS Anganwadis | **4,121 verified** across 16 talukas (**48** foreign-district geocodes audited & excluded) |
| Outbreak surveillance | **60 verified IDSP bulletins (2010–2026)** from **817 of 820** scanned PDFs (`99.6%`) |
| Health indicators | **104 NFHS-5 (2019–21) vs NFHS-4 (2015–16)** indicators + **93 provisional NFHS-6 (2023–24)** & **74 4-round MH/India** series (`NFHS-3 → 6`) |
| Catalogued sources | **112** primary, mirror & peer-reviewed (incl. **10 PubMed PMIDs**) across **23** datasets |
| Languages & themes | English & Marathi · Light (paper) & Dark (night atlas) |
| Basemap & stack | React 19, TypeScript, Vite, MapLibre GL JS (**keyless OpenFreeMap** vector tiles + Esri fallback), Recharts |

## Pages and experience

The application uses clean hash routing with 10 focused views:

| Route | Page | What you can explore |
|---|---|---|
| `#/` | **Home** | Archival editorial landing page: live `6,354` odometer, `FIG. 01` real-coordinate point-cloud map (`4,626` dots), scroll-spy record dossier (`Islapur`), 2-column 4-map WGS84 story, specimen ledger with CSV download, sortable 16-taluka register, and methodology |
| `#/map` | **Explore Map** | Full MapLibre GL JS workspace with keyless OpenFreeMap vector tiles, 11 custom HiDPI SVG healthcare icons, clustering, lazy per-taluka villages, lazy `4,121` Anganwadis toggle, choropleth views, coordinate-repair arcs, and deep-linkable side panels |
| `#/indicators` | **Health Indicators** | Plain-English Nanded vs Maharashtra vs India comparisons across 104 NFHS-5/4 indicators, **93 provisional NFHS-6 (2023–24)** shifts (with `#7` insurance conflict flagged), and **74 MH/India 4-round trends (`NFHS-3 → 6`)** |
| `#/facilities` | **Healthcare Infrastructure** | Filterable directory of 508 mapped facilities reconciled vs MoHFW RHS 2022–23, **historical HMIS `FY 2017–18 / 2018–19` OPD/IPD/delivery charts**, and **285 DuckDB-clipped WASH/waste/veterinary/tribal-school context points** |
| `#/diseases` | **Disease & Surveillance** | All 60 verified 2010–2026 IDSP bulletins (`2,020` reported cases, `15` deaths, `411` lab samples tested, `107` positive — strictly separated), dynamic year filters (`2010–2026`), clickable Recharts disease & lab-vs-case charts, PDF `#page=N` links, and map jumps |
| `#/case-studies` | **Flagship Case Study** | 7-chapter interactive editorial story with sticky scroll-spy TOC, live data-crunch funnel, instant inline SVG cartographic plate & Elegaon 3-way homonym visuals, and clickable Recharts visualisers |
| `#/nutrition` | **Anganwadi & Nutrition** | Taluka-level coverage for 4,121 verified ICDS Anganwadis paired with district child nutrition & anaemia indicators |
| `#/education` | **Medical Education** | Healthcare education register separating ownership from affiliation, plus **Dr. S.C. GMC Nanded 2025–26 primary PDFs** (Blood Centre Form 26G licence `2026–31`, 24×7 Citizen Charter, Marathi RTI budget `2210 2481` chart) |
| `#/resources` | **Sources & Resources** | 3-pane master–detail research library covering all **112 sources** (incl. 10 verified PubMed PMIDs) with category bar chart, status filters, caveats, dataset provenance, and direct links |
| `#/about` | **About & Methodology** | Core data-integrity rules, current coverage counts, conflicts, and open research queue |

## Map and geographic layers

The interactive map uses **keyless OpenFreeMap** vector styles (`positron`, `fiord`, `liberty`) with Esri Light/Dark Gray raster fallback — replacing earlier watermarked CARTO tiles with **zero exposed API keys**.

| Layer | Status | Details |
|---|---|---|
| District outline | Live | `nanded-district.geojson` (`LGD 485`, Census `511`, ~10,532 km²) |
| 16 Taluka boundaries | Live | `nanded-talukas.geojson` (`LGD 4095–4110`), clickable & choropleth-ready |
| 1,588 Revenue villages | Live (lazy) | 16 per-taluka GeoJSON chunks (`10–50 kB` gz each) joined with Census 2011 `t_pop2011`, Gram Panchayat names, and `has_event` flags |
| 508 Health facilities | Live | 11 custom SVG icons (`medical_college`, `district_hospital`, `women_hospital`, `sdh`, `chc_rh`, `phc`, `urban_centre`, `subcentre`, `blood_bank`, `directory_hospital`, `other`) + dashed repair arcs |
| 4,121 ICDS Anganwadis | Live (lazy) | Clustered lazy chunk (`83.83 kB` gz) toggled on demand; 48 foreign-district points excluded |
| 25 Polygon-joined IDSP localities | Live | Joined across 24 distinct LGD villages/ULBs; 4 unresolved/Census-only records kept unmapped |

**Geographic hierarchy:** Nanded district, Nanded taluka, Nanded-Waghala City Municipal Corporation (`802737`), revenue villages, Census-only villages, habitations/tandas, and Gram Panchayats remain distinct identifiers and are never silently swapped.

## Data, evidence, and QA highlights

Every dataset follows a controlled lifecycle from discovery to validation:

```mermaid
flowchart TD
    A["Discover official source"] --> B["Register in data/catalog/sources.json"]
    B --> C["Extract verbatim PDF / table / GeoParquet"]
    C --> D["Spatial containment & homonym audit"]
    D --> E{"Evidence verified?"}
    E -- "No / conflicting" --> F["Quarantine or document conflict"]
    E -- "Yes" --> G["Curate with page / coordinate locator"]
    G --> H["Validate catalog, tests & build"]
    H --> I["Publish in Atlas"]
```

### Real-world data-integrity catches preserved in this repo

- **3-way Elegaon disambiguation (`MH/NAN/2025/33/1525`):** matched to Bhokar's `Ilegaon Patti Bhokar` (`544884`, SOI alias `Elegaon`, GP `ELEGAON (P.B.)`) — strictly distinct from Ardhapur's `Yelegaon` (`544664`, which has its own 2023 Dengue event `MH/NAN/2023/42/1484`) and Dharmabad's `Elegaon` (`544967`).
- **Lab positives ≠ cases (`MH/NAN/2026/6/191`, Islapur, Kinwat):** **13 positive Hepatitis A IgM ELISA serum samples** out of 20 tested exceeded the **12 reported clinical cases** — textbook proof that lab counts must never be summed with cases.
- **Official IDSP bulletin error excluded (`MH/NAN/2025/27/1208`):** mis-labeled `Maharashtra / Nanded` in Week 27, 2025 (p. 13), while the narrative describes *Village Nemach, PHC Jaitpur, District Shahdol (MP)*.
- **Source typos & contradictions kept verbatim:** `MH/KAJ/2022/50/995` (Shimpala, Biloli, `121` Salmonella ADD cases), `MH/NAN/2023/45/1631` (Manatha, Hadgaon: conflicting `0/6` negative vs positive-death note), and GMC Nanded's `~750 vs ~1,080` bed disclosure discrepancy.
- **Coordinate cross-repairs (`116` fixed, `85` quarantined):** includes `PHC Moghali` (repaired from Hingoli via Bharatmaps), `RH Umari` (`NIN-20673`, repaired via OpenStreetMap node `7225067235`), `NIN-166627 Chikhali bk` (repaired ~27 km north from Dayal Dhanora to `544299 Chikhli Bk` via LivingAtlas + BharatMaps), `NIN-105162 PHC Umaribazar` (repaired ~84.7 km via OSM node `7229312432`), `NDMC Hyderbagh` / `Jangamwadi` / `Sangavi` / `Arabgalli` and `Shahapur SC` (repaired via LivingAtlas). `28` of the `85` quarantined rows are non-Nanded border districts inside the bounding box.
- **5 inverted NFHS-5 polarities fixed:** protective/care-seeking indicators `#34` (neonatal tetanus), `#62` (ORS), `#63` (zinc), `#64` (diarrhoea care-seeking), and `#66` (fever/ARI care-seeking) corrected to `higher_better`.
- **NFHS-6 (2023–24) status verified:** official IIPS release write-up confirms fieldwork ran May 2023–December 2024 and the **Maharashtra District Fact Sheet Compendium was released on 21 August 2026** behind guest login at `nfhsiips.in/nfhsuser/publication.php` (no login bypass performed).

### Core evidence rules

- **Missing is never zero** (unreported beds, lab results, and `<25`-case suppressed NFHS-5 rows stay `null` or `—`).
- **Survey estimates are district-wide** (NFHS-5 values are never distributed onto talukas or villages).
- **Episodes ≠ prevalence** (IDSP outbreak notifications are never framed as annual incidence).
- **Ownership ≠ affiliation** (university affiliation never implies government ownership).
- **Zero patient-level data** across the entire repository.

## Project structure

| Path | Purpose |
|---|---|
| `src/pages/` | 10 editorial pages (`HomePage`, `MapPage`, `IndicatorsPage`, `FacilitiesPage`, `DiseasesPage`, `CaseStudiesPage`, `NutritionPage`, `EducationPage`, `ResourcesPage`, `AboutPage`) |
| `src/components/` | `AtlasMap`, `DistrictPointCloud`, `StoryMap`, `FacilityIcon`, `SiteHeader`, `MotionPrimitives` |
| `src/lib/` | Typed data loaders, lazy village & Anganwadi importers, search, analytics, SVG icon generator, router |
| `src/__tests__/` | 10 Vitest suites (`34` assertions) covering geography, villages, facilities, icons, Anganwadis, NFHS-5/6, RHS 2022–23, HMIS, GMC RTI, support layers, IDSP, router & CSS |
| `data/catalog/` | Machine-readable `sources.json` (`112` entries) & `datasets.json` (`23` entries) |
| `data/curated/` | Reconciled geography, facilities, GMC 2025–26 RTI/licence, 60 IDSP events (2010–2026), NFHS-5 & provisional NFHS-6 indicators, HMIS 2017–19 activity, RHS 2022–23 benchmarks, 285 support/context points, Anganwadis, and education register |
| `data/reports/` | `village-reconciliation.json`, `facility-reconciliation.json`, `anganwadi-exclusion-audit.json` |
| `scripts/validate_data_catalog.py` | Automated catalog, geometry, coordinate-extent, and invariant validator |
| `docs/` | Architecture, data model, map guide, source discovery, and milestone reports (`milestone-8`, `milestone-9`) |

## Run and verify locally

```bash
git clone https://github.com/mivishvajeet/Nanded-Health.git
cd Nanded-Health
npm install
npm run dev
```

Full quality gate:

```bash
npm run typecheck
npm test
npm run build
python3 scripts/validate_data_catalog.py
```

Latest verified output on `feat/nfhs6-gmc2026-wash-and-pubmed`:
- `tsc -b --pretty`: **0 errors**
- `vitest run`: **10/10 test files, 34/34 tests passed**
- `vite build`: **passed** (16 lazy taluka chunks + lazy `83.83 kB` gz Anganwadi chunk)
- `validate_data_catalog.py`: **`112 sources, 23 datasets, 60 curated event records, 19 geography layers, 508 mapped facilities, 4121 Anganwadis, 104 NFHS-5 indicators, 93 NFHS-6 provisional, 54 HMIS rows, 285 support/context points`**

## Roadmap

- [x] Fix MapLibre rendering, keyless OpenFreeMap basemap & 11 custom SVG facility icons
- [x] Verified Nanded district, 16 talukas, and 1,588 reconciled lazy-loaded revenue villages
- [x] Cross-repaired 508 health facilities (`116` repaired, `85` quarantined) + Census 2011 exact totals
- [x] MoHFW RHS 2022–23 primary tables transcribed from PDF images (Nanded counts p. 104; 9 MH HR cadres, beds, toilets, AYUSH & coverage pp. 131–189)
- [x] 4,121 verified ICDS Anganwadis (lazy map layer + 48-row exclusion audit)
- [x] 104 NFHS-5/4 indicators with Maharashtra & India benchmarks (+ 5 polarity bug fixes)
- [x] 60 verified IDSP outbreak bulletins spanning 2010–2026 (`817` of `820` PDFs scanned — `99.6%`)
- [x] 10-page editorial atlas, archival landing page, 7-chapter case study & 3-pane resources library
- [x] Automated validation & 30-test Vitest suite
- [x] Batch 1 expansion: provisional NFHS-6 (`93` Nanded rows + `74` MH/India 4-round series), GMC Nanded 2025–26 PDFs (Form 26G Blood Centre licence `2026–31` & Marathi RTI budget `2210 2481`), historical HMIS `FY 2017–19` (`54` indicators), `285` DuckDB-clipped WASH/waste/veterinary/tribal-school points, and `10` PubMed PMIDs (see `docs/milestone-12-nfhs6-gmc2026-hmis-and-wash.md`)
- [ ] Primary IIPS NFHS-6 & NFHS-5 PDF spot-check (guest login on `nfhsiips.in`) + GMC Nanded `~750 vs ~1,080` bed count primary confirmation
- [ ] Retry 3 unreachable pre-2021 IDSP PDFs (2009/2020)
- [ ] Verify campus coordinate for Government Ayurved College Nanded & remaining 57 Nanded quarantined facility rows
- [ ] Ingest current `2024–26` monthly HMIS OPD/IPD/delivery tables, SHSRC reports, NWCMC PDFs, and verified Marathi press reports
- [ ] Diff against `Nanded-Health-Research.zip` (when supplied)
- [x] GitHub Pages deployment workflow added (`.github/workflows/deploy.yml`, `VITE_BASE_PATH` in `vite.config.ts`) — enable **Settings → Pages → GitHub Actions** on GitHub to go live

## Contributing

Every contributed dataset must include its publisher, original URL, edition, reporting period, geography grain, units, reuse terms, and exact page/row locator. Do **not** submit patient-level data, guessed coordinates, placeholder zeros, or unlicensed files.

---

<div align="center">

**Evidence before inference. नोंदींवर आधारित माहिती.**

</div>
