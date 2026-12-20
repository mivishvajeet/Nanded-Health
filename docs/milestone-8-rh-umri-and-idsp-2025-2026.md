# Milestone 8 — RH Umari OSM Repair & Verified 2025–2026 IDSP Outbreak Series

Date: 2026-12-20  
Branch: `feat/product-ux-multipage-and-deep-data`

## 1. RH Umari Coordinate Repair (`NIN-20673`)

- Promoted `RH Umari` (`chc_rh`, SH44 / Karegaon Road, Umri `431807`) from its faulty original NIN coordinate in Hadgaon (`19.36552, 77.64729`) using OpenStreetMap node [`7225067235`](https://www.openstreetmap.org/node/7225067235) (`19.03649, 77.64139`), spatially verified inside LGD `Umri (4103)` / `Peth Umri (M Cl) (802740)`.
- Catalogued source `OSM-NOMINATIM-RH-UMRI` (ODbL 1.0) in `data/catalog/sources.json`.
- Updated totals in `data/curated/facilities/nanded-facilities-map.json` and `data/reports/facility-reconciliation.json`:
  - **Mapped:** `504 → 505` (`chc_rh: 12`)
  - **Cross-repaired:** `111 → 112`
  - **Cross-verified:** `341 → 342`
  - **Quarantined remaining:** `89 → 88`

## 2. Primary IDSP Weekly Outbreak PDFs (2025–2026)

Reviewed **52** official weekly PDFs from `idsp.mohfw.gov.in` (out of ~820 listed historical bulletins), extracting **9 new** Nanded records verbatim alongside existing `MH/NAN/2025/33/1525` (**10 total verified records**, **250 reported cases**, **0 reported deaths**, **54 lab samples tested**, **25 positive** — lab samples strictly separated from cases).

| Event ID | Week / Period | PDF Page | Disease | Cases / Deaths | Lab Samples (Pos) | Locality & Reconciliation |
|---|---|---|---|---|---|---|
| `MH/NAN/2025/16/692` | W16, 2025 (14–20 Apr) | p. 14 | Food Poisoning | 52 / 0 | 2 vomitus (result unreported) | Vishnupuri, Nanded → LGD `544745` (`Vishnupuri`) |
| `MH/NAN/2025/22/941` | W22, 2025 (26 May–1 Jun) | p. 12 | Suspected Food Poisoning | 9 / 0 | Not reported | Amarabad Tanda (N.V.), Ardhapur → Census-only `544651` (`AMRABAD TANDA`, no LGD polygon) |
| `MH/NAN/2025/33/1525` | W33, 2025 | p. 25 | Chikungunya | 10 / 0 | 6 (6 pos) | Elegaon, Bhokar → LGD `544884` (`Ilegaon Patti Bhokar`) |
| `MH/NAN/2026/3/71` | W3, 2026 (12–18 Jan) | p. 11 | Acute Diarrhoeal Disease | 17 / 0 | Not reported | Wadgaon, Nanded → LGD `544731` (`Wadgaon`) |
| `MH/NAN/2026/6/191` | W6, 2026 (2–8 Feb) | pp. 15–16 | Hepatitis A | 12 / 0 | 20 (13 pos; 3 water non-potable) | Islapur, Kinwat → LGD `544338` (`Islapur`). **13 pos > 12 cases** preserved verbatim. |
| `MH/NAN/2026/15/603` | W15, 2026 (6–12 Apr) | p. 20 | Suspected Food Poisoning | 65 / 0 | Not reported | Kawalguda (Bk.), Umri → LGD `544954` (`Kawalguda Bk.`), linked to repaired `RH Umari (NIN-20673)` |
| `MH/NAN/2026/32/1326` | W32, 2026 (3–9 Aug) | pp. 17–18 | Dengue | 20 / 0 | 6 (6 pos) | Kopra, Kinwat → LGD `544324` (`Kopara`, spelling variant ~11.6 km north of Jaldhara) |
| `MH/NAN/2026/33/1355` | W33, 2026 (10–16 Aug) | p. 12 | Suspected Food Poisoning | 32 / 0 | Not reported | Amraabad, Deglur → Taluka verified; absent from Deglur `4110` LGD index (unmapped) |
| `MH/NAN/2026/36/1473` | W36, 2026 (31 Aug–6 Sep) | pp. 15–16 | Fever | 18 / 0 | 13 (0 pos Dengue) | Wadgaon, Hadgaon → LGD `544560` (`Wadgaon Bk`) |
| `MH/NAN/2026/37/1519` | W37, 2026 (7–13 Sep) | p. 15 | Fever | 15 / 0 | 7 (0 pos Dengue) | Harbal, Kandhar → LGD `545418` (`Harbal P.K.`). **Resolves earlier Harbal discovery lead.** |

### Subtle Data Integrity Catches
- `Amarabad Tanda` (`544651`) appeared in `data/reports/village-reconciliation.json` as a Census-only village with no LGD polygon — left unjoined rather than falsely assigned to `Amrabad` (`544656`).
- `Amraabad` (`Deglur`) does not appear in Deglur (`4110`) LGD villages — left unresolved rather than wrongly matched to Ardhapur.
- `NIN-65115` (`Yelegaon`) is categorized as a `subcentre` rather than PHC in `nanded-facilities-map.json`, so it was not linked as `"PHC Yelegaon"`.
- `MH/NAN/2026/6/191` (`Islapur`) reported `13` positive Hepatitis A IgM ELISA samples vs `12` clinical cases — textbook evidence against adding lab counts to case totals.
- `DiseaseEventRecord` updated to allow nullable `subcentre_as_reported`, `laboratory_samples_tested`, and `laboratory_samples_positive` so unreported values stay `null` instead of placeholder `0`.

## 3. UI & Map Updates

- **Rebuilt `src/pages/DiseasesPage.tsx`**: editorial hero with live KPIs, interactive Recharts disease breakdown (clickable cross-filter) + Cases vs Tested vs Positive chart (spotlighting Islapur), taluka/year filters, master–detail reader linking directly to `#/map?village=...`, linked hospitals (`RH Umari`, `SDH Deglur`, `GMC Nanded`, `PHC Jaldhara`, `PHC Moghali`), and exact PDF `#page=N` locators. Replaced stale Harbal pending box.
- **Synced village index & GeoJSONs**: updated `events[]` in `data/curated/geography/nanded-villages-index.json` and `has_event: true` in `4096`, `4098`, `4100`, `4102`, `4103`, and `4108` GeoJSONs for the 8 LGD-joined events.
- **Synced `MapPage.tsx`, `CaseStudiesPage.tsx`, `AboutPage.tsx`, `HomePage.tsx`**: null-safe lab sample display on map sidebar, live `505 / 112 / 88 / 42 sources / 10 IDSP events` across case study and about pages, and fixed nullable `subcentre_as_reported` guard in `src/lib/geography.ts`.

## 4. Verification Results

- `npm run typecheck`: passed (0 errors)
- `npm test`: passed (`9/9` test files, `29/29` tests)
- `npm run build`: passed (`2.77s`)
- `python3 scripts/validate_data_catalog.py`: passed (`42 sources, 15 datasets, 10 curated event records, 19 geography layers, 505 mapped facilities, 4121 Anganwadis, 104 NFHS-5 indicators`)

## 5. Remaining Open Items

- Remaining ~768 older historical IDSP weekly PDFs on `idsp.mohfw.gov.in`.
- Primary IIPS NFHS-5 PDF spot-check & NFHS-6 district release.
- Verified coordinates for `Government Ayurved College, Nanded` and the `88` remaining quarantined facilities (incl. duplicate `RH Naigaon` in Mukhed, `Kalambar` & `Rahati` homonyms) plus `48` excluded Anganwadis.
- Monthly HMIS OPD/IPD/delivery tables, SHSRC reports, DHAP/GR PDFs, and Marathi press archives.
- Row-level diff against `Nanded-Health-Research.zip` (absent from workspace).
- Live visual screenshots once Chrome remote debugging is enabled (`chrome://inspect/#remote-debugging`).
