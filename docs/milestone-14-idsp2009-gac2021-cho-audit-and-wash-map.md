# Milestone 14 — IDSP `819/820` (`99.9%`), GAC Nanded 2021 Charter, CHO Spelling Audit & WASH Map Layer

Date: 2026-12-24  
Branch: `feat/m14-idsp2009-cho-audit-and-wash-map`

## 1. Pre-2021 IDSP Archive Retries → **`819/820` (`99.9%`)**
- Both legacy 2009 bulletins resolved live on `idsp.mohfw.gov.in` (`HTTP 200`, valid text PDFs):
  - `2009 W25` (`https://idsp.mohfw.gov.in/WriteReadData/DOB2009/25_wkl_Revised.pdf`, 6 pp., `13,938` chars) — **`0` Nanded / Maharashtra matches**.
  - `2009 W35` (`https://idsp.mohfw.gov.in/WriteReadData/DOB2009/35wk_Final.pdf`, 3 pp., `6,942` chars) — **`0` Nanded / Maharashtra matches**.
- Only **`1`** URL remains unreachable across the entire 2009–2026 archive: `https://164.100.54.41/WriteReadData/l892s/52195839271608540270.pdf` (2020 raw IP timeout).
- Total verified Nanded bulletins remains **`60` (`2010–2026`)**.

## 2. Direct Government Ayurved College Nanded Citizen Charter (2021 PDF)
- Unwrapped `gacnanded.com/viewPDF.aspx` iframe to direct live PDF [`https://gacnanded.com/Sanad/nagarikaanchee_Sanad2021.pdf`](https://gacnanded.com/Sanad/nagarikaanchee_Sanad2021.pdf) (12 pp., scanned Marathi — visually transcribed pp. 1–2, 8–9).
- Curated in [gac-nanded-charter-2021.json](../data/curated/education/gac-nanded-charter-2021.json) and surfaced on [EducationPage.tsx](../src/pages/EducationPage.tsx):
  - **`125` UG (BAMS)**, **`57` PG (12 subjects)**, **`54` PhD (5 subjects)** approved seats (CCIM/NCISM, MUHS Nashik, Est. 1956).
  - Institutional contacts only (`02462-234026` college, `02462-232867` hospital desk); **all personal doctor names & mobile numbers omitted**.
  - OPD hours (`08:45–12:45` & `15:00–17:00`; summer `08:30–12:30`), 24×7 IPD, and historical **2021 fee schedule** (`₹5` reg, `₹7/day` IPD, `₹10` diet/lab, `₹30` X-ray/ECG, `₹200`/`₹75` ops, 1st delivery free).

## 3. NWCMC & NMC Portal Audits (Documented Honestly)
- **`nwcmc.gov.in`:** inspected `NWCMC.pdf` (officer mobile directory, EPBAX `02462-234710 / 234404 / 234577`), `sss.pdf` (corporator ward list), and `allinone.pdf` (1-page image/poster PDF, 0 text chars). Personal mobile numbers intentionally omitted; no public UPHC/dengue PDF linked on homepage.
- **`scgmcnan.nmcindia.ac.in`:** confirmed this subdomain is NMC's AEBAS biometric attendance portal, **not** an MSR bed-count disclosure — so GMC Nanded's `~750 vs ~1,080` bed conflict stays open.
- **Note on Marathi web search summaries:** one automated summary misstated Kundalwadi as "Mukhed taluka"; our verified LGD polygon confirms **`NIN-119565 Kundalwadi`** is in **`Biloli (4105)`**.

## 4. Fuzzy Spelling-Variant Audit of 22 Unmatched Feb 2025 CHO Sub-Centres
- Saved [cho-2025-unmatched-audit.json](../data/curated/facilities/cho-2025-unmatched-audit.json) (`9` same-taluka spelling candidates incl. `Newri/Nevri`, `Umaraj/Umraj`, `Mandava/Mandva`, `Thara/Tahara`, `Ashtur/Aashtur`, `Vadasa/Wadasa`, plus `13` with no close match). **Zero rows auto-merged** pending parent-PHC confirmation.

## 5. Interactive Map Upgrade: Toggleable **`WASH & Context (285)`** Layer
- Added the `285` DuckDB `ST_Within`-clipped SBM waste plants (`95`), public toilets (`87`), veterinary hospitals (`55`), dumpsites (`16`), landfills (`15`), tribal welfare schools (`16`), and CCI (`1`) as a color-coded toggle chip directly on [AtlasMap.tsx](../src/components/AtlasMap.tsx) (OFF by default, hover tooltip distinguishes it from core `508` human-health facilities).

## 6. Refreshed Assets & Quality
- Updated `sources.json` (`116`) & `datasets.json` (`25`), extended `validate_data_catalog.py`, added [m14-context-and-gac.test.ts](../src/__tests__/m14-context-and-gac.test.ts) (`12/12` suites, `40/40` tests), and refreshed `docs/screenshots/home.png` (`114`→`116` sources, `4,629` live points, `2010–26`).
