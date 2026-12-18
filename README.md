<div align="center">

# Nanded Healthcare Atlas
### नांदेड आरोग्य नकाशा

**A public-data map for understanding healthcare access, reported disease events and health-system activity across Nanded district, Maharashtra.**

[What is this?](#what-is-this) · [Explore the map](#the-map) · [Data & evidence](#data-and-evidence) · [Run locally](#run-the-project) · [Roadmap](#roadmap)

![Status](https://img.shields.io/badge/status-in%20development-orange)
![Languages](https://img.shields.io/badge/languages-English%20%7C%20Marathi-blue)
![Map](https://img.shields.io/badge/map-MapLibre%20GL%20JS-396b55)
![Data](https://img.shields.io/badge/data-public%20sources%20only-647b65)

</div>

---

## What is this?

Nanded Healthcare Atlas is a map-first public information project. It brings together verified public records that are usually scattered across government portals, reports, PDFs and health-programme bulletins.

It is designed to help residents, researchers, journalists, public-health teams and planners answer questions such as:

- **Where can I find a documented health facility?**
- **Which disease events have been officially reported, where and when?**
- **What does a hospital activity figure actually measure?**
- **Which parts of the district have published data, and where is information missing?**
- **Can I trace a number back to the original government source?**

This is a public-data atlas, **not** a hospital booking service, medical advice service, live emergency directory or a measure of disease prevalence.

## At a glance

| | |
|---|---|
| Study area | Nanded district, Maharashtra, India |
| Administrative index | 16 talukas |
| Languages | English and Marathi |
| Map technology | MapLibre GL JS |
| Basemap | OpenStreetMap |
| Main views | Find care · Disease records · Hospital activity |
| Data principle | Every published claim should have a source, period, geography and definition |

## The map

The map is the main way to explore the atlas. The application is built with MapLibre GL JS so geographic layers can be switched and explored without loading a huge unfiltered geography file into the browser.

> **Current map status:** the application currently displays an OpenStreetMap orientation basemap. Verified Nanded district/taluka/village boundaries, facility points and additional health-data layers are still being sourced and reconciled. The map deliberately does not draw approximate boundaries or guessed facility locations.

### What the map is intended to show

| Layer | What it means | Current status |
|---|---|---|
| District outline | Official Nanded district boundary | Awaiting verified boundary source |
| Taluka boundaries | The 16 administrative talukas | Awaiting geometry and code reconciliation |
| Village boundaries | Revenue-village polygons, searchable by name | Awaiting supplied research archive and row-level reconciliation |
| Health facilities | Verified hospitals, PHCs, sub-centres and other facilities | Candidate directories found; coordinates not yet verified |
| Disease events | Locations explicitly named in official outbreak reports | One Elegaon event curated; village geometry join pending |
| Hospital activity | Facility-level service statistics such as OPD/IPD | Source editions and definitions under review |
| Data coverage | Areas/periods with records, gaps or withheld values | Planned; missing data will not be displayed as zero |

### How to read the map

1. Choose one of the three views: **Find care**, **Explore disease records** or **Hospital activity**.
2. Search by village, taluka or facility name.
3. Select a taluka to inspect its available records.
4. Select a map feature or record to open its evidence panel.
5. Follow the source link to the original report or dataset.
6. Check the reporting period, geographic level and coverage note before comparing figures.

### Map layers are not interchangeable

- A **village boundary** describes an administrative geography.
- A **facility point** describes a location supported by coordinate evidence.
- A **disease-event marker** describes a reported event locality, not necessarily a facility.
- A **service record** describes an activity or service documented by a source.
- A **coverage layer** describes where information exists; it does not describe health status.

The map must not imply that a facility is currently open, that a service is currently available, or that an area has zero disease simply because no record is visible.

For the detailed layer plan, see the [Map guide](docs/map-guide.md).

## Three ways to explore

<details open>
<summary><strong>1 · Find care</strong> — understand the facility landscape</summary>

This view is intended to help people discover documented health facilities and understand what the source actually confirms.

A facility record will keep separate fields for:
- official/source name and facility type;
- managing authority and administrative geography;
- documented services and the source period;
- address and coordinate evidence;
- last verification date;
- operational status, opening hours and current availability, only when independently supported.

A listing in a directory is not proof that every service is currently available. No facility marker will be published from a guessed address or an unverified coordinate.
</details>

<details>
<summary><strong>2 · Explore disease records</strong> — follow reported events</summary>

This view is for official disease alerts and outbreak reports, with the source date, event period, reported geography, case/death counts, status and response notes.

**Example: Elegaon chikungunya event, Bhokar (August 2025)**

- IDSP event ID: `MH/NAN/2025/33/1525`
- Reported cases: **10**
- Reported deaths: **0**
- Serum samples tested: **6**
- Positive samples: **6**
- Treatment location named in the bulletin: **PHC Moghali**
- Laboratory testing location named in the bulletin: **GMC Nanded**

The six positive samples are laboratory results; they are **not six additional cases**. The event locality, treatment facility and testing facility are three different geographic facts. Facility points remain hidden until their coordinates are verified.

[Open the original IDSP Week 33, 2025 bulletin (PDF, page 25)](https://idsp.mohfw.gov.in/WriteReadData/l892s/59012980081759128805.pdf#page=25).
</details>

<details>
<summary><strong>3 · Hospital activity</strong> — understand reported service workload</summary>

This view is intended for statistics such as outpatient visits, inpatient admissions, dialysis sessions and other facility activity.

Every figure must show:
- facility and reporting geography;
- reporting period and source edition;
- indicator definition and unit;
- whether it is a count, rate, ratio, capacity or survey estimate;
- reporting coverage and known caveats.

OPD/IPD workload is not the same as disease prevalence. Monthly values will not be added together unless the indicator is a flow and its definition permits aggregation.
</details>

## Understanding the district

The atlas uses a 16-taluka administrative index:

Ardhapur · Bhokar · Biloli · Deglur · Dharmabad · Hadgaon · Himayatnagar · Kandhar · Kinwat · Loha · Mahur · Mudkhed · Mukhed · Naigaon (Khairgaon) · Nanded · Umri.

**Important:** Nanded district, Nanded taluka, Nanded-Waghala City Municipal Corporation (NWCMC), TB programme units, revenue villages, habitations/tandas, gram panchayats and municipal wards are not interchangeable geographies. The data model preserves those distinctions rather than forcing every record onto a village.

## Data and evidence

The project uses public-source discovery and a controlled data lifecycle. Sources are registered before their data is treated as publishable.

### Sources being investigated

| Source | What it can contribute | Status |
|---|---|---|
| IDSP / MoHFW | Weekly disease outbreak reports | Elegaon bulletin record curated |
| SHSRC Maharashtra HMIS Analyzer | Health-management indicators and comparisons | Portal located; export and definitions under review |
| MoHFW HMIS historical datasets | Monthly/annual service activity | Secondary mirrors located; original-source reconciliation pending |
| MRSAC Health GIS | Health-facility GIS and spatial planning context | Project located; downloadable layer availability unverified |
| Nanded Collector hospital directory | Facility candidates | Directory located; coordinates and operational details need verification |
| NFHS-6 / IIPS | District-level household survey indicators | Nanded district factsheet retrieval pending |
| Government Medical College, Nanded | Facility-level clinical activity disclosures | Specific report editions under review |

See the [source discovery register](docs/source-discovery.md) and the machine-readable [source catalog](data/catalog/sources.json).

### How a dataset becomes publishable

```mermaid
flowchart TD
    A["Discover public source"] --> B["Register source and dataset"]
    B --> C["Retrieve authorized original"]
    C --> D["Preserve edition and checksum"]
    D --> E["Extract and normalize"]
    E --> F["Validate time, units and geography"]
    F --> G{"Evidence complete?"}
    G -- "No" --> H["Withhold / document the gap"]
    G -- "Yes" --> I["Review and curate"]
    I --> J["Publish with source locator"]
```

### Evidence rules

- **Missing is not zero.** Values can be reported, reported zero, missing, suppressed, pending verification, not applicable or withheld.
- District totals are never distributed to villages.
- Survey estimates, service workload, disease events, facility capacity and service mandates remain separate measure classes.
- Reporting periods and source editions are preserved; conflicting editions are not silently merged.
- Small-area data is reviewed to avoid exposing individuals.
- Every mapped point needs coordinate evidence; every statistic needs a source locator.
- Unmapped and unresolved source rows are retained for reconciliation rather than discarded.

## Project structure

| Path | Purpose |
|---|---|
| `src/` | React + TypeScript application |
| `data/catalog/` | Source and dataset registries |
| `data/curated/` | Reviewed, public-safe records |
| `data/incoming/` | Local source downloads; do not commit restricted files |
| `scripts/` | Validation and ingestion utilities |
| `docs/map-guide.md` | Map layers, interactions and spatial rules |
| `docs/data-model.md` | Geography and observation model |
| `docs/data-management.md` | Data lifecycle and quality gates |
| `docs/ingestion.md` | Reproducible ingestion workflow |
| `docs/source-discovery.md` | Research source register |

## Run the project

The repository contains the application source. To run the interactive map locally:

```bash
git clone https://github.com/mivishvajeet/Nanded-Health.git
cd Nanded-Health
npm install
npm run dev
```

Open the local Vite URL printed in your terminal. To create a production build:

```bash
npm run build
```

To validate the source and dataset catalogs:

```bash
python scripts/validate_data_catalog.py
```

**Why isn't the live map embedded directly in this README?** GitHub README files render Markdown and supported diagrams, but they do not run an embedded MapLibre JavaScript application. The interactive map runs in the project web app; the README explains its layers and links to the application source. A public hosted-app link will be added once deployment is configured and verified.

## Roadmap

- [x] React, TypeScript, Vite and MapLibre application shell
- [x] English/Marathi interface foundation and 16-taluka index
- [x] Public source register and machine-readable data catalog
- [x] Curated Elegaon IDSP event with source-page reference
- [x] Automated data-catalog validation
- [ ] Import and reconcile official district/taluka/village boundaries
- [ ] Build searchable village geometry and vector-tile pipeline
- [ ] Verify facility identities, coordinates and source dates
- [ ] Retrieve and reconcile official HMIS exports
- [ ] Retrieve Nanded NFHS-6 district factsheet
- [ ] Add facility, disease-event, hospital-activity and data-coverage layers
- [ ] Publish a verified hosted interactive atlas

## Contributing and contact

This project prioritizes traceable evidence over map density. If you contribute a dataset, include its publisher, original URL, edition, reporting period, geography, units, reuse terms and page/row locator.

Do not submit patient-level data, personal health records, guessed facility coordinates or unlicensed source files.

---

<div align="center">

**Evidence before inference. नोंदींवर आधारित माहिती.**

</div>
