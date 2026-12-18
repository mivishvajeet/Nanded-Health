<div align="center">

# Nanded Healthcare Atlas
### नांदेड आरोग्य नकाशा

**A source-traceable public-health atlas for Nanded district, Maharashtra.**

Explore the district map shell, inspect curated public records, and understand what each number can—and cannot—tell you.

[Project overview](#overview) · [Interactive experience](#interactive-experience) · [Data snapshot](#data-snapshot) · [Architecture](#architecture) · [Roadmap](#roadmap) · [Run locally](#run-locally)

![Status](https://img.shields.io/badge/status-research%20%26%20development-orange)
![Stack](https://img.shields.io/badge/React-19-149eca)
![Map](https://img.shields.io/badge/MapLibre-GL%20JS-396b55)
![Data](https://img.shields.io/badge/data-source--traceable-647b65)
![Languages](https://img.shields.io/badge/languages-English%20%7C%20Marathi-blue)

</div>

---

## Overview

Nanded Healthcare Atlas is a map-first public information project bringing together government health-facility records, disease-event bulletins, hospital activity and public-health datasets that are otherwise scattered across reports, PDFs and government portals.

It is intended for residents, researchers, journalists, public-health teams and planners who need to explore the district and trace information back to its source.

**The central design principle is evidence before inference.** A record is not automatically a current service, a reported event is not disease prevalence, and an empty map is not proof that a service or health issue does not exist.

This is a research and public-information project—not a medical advice, emergency dispatch, appointment or live bed-availability service.

## Project at a glance

| Dimension | Current scope |
|---|---|
| Geography | Nanded district, Maharashtra, India |
| Administrative index | 16 talukas |
| Languages | English and Marathi interface foundation |
| Frontend | React 19, TypeScript, Vite |
| Map engine | MapLibre GL JS 5 |
| Basemap | OpenStreetMap raster tiles |
| UI icons | Lucide React |
| Data format | Curated JSON + source/dataset catalogs |
| Validation | Python data-catalog validator; TypeScript/Vite build and Vitest scripts |
| Current map data | Orientation basemap only; verified boundary/facility overlays are not yet published |

## Interactive experience

The current application is an interactive **map shell with three research views**. It is not yet a fully populated operational GIS.

### Implemented in the frontend

- **Map navigation:** MapLibre map canvas with pan, zoom and navigation controls.
- **Taluka index:** searchable/filterable list of the 16 Nanded talukas.
- **Three views:** Find care, Explore disease records and Hospital activity.
- **Record panel:** selected taluka/locality context and evidence/coverage notes.
- **Bilingual foundation:** English/Marathi interface toggle.
- **Responsive layout:** navigation rail, map stage and detail panel.
- **OpenStreetMap attribution:** displayed with the basemap.

### Current interaction limits

- The taluka index filters and selects the list context; it does not yet load official taluka polygons or perform a verified geometry zoom.
- The disease view contains a curated Elegaon example, not a complete disease surveillance dashboard.
- The hospital activity view is currently a coverage/availability placeholder; it does not yet render HMIS charts or hospital KPIs.
- Facility markers, village polygons, ward boundaries, choropleths and data-driven map filters are not yet connected.
- The map currently uses an OSM orientation basemap. It must not be interpreted as an official administrative boundary map.

### Planned map experience

| Layer / interaction | Intended behaviour | Publication gate |
|---|---|---|
| District and taluka boundaries | Select administrative geography and zoom to extent | Official geometry, stable IDs, CRS and topology checks |
| Revenue villages | Search village names, inspect boundary and linked records | Row-level reconciliation against official village master |
| Health facilities | Filter by facility type and management authority; open evidence panel | Confirmed identity, address and coordinate evidence |
| Disease events | Filter by disease, date and report; distinguish event locality from treatment/testing sites | Bulletin locator and defensible geography join |
| Hospital activity | Compare facility indicators over compatible periods | Definition, unit, reporting period and completeness |
| Data coverage | Show available, missing, suppressed and unverified information | Explicit denominator and missingness rules |

The full spatial and interaction specification is in [docs/map-guide.md](docs/map-guide.md).

## Data snapshot

The following figures describe the **curated repository records and the dated official aggregates currently documented**. They are not counts of verified, currently operating facilities.

### Curated facility records

| Register | Records | What the records represent |
|---|---:|---|
| PHC legacy register | 65 candidates | Historical named PHC list; source list is incomplete and not a current directory |
| RH / CHC / SDH register | 10 candidates | Named subset from historical and administrative sources |
| Sub-Centre register | 67 locations | Named approved CHO-post locations from a 2025 NHM roster |
| Sub-Centre roster attributes | 39 rows | Separate 2025 administrative attributes; not a facility inspection |
| Urban health register | 4 candidates | Three UPHC names and one UCHC candidate from audit/municipal evidence |

**Important:** These registers are intentionally separate because their source periods, evidence types and levels of certainty differ. Do not sum them into a unique active-facility total: identities may overlap, categories may differ and current operation is not established.

### District-level context (dated official snapshot)

MoHFW *Health Dynamics of India 2022–23* reports the following Nanded district counts as of **31 March 2023**:

| Facility category | Reported count |
|---|---:|
| Rural Sub-Centres | 377 |
| Rural PHCs | 68 |
| Urban PHCs | 16 |
| Rural CHCs | 14 |
| Urban CHCs | 1 |
| Sub-Divisional Hospitals | 4 |
| District Hospitals | 1 |
| Medical Colleges | 1 |

These are district aggregate counts for that reporting date. They are not a named directory and do not prove that a particular facility is open today. The 67 named Sub-Centre locations are a partial roster, not a breakdown of all 377 centres.

### Curated disease-event example

**Elegaon chikungunya · Bhokar taluka · IDSP Week 33, 2025**

| Measure | Bulletin value |
|---|---:|
| Reported cases | 10 |
| Reported deaths | 0 |
| Laboratory samples tested | 6 |
| Samples positive | 6 |

The bulletin names PHC Moghali as the treatment location and GMC Nanded as the laboratory testing location. The six positive samples are laboratory results—not six additional cases. The event locality has not yet been joined to a verified village boundary ID, and no facility coordinates are asserted.

[Read the original IDSP bulletin, PDF page 25](https://idsp.mohfw.gov.in/WriteReadData/l892s/59012980081759128805.pdf#page=25).

### Data snapshot diagram

```mermaid
pie showData
    title Curated facility-register rows (separate register counts; not unique active facilities)
    "PHC candidates" : 65
    "RH / CHC / SDH candidates" : 10
    "Sub-Centre named locations" : 67
    "CHO roster attribute rows" : 39
    "Urban facility candidates" : 4
```

The chart visualizes the number of rows in each register only. The categories are not mutually exclusive facility populations and must not be interpreted as a district-wide service coverage distribution.

## Architecture

### Current repository architecture

```mermaid
flowchart TB
    subgraph Client["Browser application"]
      UI["React 19 + TypeScript"]
      VIEWS["Care · Disease · Hospital views"]
      MAP["MapLibre GL JS"]
      BASE["OpenStreetMap raster basemap"]
      PANEL["Taluka index · Detail panel · EN/MR toggle"]
      UI --> VIEWS
      UI --> MAP
      UI --> PANEL
      MAP --> BASE
    end

    subgraph Repo["Repository data layer"]
      CATALOG["Source catalog"]
      DATASETS["Dataset catalog"]
      CURATED["Curated JSON records"]
      DOCS["Audit notes · Data model · Map guide"]
      VALIDATE["Python catalog validator"]
      CATALOG --> VALIDATE
      DATASETS --> VALIDATE
      CURATED --> VALIDATE
    end

    Repo -. "reviewed data integration is being built" .-> Client
```

**Current implementation:** React/Vite renders the application shell; MapLibre renders the OSM basemap; source catalogs and curated JSON records are maintained in the repository. The facility and event registers are not yet wired into live map layers or chart components.

### Target data pipeline and map architecture

```mermaid
flowchart LR
    SOURCES["Government portals · PDFs · XLSX · GIS"] --> INTAKE["Source registry + archive"]
    INTAKE --> EXTRACT["Extract · normalize · preserve source locators"]
    EXTRACT --> QA["Quality gates"]
    QA --> REVIEW{"Identity, time, geography, units verified?"}
    REVIEW -- "No" --> EXCEPTIONS["Exceptions + unresolved records"]
    REVIEW -- "Yes" --> CURATED["Curated, versioned datasets"]
    CURATED --> GEO["Geography crosswalk + spatial validation"]
    GEO --> TILES["Optimized vector tiles / GeoJSON by need"]
    CURATED --> API["Data-serving interface (planned)"]
    TILES --> MAP["MapLibre layers"]
    API --> UI["React filters, charts and evidence panels"]
    MAP --> UI
```

The target architecture is a plan, not a claim that a backend, API, vector-tile server or production ETL pipeline already exists. The implementation will be selected after source volumes, licensing, hosting and performance requirements are measured.

### Planned analytical and map components

- **Facility explorer:** type, authority, taluka, evidence status and verified contact/address filters.
- **Disease timeline:** event date, bulletin week, disease and reporting status.
- **Hospital activity charts:** OPD/IPD, admissions, dialysis and other indicators with period and definition labels.
- **Capacity view:** sanctioned, functional, staffed, occupied and available beds as separate measures.
- **Workforce view:** sanctioned, filled and vacant posts by cadre and reference date.
- **Coverage view:** source availability and reporting completeness, with missing/suppressed values distinguished from zero.
- **Evidence drawer:** source publisher, edition, page/table, publication date, reporting period, extraction date and caveats.
- **Map/list synchronization:** map selection mirrored in accessible tables and shareable URL state after stable geography IDs are ready.

## Data model and evidence standards

Every curated observation should retain, where available:

- Stable record and source IDs.
- Original source name and normalized name separately.
- Facility type, management authority and ownership as separate concepts.
- Geography type and source geography label/code.
- Event date, reporting period, publication date and retrieval date separately.
- Indicator definition, unit, numerator/denominator and stock/flow semantics.
- Source URL and exact page, table, row or bulletin locator.
- Verification status, reviewer notes and unresolved conflicts.

### Non-negotiable rules

1. **Missing is not zero.** Use explicit states for missing, not reported, suppressed, pending, not applicable and verified zero.
2. Do not distribute district totals down to talukas or villages.
3. Do not infer a facility's current operation from an old directory or audit sample.
4. A service mandate is not proof that the service is currently available.
5. Keep sanctioned, functional, staffed, occupied and available beds separate.
6. Do not treat hospital workload as disease prevalence.
7. Do not merge similarly named facilities without identity evidence.
8. Do not publish a map point without a coordinate source, precision and verification date.
9. Keep revenue villages, habitations/tandas, gram panchayats, municipal wards, talukas and programme units distinct.
10. Do not publish person-level health records or identifiable patient information.

Read [docs/data-management.md](docs/data-management.md), [docs/ingestion.md](docs/ingestion.md) and [docs/data-model.md](docs/data-model.md) for the detailed rules.

## Repository structure

```text
.
├── src/                         # React + TypeScript application
├── data/
│   ├── catalog/
│   │   ├── sources.json         # Source registry
│   │   └── datasets.json        # Dataset registry
│   └── curated/
│       ├── facilities/          # Facility candidate registers
│       └── disease-events/      # Curated public disease-event records
├── scripts/
│   └── validate_data_catalog.py # Catalog and event-record validation
├── docs/
│   ├── map-guide.md
│   ├── data-management.md
│   ├── ingestion.md
│   ├── source-discovery.md
│   ├── government-facility-register-audit.md
│   ├── rh-chc-sdh-register-audit.md
│   ├── subcentre-register-audit.md
│   └── urban-health-facility-register-audit.md
└── .github/workflows/           # CI and data validation workflows
```

Some directories and records are added through the open, stacked data-register pull requests. Check the branch and PR status before treating every listed register as merged into the default branch.

## Run locally

### Requirements

- Node.js 20 or later (recommended)
- npm
- Python 3.10+ for the data-catalog validator

### Start the application

```bash
git clone https://github.com/mivishvajeet/Nanded-Health.git
cd Nanded-Health
npm install
npm run dev
```

Vite prints the local development URL in the terminal.

### Quality checks

```bash
npm run typecheck
npm test
npm run build
python scripts/validate_data_catalog.py
```

Available npm scripts:

| Command | Purpose |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run typecheck` | Run TypeScript project checks |
| `npm test` | Run Vitest suite |
| `npm run build` | Type-check and create production build |
| `npm run preview` | Preview the production build |

The README does not embed the live MapLibre application because GitHub renders Markdown and supported diagrams, not an interactive JavaScript map. A hosted application link should be added after a deployment URL and production behaviour are verified.

## Roadmap

### Phase 1 — Establish trustworthy registers

- [x] React, TypeScript, Vite and MapLibre application shell
- [x] English/Marathi interface foundation and 16-taluka index
- [x] Source and dataset catalogs
- [x] Elegaon IDSP event record with original bulletin locator
- [x] PHC legacy candidate register research
- [x] RH / CHC / SDH candidate register research
- [x] Partial Sub-Centre named roster and separate CHO attributes
- [x] Initial urban UPHC / UCHC candidate register
- [x] Audit notes and data-quality rules for facility registers
- [ ] Merge and validate the complete stacked facility-register PR chain

### Phase 2 — Reconcile geography and facility identities

- [ ] Obtain current DHO, Civil Surgeon and NWCMC facility master lists
- [ ] Resolve facility name, type, authority and operational-status conflicts
- [ ] Reconcile 1,620 supplied village features against the 1,628 Common Village Master entries row by row
- [ ] Obtain official district, taluka, village and municipal ward geometries
- [ ] Build stable geography IDs and reversible crosswalks
- [ ] Verify facility addresses and coordinates against primary evidence

### Phase 3 — Build the analytical data layer

- [ ] Retrieve original HMIS exports and reconcile secondary mirrors
- [ ] Retrieve the Nanded NFHS district factsheet and preserve survey metadata
- [ ] Archive and verify GMC clinical activity report editions
- [ ] Add facility capacity and workforce snapshots with dated definitions
- [ ] Add disease-event history without implying prevalence from bulletin gaps
- [ ] Generate data-quality, reconciliation and coverage reports

### Phase 4 — Connect the interactive atlas

- [ ] Add verified district, taluka and village map layers
- [ ] Add facility markers only after coordinate verification
- [ ] Add disease-event overlays with separate treatment/testing relationships
- [ ] Add hospital activity charts and period comparisons
- [ ] Add data-coverage overlays and source/evidence drawer
- [ ] Add map/list synchronization, filters and shareable selection state
- [ ] Optimize large spatial data with vector tiles and viewport-based loading

### Phase 5 — Publish responsibly

- [ ] Accessibility, mobile and low-bandwidth testing
- [ ] Source attribution and data licensing review
- [ ] Security and privacy review
- [ ] Automated build, test and data-validation checks
- [ ] Deploy and verify the public atlas
- [ ] Establish a repeatable update and correction process

## Contributing

Contributions should improve evidence quality, coverage, reproducibility or accessibility.

For each proposed dataset, include the publisher, original URL, source edition, publication date, reporting period, geography grain, units, reuse terms and exact page/table/row locator. Keep raw source artifacts separate from curated records and document every transformation.

Do not submit patient-level data, private contact information, guessed coordinates, unsupported service claims or unlicensed files.

## Sources and project documentation

- [Source discovery register](docs/source-discovery.md)
- [Map guide](docs/map-guide.md)
- [Data management](docs/data-management.md)
- [Ingestion workflow](docs/ingestion.md)
- [Source catalog](data/catalog/sources.json)
- [Dataset catalog](data/catalog/datasets.json)
- [IDSP Week 33, 2025 bulletin](https://idsp.mohfw.gov.in/WriteReadData/l892s/59012980081759128805.pdf#page=25)
- [MoHFW Health Dynamics of India 2022–23](https://nhm.tn.gov.in/wp-content/uploads/2026/Key_Statistics/RHS/RHS%202022-23.pdf)

---

<div align="center">

**Evidence before inference. नोंदींवर आधारित माहिती.**

Built as a public-data research atlas for Nanded district.

</div>
