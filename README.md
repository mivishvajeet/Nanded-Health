<div align="center">

# Nanded Healthcare Atlas
### नांदेड आरोग्य नकाशा

**Understand healthcare access and public-health information across Nanded district, Maharashtra.**

A public-data project that brings scattered government records, health reports and geographic information into one evidence-led atlas.

[Project overview](#-at-a-glance) · [Explore the experience](#-what-can-i-explore) · [Data snapshot](#-data-snapshot) · [How it works](#-how-it-works) · [Roadmap](#-roadmap) · [Run locally](#-run-locally)

![Status](https://img.shields.io/badge/status-research%20%26%20development-orange)
![React](https://img.shields.io/badge/React-19-149eca)
![MapLibre](https://img.shields.io/badge/MapLibre-GL%20JS-396b55)
![Languages](https://img.shields.io/badge/languages-English%20%7C%20Marathi-blue)

</div>

---

## 👋 At a glance

| | |
|---|---|
| **Where** | Nanded district, Maharashtra, India |
| **Geography** | 16 talukas |
| **Purpose** | Explore public healthcare records, reported disease events and health-system information |
| **Built with** | React · TypeScript · Vite · MapLibre GL JS |
| **Data approach** | Public sources, traceable records and explicit quality checks |
| **Current map** | Interactive OpenStreetMap basemap; verified health and boundary overlays are still being prepared |

**Why this project?** Useful public-health information is spread across government portals, PDFs, spreadsheets and reports. This project aims to make that information easier to find, understand and verify.

> **Evidence before inference.** A historical listing does not prove a facility is operating today. A missing record does not mean zero. Hospital activity is not the same as disease prevalence.

## 🧭 What can I explore?

The application currently provides an interactive map interface and three research views.

| View | What it is for | Current status |
|---|---|---|
| **Find care** | Browse the facility landscape and understand available records | Interface available; verified facility map layer pending |
| **Disease records** | Read reported disease events with dates, places and source documents | One Elegaon example curated; not a complete surveillance dashboard |
| **Hospital activity** | Understand published workload and health-system indicators | View foundation available; live charts and KPIs pending |

### Available interactions

- Move around the map with pan and zoom controls.
- Search and select from the 16-taluka index.
- Switch the interface between English and Marathi.
- Open the research views and inspect the available context.
- Use the responsive layout on desktop and mobile.

<details>
<summary><strong>What is not connected yet?</strong></summary>

The current map is an orientation basemap, not an official administrative map. Verified district/taluka/village boundaries, facility markers, ward layers, disease overlays, choropleths and data-driven filters are not yet connected. The hospital activity view does not yet display live HMIS charts or hospital KPIs.

We will publish map features only after their identity, geography and source evidence have been checked.

</details>

## 📊 Data snapshot

These are counts of curated repository records and a separate dated government snapshot. They are **not** counts of currently operating facilities.

### Curated registers

| Register | Records | What this means |
|---|---:|---|
| PHC legacy register | 65 candidates | Historical named list; incomplete and not a current directory |
| RH / CHC / SDH register | 10 candidates | Named subset from historical and administrative sources |
| Sub-Centre register | 67 locations | Named locations from a 2025 NHM CHO-post roster |
| Sub-Centre roster attributes | 39 rows | Separate administrative attributes from a 2025 roster |
| Urban health register | 4 candidates | Three UPHC names and one UCHC candidate |

<details>
<summary><strong>How should I read these numbers?</strong></summary>

Each register has a different source, date and level of certainty. Records may overlap or use different facility classifications. Do not add them together to calculate a unique total or assume every candidate is currently functional.

The 67 named Sub-Centre locations are only a partial roster. They are not a breakdown of all Sub-Centres in the district.

</details>

### Official district snapshot

MoHFW's *Health Dynamics of India 2022–23* reports the following Nanded district counts as of **31 March 2023**.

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

These are district-level aggregate counts for that reporting date—not a named facility directory or a statement of current availability.

[Read the MoHFW report (PDF)](https://nhm.tn.gov.in/wp-content/uploads/2026/Key_Statistics/RHS/RHS%202022-23.pdf)

### A disease-event example

**Elegaon · Chikungunya · Bhokar taluka · IDSP Week 33, 2025**

| Reported measure | Value |
|---|---:|
| Cases | 10 |
| Deaths | 0 |
| Samples tested | 6 |
| Samples positive | 6 |

The bulletin names PHC Moghali as the treatment location and GMC Nanded as the laboratory testing location. The six positive samples are laboratory results—not six additional cases.

[Read the original IDSP bulletin (PDF, page 25)](https://idsp.mohfw.gov.in/WriteReadData/l892s/59012980081759128805.pdf#page=25)

## 🗺️ How the atlas is intended to work

The map will connect geographic areas, facilities and public-health observations while keeping their evidence and reporting periods visible.

```mermaid
flowchart TD
    A["Choose a taluka or place"] --> B["Explore map layers"]
    B --> C["Select a facility or health record"]
    C --> D["Read the detail and reporting period"]
    D --> E["Open the original source"]
    E --> F["Understand what the record confirms"]
```

### Planned map layers

| Layer | What it will show | Before publication |
|---|---|---|
| Administrative boundaries | District, taluka and revenue-village areas | Official geometry and stable geography IDs |
| Health facilities | Hospitals, PHCs, CHCs, Sub-Centres and other documented facilities | Identity, type, authority, address and coordinate checks |
| Disease events | Localities named in official bulletins | Source locator and defensible geography match |
| Hospital activity | Published service and workload indicators | Indicator definition, unit and reporting period |
| Data coverage | Where records exist, are missing or are withheld | Clear coverage denominator and missing-data rules |

## 🏗️ How it works

### Current project structure

```mermaid
flowchart LR
    subgraph App["Interactive application"]
      A["React + TypeScript"] --> B["Research views"]
      A --> C["MapLibre map"]
      A --> D["Taluka index + detail panel"]
      C --> E["OpenStreetMap basemap"]
    end
    subgraph Data["Research repository"]
      F["Source catalog"] --> H["Validation"]
      G["Dataset catalog"] --> H
      I["Curated JSON records"] --> H
      J["Audit notes and documentation"]
    end
    Data -. "integration in progress" .-> App
```

**Today:** the application shell and basemap are interactive. Source catalogs and curated records are maintained in the repository, but the facility and event registers are not yet connected to live map layers or analytical charts.

<details>
<summary><strong>View the planned data pipeline</strong></summary>

```mermaid
flowchart TD
    A["Government portals, reports, PDFs, spreadsheets and GIS"] --> B["Archive original source"]
    B --> C["Extract and normalize"]
    C --> D["Validate names, dates, units and geography"]
    D --> E{"Evidence checks passed?"}
    E -- "No" --> F["Record exception for review"]
    E -- "Yes" --> G["Curated, versioned dataset"]
    G --> H["Geography crosswalk and spatial checks"]
    H --> I["Optimized map layers"]
    G --> J["Charts, filters and evidence panels"]
    I --> K["Interactive atlas"]
    J --> K
```

This is the target design, not a claim that a production ETL pipeline, API or vector-tile service already exists.

</details>

## 🔎 Data quality principles

Every published record should make it possible to answer: **Who published it? What period does it cover? Where does it apply? What exactly does the number mean?**

- Missing data is not zero.
- District totals are never distributed across villages without evidence.
- Historical records are not presented as current operating status.
- Ownership, management, affiliation and funding are separate attributes.
- Sanctioned, functional, staffed, occupied and available beds are separate measures.
- A service mandate does not prove that a service is currently available.
- Facility map points require coordinate evidence.
- Revenue villages, habitations, gram panchayats, talukas and municipal wards remain distinct.
- No person-level health records or identifiable patient information are published.

<details>
<summary><strong>Technical data model and documentation</strong></summary>

- [Data model and evidence rules](docs/data-model.md)
- [Data management](docs/data-management.md)
- [Ingestion workflow](docs/ingestion.md)
- [Source discovery register](docs/source-discovery.md)
- [Map guide](docs/map-guide.md)
- [Source catalog](data/catalog/sources.json)
- [Dataset catalog](data/catalog/datasets.json)

</details>

## 🛣️ Roadmap

| Phase | Focus | Status |
|---|---|---|
| 1 | Build source-backed facility registers | Research and review in progress |
| 2 | Reconcile facility identities and official geography | Next |
| 3 | Build reliable health indicators and datasets | Planned |
| 4 | Connect map layers, filters and charts | Planned |
| 5 | Accessibility, performance, deployment and maintenance | Planned |

<details>
<summary><strong>Open the detailed roadmap</strong></summary>

**Phase 1 — Establish trustworthy registers**
- Build and review government facility candidate registers.
- Document source dates, classifications and unresolved conflicts.
- Maintain disease-event records with original bulletin references.

**Phase 2 — Reconcile geography and facilities**
- Obtain current DHO, Civil Surgeon and municipal facility master lists.
- Reconcile the supplied 1,620 village features against 1,628 Common Village Master entries row by row.
- Obtain official district, taluka, village and municipal ward geometries.
- Verify facility addresses and coordinates.

**Phase 3 — Build the analytical data layer**
- Retrieve original HMIS exports and reconcile secondary copies.
- Retrieve the Nanded NFHS district factsheet.
- Verify medical-college and hospital activity reports.
- Add dated workforce and capacity snapshots.

**Phase 4 — Connect the interactive atlas**
- Add verified administrative boundaries and facility markers.
- Add disease-event overlays and hospital activity charts.
- Add filters, data-coverage views and source/evidence panels.
- Optimize spatial data for mobile and low-bandwidth use.

**Phase 5 — Publish responsibly**
- Complete accessibility, security, privacy and licensing reviews.
- Automate build, test and data validation.
- Deploy and establish a repeatable update and correction process.

</details>

## 💻 Run locally

<details>
<summary><strong>Show setup instructions</strong></summary>

**Requirements:** Node.js 20 or later, npm and Python 3.10+.

```bash
git clone https://github.com/mivishvajeet/Nanded-Health.git
cd Nanded-Health
npm install
npm run dev
```

Vite prints the local development URL in your terminal.

**Quality checks**

```bash
npm run typecheck
npm test
npm run build
python scripts/validate_data_catalog.py
```

| Command | Purpose |
|---|---|
| `npm run dev` | Start local development server |
| `npm run typecheck` | Check TypeScript |
| `npm test` | Run Vitest tests |
| `npm run build` | Create production build |
| `npm run preview` | Preview the production build |

</details>

## 🤝 Contributing

Help improve source coverage, data quality, reproducibility and accessibility.

When adding a dataset, include its publisher, original URL, publication date, reporting period, geographic level, units, reuse terms and exact page/table/row reference. Keep source files separate from curated records and document transformations.

Please do not submit patient-level data, private contact information, guessed coordinates, unsupported service claims or unlicensed files.

---

<div align="center">

**Evidence before inference. नोंदींवर आधारित माहिती.**

Built as a public-data research atlas for Nanded district.

</div>
