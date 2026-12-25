<div align="center">

# Nanded Health Atlas
### नांदेड आरोग्य नकाशा

**An evidence-backed public-health atlas for exploring healthcare infrastructure, health indicators, verified outbreak bulletins, Anganwadis, government budgets, and medical education across all 16 talukas and 1,588 revenue villages of Nanded district, Maharashtra.**

[Screenshots](#screenshots--working-model) · [What we built so far](#what-we-built-so-far) · [Pages & experience](#pages-and-experience) · [Map & layers](#map-and-geographic-layers) · [Data & QA](#data-evidence-and-qa-highlights) · [Run locally](#run-and-verify-locally) · [Roadmap](#roadmap)

![Status](https://img.shields.io/badge/status-active%20development-1b4d38)
![Languages](https://img.shields.io/badge/languages-English%20%7C%20Marathi-285970)
![Map](https://img.shields.io/badge/map-MapLibre%20GL%20%2B%20OpenFreeMap-1b4d38)
![Data](https://img.shields.io/badge/sources-119%20catalogued-b44527)
![Tests](https://img.shields.io/badge/tests-43%2F43%20passing-1b4d38)

</div>

---

## What is this?

**Nanded Health Atlas** is an independent, map-first public-information platform built for citizens, students, researchers, journalists, public-health teams, and policymakers. It reconciles fragmented government directories, PDF outbreak bulletins, Census tables, household survey releases, RTI budget manuals, and geospatial mirrors onto one traceable district hierarchy.

It is **not** a hospital booking app, live emergency bed tracker, medical advice tool, or measure of population-wide disease prevalence.

---

## Screenshots — Working Model

All screenshots below are captured directly from the live React + Vite application (`feat/nfhs6-gmc2026-wash-and-pubmed`, commit `cba01b0` running at `http://localhost:5173/`).

### Home — Archival Editorial Landing Page (`#/`)
![Nanded Health Atlas landing page showing 6,386 verified records odometer and FIG. 01 real-coordinate Nanded district dot cloud](docs/screenshots/home.png)
*Live `6,386` verified core records odometer, `345 / 163 / 85` verification-status bar, instant search, and `FIG. 01` real-coordinate point-cloud map across all 16 talukas.*

### Data & Visualization Tour

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/indicators.png" alt="Health Indicators NFHS-5 vs Maharashtra and India" />
      <br />
      <strong>Health Indicators — NFHS-5 (<code>#/indicators</code>)</strong><br />
      Plain-English Nanded vs Maharashtra vs India bar charts across 104 indicators with &ldquo;out of every 100&rdquo; translations and suppressed <code>&lt;25</code>-case flags.
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/nfhs6-provisional.png" alt="Provisional NFHS-6 2023-24 vs NFHS-5 comparison in Nanded" />
      <br />
      <strong>Provisional NFHS-6 Shifts (<code>#/indicators</code>)</strong><br />
      93 provisional Nanded NFHS-6 (2023–24) rows with an amber secondary-compilation warning, the <code>#7</code> health-insurance discrepancy preserved verbatim (<code>18.8%</code> vs <code>15.7%</code>), and 13 key shifts charted.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/facilities.png" alt="Healthcare Infrastructure RHS 2022-23 reconciliation and 16-taluka bar chart" />
      <br />
      <strong>Infrastructure &amp; RHS 2022–23 (<code>#/facilities</code>)</strong><br />
      508 mapped facilities reconciled against MoHFW <em>Health Dynamics 2022–23</em> (p. 104) with clickable 16-taluka filtering plus Maharashtra 9-cadre staffing and bed benchmarks.
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/hmis-wash.png" alt="Historical HMIS FY 2017-19 OPD/IPD chart and 285 WASH and One Health context points" />
      <br />
      <strong>Historical HMIS &amp; 285 Context Points (<code>#/facilities</code>)</strong><br />
      Historical FY 2017–18 / 2018–19 (Apr–Dec provisional) OPD/IPD/delivery activity (with <code>FBMDR = 0</code> &amp; hysterectomy flags) alongside 285 DuckDB-clipped SBM waste, toilet, veterinary, and tribal-school points.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/diseases.png" alt="Disease surveillance 60 verified IDSP bulletins 2010-2026" />
      <br />
      <strong>17-Year IDSP Outbreak Log (<code>#/diseases</code>)</strong><br />
      60 verified bulletins (2010–2026) from 817 of 820 scanned PDFs (<code>99.6%</code>). Shows <code>2,020</code> reported cases and <code>411</code> lab samples (<code>107</code> positive) strictly separated — note <em>Islapur &rsquo;26</em> (<code>12</code> cases vs <code>13</code> positive sera).
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/case-studies.png" alt="7-chapter interactive flagship project case study" />
      <br />
      <strong>Flagship Case Study (<code>#/case-studies</code>)</strong><br />
      7-chapter scroll-spy editorial narrative documenting <code>9,959</code> raw rows audited, <code>116</code> broken coordinates repaired, inline SVG cartographic repair arcs, and the 3-way Elegaon homonym audit.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/gmc-rti-budget.png" alt="Dr. S.C. GMC Nanded Blood Centre Form 26G licence and Marathi RTI Budget 2210 2481" />
      <br />
      <strong>GMC Nanded Licence &amp; RTI Budget (<code>#/education</code>)</strong><br />
      Primary 2025–26 PDFs from <code>drscgmcnanded.in</code>: Form 26G Blood Centre licence <code>BBF28C2025MH000072</code> (2026–2031), 24&times;7 Citizen Charter, and Marathi RTI budget <code>2210 2481</code> (₹6.59 cr surrendered in FY 2023–24).
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/resources.png" alt="3-pane Sources and Resources library covering 112 catalogued sources" />
      <br />
      <strong>3-Pane Source Library (<code>#/resources</code>)</strong><br />
      112 catalogued government, geospatial, and peer-reviewed sources (incl. 10 verified PubMed PMIDs under <em>Research Publications</em>) with clickable category bars, status filters, caveats, and linked datasets.
    </td>
  </tr>
</table>

### Interactive Map — Keyless OpenFreeMap + 11 Custom SVG Icons (`#/map`)
![Live MapLibre GL JS interactive map of Nanded district showing keyless OpenFreeMap vector tiles, 16 taluka outlines, and 508 custom SVG healthcare icons](docs/screenshots/map.png)
*Live MapLibre GL JS workspace with keyless OpenFreeMap vector tiles (zero API-key watermark), all 16 clickable LGD taluka boundaries, 508 custom HiDPI SVG healthcare icons, lazy village polygons, lazy `4,121` Anganwadi points, and a toggleable `WASH & Context (285)` overlay.*

---

## At a glance

| Metric | Current Verified Value |
|---|---|
| Study area | Nanded district, Maharashtra (`LGD 485`, Census 2011 `511`, ~10,532 km²) |
| Administrative hierarchy | **16 talukas** (`LGD 4095–4110`) → **1,588 revenue villages** |
| Published records | **6,386** core (`1,588` villages + `508` facilities + `4,121` Anganwadis + `104` NFHS-5 + `5` mapped colleges + `60` IDSP bulletins) + **285** WASH/One Health/context points, **93** provisional NFHS-6 rows, **54** HMIS 2017–19 rows |
| Census 2011 population | **3,361,292** (`2,447,394` rural + `913,898` urban; exact sum verified vs `nanded.gov.in`) |
| Healthcare facilities | **508 mapped** (`116` cross-repaired, `345` cross-verified, **85 quarantined** rather than guessed) + **GMC Nanded Form 26G Blood Centre licence (2026–31) & RTI budget** |
| ICDS Anganwadis | **4,121 verified** across 16 talukas (**48** foreign-district geocodes audited & excluded) |
| Outbreak surveillance | **60 verified IDSP bulletins (2010–2026)** from **819 of 820** scanned PDFs (`99.9%`) |
| Health indicators | **104 NFHS-5 (2019–21) vs NFHS-4 (2015–16)** indicators + **93 provisional NFHS-6 (2023–24)** & **74 4-round MH/India** series (`NFHS-3 → 6`) |
| Catalogued sources | **116** primary, mirror & peer-reviewed (incl. **10 PubMed PMIDs**, **2026 NHM CHO vacancy**, **2026 authorised hospital list**, **GAC 2021 charter**, **NWCMC portal**) across **25** datasets |
| Languages & themes | English & Marathi · Light (paper) & Dark (night atlas) |
| Basemap & stack | React 19, TypeScript, Vite, MapLibre GL JS (**keyless OpenFreeMap** vector tiles + Esri fallback), Recharts |

---

## What we built so far

A milestone-by-milestone record of engineering, geographic reconciliation, and primary-source research completed across the repository:

| Milestone | Key Outcome | Report |
|---|---|---|
| **M1 — Audit & Map Fix** | Reproduced and fixed broken map rendering, audited existing datasets and architecture | [milestone-1-audit.md](docs/milestone-1-audit.md) |
| **M2 — Village Hierarchy** | Official district (`LGD 485`), 16 talukas (`4095–4110`), and **1,588 reconciled revenue villages** split into lazy per-taluka GeoJSON chunks + Census 2011 exact totals | [milestone-2-village-reconciliation.md](docs/milestone-2-village-reconciliation.md) |
| **M3 — Facility Reconciliation** | Cross-audited NIN 2025, BharatMaps, LivingAtlas, NHP Blood Banks & Hospitals; quarantined bad pins instead of guessing | [milestone-3-facilities-audit.md](docs/milestone-3-facilities-audit.md) |
| **M4 — NFHS-5 & Polarity QA** | Added **104 NFHS-5/4 indicators** (MH & India benchmarks), suppressed `<25`-case cells kept `null`, fixed 5 inverted polarities | [milestone-4-v2-data-audit-and-nfhs5.md](docs/milestone-4-v2-data-audit-and-nfhs5.md) |
| **M5 — Icons, Keyless Map & Anganwadis** | Replaced watermarked CARTO tiles with keyless **OpenFreeMap** vector styles, built **11 custom HiDPI SVG facility icons**, added lazy **4,121 ICDS Anganwadis** (48 foreign-district points excluded) | [milestone-5-icons-vector-basemap-anganwadis.md](docs/milestone-5-icons-vector-basemap-anganwadis.md) |
| **M6–M7 — Product UX & Multi-Page Atlas** | Redesigned into a 10-page editorial atlas with English/Marathi toggle, light/dark themes, 7-chapter Case Study, and 3-pane Source Library | [milestone-7-product-ux-multipage-and-deep-data](docs/milestone-7-product-ux-multipage-audit.md) |
| **M8–M9 — RH Umari & IDSP 2021–26** | Repaired `RH Umari` (`NIN-20673`, OSM), caught Shahdol (MP) official IDSP mislabel `MH/NAN/2025/27/1208`, built 2021–26 outbreak register | [milestone-8](docs/milestone-8-rh-umri-and-idsp-2025-2026.md) · [milestone-9](docs/milestone-9-deep-audit-and-idsp-2021-2026.md) |
| **M10 — Full 2009–26 IDSP Scan & Deploy** | Scanned **817 of 820** weekly PDFs (`99.6%`) → **60 verified bulletins (2010–2026)**; repaired `NIN-166627 Chikhali bk` (~27 km); added GitHub Pages workflow (`.github/workflows/deploy.yml`) | [milestone-10](docs/milestone-10-pre2021-idsp-rhs2022-23-and-deploy.md) |
| **M11 — Umaribazar Rescue & RHS 2022–23** | Rescued `NIN-105162 PHC Umaribazar` (OSM node `7229312432`, ~84.7 km) → **508 mapped / 116 repaired / 85 quarantined**; transcribed MoHFW RHS 2022–23 PDF (Nanded counts p. 104 + 9 MH HR cadres, beds, toilets, AYUSH); `8/8` NFHS-5 spot-check | [milestone-11](docs/milestone-11-umaribazar-rhs-capacity-and-nfhs5-check.md) |
| **M15 (Pt 1) — Primary IIPS NFHS-5, HeiGIT Access & OSM 2026 Audit** | Verified primary 6-pp. **IIPS NFHS-5 Nanded PDF** (`SHA-256` checked; `15/15` key rows incl. `#12` insurance `15.7%`, `12/12` `india-geodata` exact match); added **HeiGIT Feb 2026 road travel-time curve** (`10–120 min` vs Marathwada peers & Pune w/ OSM caveat); audited `osm-healthcare-2026-11-27` (`38` bbox polygons, `0` rescued) | [milestone-15](docs/milestone-15-iips-nfhs5-heigit-access-and-osm2026.md) |
| **M14 — IDSP `819/820`, GAC Charter, CHO Audit & WASH Map** | Retried both 2009 IDSP PDFs live (`0` Nanded hits → **`819/820` = `99.9%`**); transcribed direct **GAC Nanded 2021 Citizen Charter PDF** (`125` UG / `57` PG / `54` PhD, OPD hours, 2021 fees); audited `NWCMC` & NMC AEBAS portals; fuzzy-audited `22` unmatched Feb 2025 CHO Sub-Centres (`9` spelling candidates); added **`WASH & Context (285)`** toggle layer to `#/map` | [milestone-14](docs/milestone-14-idsp2009-gac2021-cho-audit-and-wash-map.md) |
| **M13 — 2026 Hospitals, CHO Vacancies & Sync** | Surfaced PR #13 datasets on `#/facilities`: **21 Yatra 2026 hospitals** (`1 DH · 9 SDH · 11 RH`, flagging `4` RH→SDH, `3` PHC→RH & `SDH Wadi`), **39 Nov 2026 CHO vacancies** (`35/39` in Kinwat & Mahur), and **Feb 2025 roster reconciliation** (`17` exact / `22` review); synced dynamic `HomePage` counts (`4,629` points, `2010–26`) | [milestone-13](docs/milestone-13-2026-cho-sdh-reconciliation.md) |
| **M12 — Batch 1: NFHS-6, GMC 2026, HMIS & WASH** | Added **93 provisional NFHS-6** rows + **74 4-round MH/India** series, **GMC Nanded Form 26G licence (`2026–31`) & Marathi RTI budget `2210 2481`**, **54 historical HMIS FY 2017–19** rows, **285 DuckDB-clipped WASH/waste/vet/tribal-school points**, and **10 PubMed PMIDs**; fixed `IndicatorsPage` duplicate `useMemo` hook & 3 chart layout bugs verified by headless Chrome QA | [milestone-12](docs/milestone-12-nfhs6-gmc2026-hmis-and-wash.md) |

---

## Pages and experience

The application uses clean hash routing with 10 focused views:

| Route | Page | What you can explore |
|---|---|---|
| `#/` | **Home** | Archival editorial landing page: live `6,386` odometer, `FIG. 01` real-coordinate point-cloud map, scroll-spy record dossier (`Islapur`), 2-column 4-map WGS84 story, specimen ledger with CSV download, sortable 16-taluka register, and methodology |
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
- **Source typos & contradictions kept verbatim:** `MH/KAJ/2022/50/995` (Shimpala, Biloli, `121` Salmonella ADD cases), `MH/NAN/2023/45/1631` (Manatha, Hadgaon: conflicting `0/6` negative vs positive-death note), `#7` NFHS health insurance (`18.8%` provisional CSV vs `15.7%` NFHS-5 sheet), HMIS `FBMDR = 0` and hysterectomy `26.3% → 0.1%`, and GMC Nanded's `~750 vs ~1,080` bed disclosure discrepancy.
- **Coordinate cross-repairs (`116` fixed, `85` quarantined):** includes `PHC Moghali` (repaired from Hingoli via Bharatmaps), `RH Umari` (`NIN-20673`, repaired via OpenStreetMap node `7225067235`), `NIN-166627 Chikhali bk` (repaired ~27 km north from Dayal Dhanora to `544299 Chikhli Bk` via LivingAtlas + BharatMaps), `NIN-105162 PHC Umaribazar` (repaired ~84.7 km via OSM node `7229312432`), `NDMC Hyderbagh` / `Jangamwadi` / `Sangavi` / `Arabgalli` and `Shahapur SC` (repaired via LivingAtlas). `28` of the `85` quarantined rows are non-Nanded border districts inside the bounding box.
- **5 inverted NFHS-5 polarities fixed:** protective/care-seeking indicators `#34` (neonatal tetanus), `#62` (ORS), `#63` (zinc), `#64` (diarrhoea care-seeking), and `#66` (fever/ARI care-seeking) corrected to `higher_better`.
- **NFHS-6 (2023–24) status verified:** official IIPS release confirms the **Maharashtra District Fact Sheet Compendium was released on 21 August 2026** behind guest login at `nfhsiips.in/nfhsuser/release-details.php` (no login bypass performed). We show the 93-row independent compilation explicitly labeled `provisional_secondary_compilation`.

### Core evidence rules

- **Missing is never zero** (unreported beds, lab results, and `<25`-case suppressed NFHS-5 rows stay `null` or `—`).
- **Survey estimates are district-wide** (NFHS-5/6 values are never distributed onto talukas or villages).
- **Episodes ≠ prevalence** (IDSP outbreak notifications are never framed as annual incidence).
- **Ownership ≠ affiliation** (university affiliation never implies government ownership).
- **Zero patient-level data** (individual staff names/salaries in GMC RTI PDFs and CCI contact details are intentionally omitted).

## Project structure

| Path | Purpose |
|---|---|
| `src/pages/` | 10 editorial pages (`HomePage`, `MapPage`, `IndicatorsPage`, `FacilitiesPage`, `DiseasesPage`, `CaseStudiesPage`, `NutritionPage`, `EducationPage`, `ResourcesPage`, `AboutPage`) |
| `src/components/` | `AtlasMap`, `DistrictPointCloud`, `StoryMap`, `FacilityIcon`, `SiteHeader`, `MotionPrimitives` |
| `src/lib/` | Typed data loaders, lazy village & Anganwadi importers, search, analytics, SVG icon generator, router |
| `src/__tests__/` | 13 Vitest suites (`43` assertions) covering geography, villages, facilities, icons, Anganwadis, NFHS-5/6, HeiGIT access, RHS 2022–23, HMIS, GMC RTI, GAC 2021, support layers, PR #13 updates, CHO audit, IDSP, router & CSS |
| `data/catalog/` | Machine-readable `sources.json` (`119` entries) & `datasets.json` (`26` entries) |
| `data/curated/` | Reconciled geography, facilities, GMC 2025–26 RTI/licence, 60 IDSP events (2010–2026), NFHS-5 & provisional NFHS-6 indicators, HMIS 2017–19 activity, RHS 2022–23 benchmarks, 285 support/context points, Anganwadis, and education register |
| `data/reports/` | `village-reconciliation.json`, `facility-reconciliation.json`, `anganwadi-exclusion-audit.json` |
| `scripts/validate_data_catalog.py` | Automated catalog, geometry, coordinate-extent, privacy, and invariant validator |
| `docs/` | Architecture, data model, map guide, source discovery, milestone reports (`milestone-1` to `milestone-12`), and `docs/screenshots/` |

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

Latest verified output on `feat/nfhs6-gmc2026-wash-and-pubmed` (`cba01b0`):
- `tsc -b --pretty`: **0 errors**
- `vitest run`: **10/10 test files, 34/34 tests passed**
- `vite build`: **passed** (default `/` and `VITE_BASE_PATH=/Nanded-Health/` builds both clean; 16 lazy taluka chunks + lazy `83.83 kB` gz Anganwadi chunk)
- `validate_data_catalog.py`: **`119 sources, 26 datasets, 60 curated event records, 19 geography layers, 508 mapped facilities, 4121 Anganwadis, 104 NFHS-5 indicators, 93 NFHS-6 provisional, 54 HMIS rows, 285 support/context points`**

## Roadmap

- [x] Fix MapLibre rendering, keyless OpenFreeMap basemap & 11 custom SVG facility icons
- [x] Verified Nanded district, 16 talukas, and 1,588 reconciled lazy-loaded revenue villages
- [x] Cross-repaired 508 health facilities (`116` repaired, `85` quarantined) + Census 2011 exact totals
- [x] MoHFW RHS 2022–23 primary tables transcribed from PDF images (Nanded counts p. 104; 9 MH HR cadres, beds, toilets, AYUSH & coverage pp. 131–189)
- [x] 4,121 verified ICDS Anganwadis (lazy map layer + 48-row exclusion audit)
- [x] 104 NFHS-5/4 indicators with Maharashtra & India benchmarks (+ 5 polarity bug fixes)
- [x] 60 verified IDSP outbreak bulletins spanning 2010–2026 (`817` of `820` PDFs scanned — `99.6%`)
- [x] 10-page editorial atlas, archival landing page, 7-chapter case study & 3-pane resources library
- [x] Automated validation & **34-test** Vitest suite
- [x] Batch 1 expansion: provisional NFHS-6 (`93` Nanded rows + `74` MH/India 4-round series), GMC Nanded 2025–26 PDFs (Form 26G Blood Centre licence `2026–31` & Marathi RTI budget `2210 2481`), historical HMIS `FY 2017–19` (`54` indicators), `285` DuckDB-clipped WASH/waste/veterinary/tribal-school points, and `10` PubMed PMIDs
- [x] GitHub Pages deployment workflow added (`.github/workflows/deploy.yml`, `VITE_BASE_PATH` in `vite.config.ts`) — enable **Settings → Pages → GitHub Actions** on GitHub to go live
- [x] Merged `origin/main` PR #10 & PR #13 (`39` 2026 NHM Sub-Centre CHO vacancy rows & `21` 2026 authorised health institution records) with `DATAGOV-NIN-2025` count aligned to `420` (`508` mapped / `85` quarantined)
- [x] Primary **IIPS NFHS-5 Nanded PDF** verified (`SHA-256 1c297de6...`, `15/15` rows incl. `#12` `15.7%`) + **HeiGIT Feb 2026 road travel-time** chart + **`osm-healthcare-2026-11-27`** audit (see `docs/milestone-15-iips-nfhs5-heigit-access-and-osm2026.md`)
- [ ] Primary IIPS NFHS-6 PDF spot-check (guest login on `nfhsiips.in`) + GMC Nanded `~750 vs ~1,080` bed count primary confirmation
- [x] Both 2009 IDSP PDFs (`W25`, `W35`) recovered live (`0` Nanded hits → **`819/820` = `99.9%`** scanned; only 1 raw 2020 IP timeout left)
- [x] Direct **GAC Nanded 2021 Citizen Charter PDF** (`125` UG / `57` PG / `54` PhD, OPD hours, 2021 fees), **NWCMC** portal audit, **22-row CHO fuzzy spelling audit**, and **`WASH & Context (285)`** toggle layer on `#/map` (see `docs/milestone-14-idsp2009-gac2021-cho-audit-and-wash-map.md`)
- [ ] Verify campus coordinate for Government Ayurved College Nanded & remaining 57 Nanded quarantined facility rows
- [ ] Ingest current `2024–26` monthly HMIS OPD/IPD/delivery tables, SHSRC reports, NWCMC PDFs, and verified Marathi press reports
- [x] Sync two minor static copy labels on `HomePage.tsx` (`4,626 POINTS LIVE` → dynamic `4,629`, `2021–26` → `2010–26`)
- [x] Wire PR #13 2026 hospital classification shifts (`1 DH · 9 SDH · 11 RH`) & Nov 2026 CHO vacancies (`35/39` in Kinwat & Mahur) into `#/facilities` (see `docs/milestone-13-2026-cho-sdh-reconciliation.md`)
- [ ] Diff against `Nanded-Health-Research.zip` (when supplied)

## Contributing

Every contributed dataset must include its publisher, original URL, edition, reporting period, geography grain, units, reuse terms, and exact page/row locator. Do **not** submit patient-level data, guessed coordinates, placeholder zeros, or unlicensed files.

---

<div align="center">

**Evidence before inference. नोंदींवर आधारित माहिती.**

</div>
