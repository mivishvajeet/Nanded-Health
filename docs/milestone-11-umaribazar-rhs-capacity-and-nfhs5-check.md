# Milestone 11 — PHC Umaribazar Rescue, Full RHS 2022–23 Analytics & NFHS-5 Spot-Check

Date: 2026-12-21  
Branch: `feat/idsp-pre2021-hmis-and-deploy`

## 1. Rescued `NIN-105162` `PHC Umaribazar` (Kinwat)

- **OpenStreetMap / Photon** independently matched **`PHC, Umaribazar`** (**OSM node `7229312432`**, `healthcare=centre`, `county=Kinwat`, `postcode=431805`, `19.8419557, 78.2019879`).
- Point-in-polygon confirmed strictly inside **`Kinwat (4096)` → village `544215 Umri`** (~1.0 km from mapped `NIN-78016 Umari no.1 SC`).
- Original NIN coordinate `[78.6185, 19.19554]` (~72 km SE outside Nanded district) preserved in `nin_orig_coord_flagged`.
- Updated totals across [nanded-facilities-map.json](../data/curated/facilities/nanded-facilities-map.json) and [facility-reconciliation.json](../data/reports/facility-reconciliation.json): **`508` mapped** (`116` cross-repaired, `345` cross-verified, **`71` PHCs**), **`85` quarantined** (`28` non-Nanded + `35` taluka mismatch + `22` outside district).

## 2. Expanded MoHFW `Health Dynamics of India 2022–23` Primary Extraction

- Transcribed directly from rendered PDFKit page images of the 240-page official PDF (`offset: PDF page = printed page + 24`) into [rhs-2022-23-capacity.json](../data/curated/indicators/rhs-2022-23-capacity.json):
  - **Nanded facility counts (`p. 104`)**: `377` rural SCs, `68` rural / `16` urban PHCs, `14` rural / `1` urban CHCs, `4` SDHs, `1` DH, `1` Medical College.
  - **9 Maharashtra state-level HR cadres (`Tables 12, 13, 15, 20, 30, 31, 32`, pp. `131–151`)**: Sub-Centre ANMs & CHOs, Rural PHC MOs, Rural CHC Specialists (`67.7%` IPHS shortfall), Rural PHC/CHC AYUSH doctors, DH & SDH doctors/specialists, DH & SDH paramedical staff.
  - **Public beds (`Table 38`, p. `160`)**, **separate M/F patient toilets (`Table 39`, p. `161`)**, **rural village coverage norms (`Table 60`, p. `188`)**, and **PHCs with AYUSH (`Table 61`, p. `189`)**.
- **Interactive UI ([FacilitiesPage.tsx](../src/pages/FacilitiesPage.tsx)):** added clickable 16-taluka facility bar chart (filters directory), toggleable MH staffing chart (`In Position vs Vacant` / `% Vacant vs Sanctioned`), MH vs All-India beds bar chart, and plain-English *"X out of 100"* amenity progress bars with direct PDF `#page=N` links and explicit state-level disclaimer.

## 3. NFHS-5 Cross-Check (`8/8` Exact Match)

Cross-checked key indicators in [nfhs5-nanded.json](../data/curated/indicators/nfhs5-nanded.json) against published Nanded NFHS-5 district factsheet reports:
- Sex ratio at birth (`#4`): `888`
- Improved drinking water (`#8`): `94.8%`
- Health insurance (`#12`): `15.7%`
- Institutional births (`#42`): `94.8%`
- Full vaccination card+recall (`#49`): `75.7%`
- Child stunting (`#73`): `36.0%`
- Child anaemia 6–59 mo (`#81`): `76.1%`
- Women anaemia 15–49 yr (`#84`): `57.3%`

## 4. Remaining External / Blocked Items

- **NFHS-6 Maharashtra District Compendium** (guest login at `nfhsiips.in/nfhsuser/publication.php`; not bypassed).
- **Government Ayurved College, Nanded** exact campus pin (no OSM/Photon entry or map embed on `gacnanded.com`).
- **Remaining 57 Nanded quarantined facility rows** (Photon/LivingAtlas/BharatMaps returned no unambiguous distinct facility POIs inside reported talukas).
- **Dataful HMIS** (`isAccessibleForFree: false` paywall), **CAG Report No. 2 of 2024** (`saiindia.gov.in` timeout; state-level press summaries only, not mixed into primary district data), and **`Nanded-Health-Research.zip`** (not supplied).
- **GitHub Pages live URL**: enable **Settings → Pages → GitHub Actions** once `feat/idsp-pre2021-hmis-and-deploy` is merged to `main`.
