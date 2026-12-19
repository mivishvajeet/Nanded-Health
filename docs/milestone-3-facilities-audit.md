# Milestone 3 — Healthcare Infrastructure Register & Map Integration

**Date:** 19 December 2026  
**Branch:** `feat/healthcare-infrastructure-and-map-markers` (stacked on `feat/village-register-and-map`)  
**Machine-readable exceptions report:** `data/reports/facility-reconciliation.json`

## 1. Sources Integrated & Extracted

1. **Unmerged research branch registers preserved verbatim in `data/curated/facilities/`:**
   - `phcs-legacy-register.json` (65 named historical PHCs, Maharashtra NRHM serial 869–933)
   - `rh-chc-sdh-register.json` (10 named RH/CHC/SDH + Loha classification dispute)
   - `subcentre-register-baseline.json` (67 named Sub-Centres from ZP Nanded CHO vacancy list)
   - `subcentre-2025-cho-roster-attributes.json` (2025 CHO roster building/co-location/occupancy attributes; no personal names)
   - `urban-health-facility-register.json` (4 NWCMC urban facilities: UPHC Sangavi, UPHC Shivaji Nagar, UPHC CIDCO, UCHC Hyderbagh)
2. **Official government geospatial directories extracted via DuckDB (spatial point-in-polygon audited against LGD district & 16 talukas):**
   - `Datagov_NIN_Health_Facilties_2025.parquet` → **307** rows pass district + reported-taluka polygon checks (`277` unique coords + `30` shared coords flagged). **199** anomalies quarantined (`75` outside district incl. **PHC Moghali** in Hingoli coords; `124` taluka mismatches incl. **RH Umari** in Hadgaon coords, plus bbox bleed from Yavatmal/Hingoli/Rewari).
   - `Datagov_NHP_Blood_Banks_2015.parquet` → **3** historical blood banks inside Nanded (incl. Dr. Shankarrao Chavan GMC & Guru Gobindsinghji Memorial Hospital Blood Bank).
   - `NHP_Hospital_Directory_2025.parquet` → **25** hospitals (mostly private/clinic; personal nodal-person fields stripped; source `Total_Num_Beds='0'` normalized to `null`).
   - `Bharatmaps_Health_Centers.parquet` → **430** cross-check points (`356` SC, `67` PHC, `4` CHC, `2` SDH, `1` DH).
   - `NCOG_SOI_Hospitals` / `NCOG_SOI_Dispensaries` → inspected; contain Veterinary entries and mostly unnamed points, so excluded from map pins.

## 2. Category Comparison (Never Merging Different Editions Silently)

| Category | MoHFW RHS 2022–23 (p. 104) | Mapped & Audited (`nanded-facilities-map.json`) | Branch Named Registers |
|---|---:|---:|---:|
| Medical College Hospital | 1 | **1** (Dr. S.C. GMC Nanded) | — |
| District Hospital | 1 | **1** (District Hospital, Nanded) | — |
| Women's Hospital | — | **1** (Women Hospital, Nanded) | — |
| Sub-District Hospitals (SDH) | 4 | **4** (Hadgaon, Gokunda, Deglur, Mukhed) | 4 |
| CHC / Rural Hospitals | 15 (14R + 1U) | **11** | 6 named RH (10 incl. SDH) |
| Primary Health Centres (rural) | 68 | **43** | 65 historical named |
| Urban Health Centres | 17 (16 UPHC + 1 UCHC) | **9** | 4 NWCMC named |
| Sub-Centres | 377 | **236** | 67 CHO vacancy roster |
| Blood Banks (2015 dir.) | — | **3** | — |
| NHP Directory Hospitals | — | **25** | — |
| Other / Admin (DMO) | — | **1** | — |
| **Total mapped** | — | **335** (`14.75 kB gz`) | — |

## 3. Data-Quality Highlights Caught & Enforced

- **PHC Moghali (`NIN 2025`):** coordinates `(77.41152, 19.72631)` lie ~65 km north in Hingoli/Yavatmal, outside Nanded district → **quarantined, NOT mapped**.
- **RH Umari (`NIN 2025`):** coordinates `(77.64729, 19.36552)` lie inside Hadgaon rather than Umri → **quarantined, NOT mapped**.
- **Placeholder/shared coords (`NIN 2025`):** `NDMC Hyderbagh`, `NDMC Arabgalli`, and `NDMC Jangamwadi` share `(77.18133, 19.10464)` → mapped inside Nanded with explicit `shared_coordinate_in_taluka` warning badge.
- **District Malaria Office (`NIN 2025`):** mislabelled `Sub-District Hospital` in source → reclassified as `other`.
- **Sub-District vs District Hospital substring check:** verified `1` DH + `4` SDH.
- **NHP Directory beds:** `Total_Num_Beds='0'` normalized to `null` ("Not reported"), never zero beds.
- **UHTC vs UPHC:** Dr. S.C. GMC's Urban Health Training Centre & Hospital kept separate from NWCMC's Shivaji Nagar Municipal Hospital.

## 4. Next Steps (Milestones 4–8)

- Resolve the 199 quarantined NIN facility coordinates using official DHO/Civil Surgeon/MRSAC records & identity-crosswalk the 65 legacy PHCs + 67 Sub-Centres + 10 RH/SDH + 4 NWCMC urban entries.
- Add `GatiShakti_ICDS_Anganvadis` (lazy-loaded per taluka) and official `AYUSH` facilities.
- Milestone 4: IDSP archive ingestion, NFHS-6 Nanded district factsheet, disease trends & choropleths.
- Milestone 5: HMIS / SHSRC Maharashtra exports, GMC Nanded clinical disclosures (OPD/IPD/dialysis).
- Milestone 6: Medical education institutions register (MBBS/BAMS/BHMS/Nursing/Pharmacy).
- Milestone 7: PDF/Document viewer with page-level source citations.
