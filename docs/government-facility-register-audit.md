# Government facility register — Phase 1 audit

## Completed in this milestone

- Extracted 65 named PHC records from the Government of Maharashtra NRHM document, *List of Functional PHCs*, serial numbers 869–933.
- Preserved the source spelling and taluka grouping.
- Added a machine-readable record at `data/curated/facilities/phcs-legacy-register.json`.
- Registered three supporting sources in the source catalog: the Maharashtra NRHM named PHC register, MoHFW Health Dynamics of India 2022–23, and the CAG Maharashtra public-health performance audit (Report No. 2 of 2024).

## Important reconciliation

The named PHC list is historical and undated. It is **not** a current complete facility inventory.

The MoHFW *Health Dynamics of India 2022–23* reports functional Nanded facilities as of **31 March 2023**:

| Facility category | Rural | Urban | Total |
|---|---:|---:|---:|
| Sub-Centres | 377 | 0 | 377 |
| PHCs | 68 | 16 | 84 |
| CHCs | 14 | 1 | 15 |
| Sub-Divisional Hospitals | — | — | 4 |
| District Hospitals | — | — | 1 |
| Medical Colleges | — | — | 1 |

These counts are a newer district-level functional baseline, but they do not supply the 84 PHC names. The 65 named PHC rows and the 84 functional count have different coverage/time bases. Do not infer that the remaining 19 are missing, closed, or urban without a facility-level reconciliation.

The 2018–19 GIPE district monitoring report has another baseline (65 PHCs and 377 Sub-Centres) and a different classification of CHC/Rural Hospital counts. It should be retained as a historical snapshot, not combined with 2023 counts.

The CAG 2024 audit appendix is a **selected-facility sample**, not a full register. It independently names RH Bhokar, RH Naigaon, Government Women's Hospital, Government Ayurved College and Hospital, PHCs Malkoli, Astha, Somkhed, Rohipimpalgaon and Chandola, and NWCMC UPHC/UCHC facilities. It also identifies DH Nanded, SDH Mukhed and SDH Hadgaon in its facility appendix.

## Named PHCs extracted

The 65 names are grouped by the taluka labels in the source. See the JSON record for the complete machine-readable list.

## Not completed yet

- Current official master list of all 84 PHCs (68 rural + 16 urban).
- Current complete list of Sub-Centres and their parent PHCs.
- Current RH/CHC/SDH names and bed capacities.
- Current facility ownership/management and operational status.
- Addresses, phone numbers, official in-charge and public contacts.
- Coordinates, boundary/catchment relationships and photographs.
- Services, equipment, manpower and bed capacity per facility.

## Sources

1. [Maharashtra NRHM — List of Functional PHCs](https://nrhmconstructiontracker.maharashtra.gov.in/PHC1.pdf), Nanded entries serial 869–933.
2. [MoHFW — Health Dynamics of India (Infrastructure & Human Resources) 2022–23](https://nhm.tn.gov.in/wp-content/uploads/2026/Key_Statistics/RHS/RHS%202022-23.pdf), printed page 104, data as of 31 March 2023.
3. [CAG — Performance Audit Report No. 2 of 2024, Public Health Infrastructure and Management of Health Services in Maharashtra](https://saiindia.gov.in/webroot/uploads/download_audit_report/2024/Report-No.-2-of-2024_PA-on-PHIMHS_Mumbai_Marathi%2BEnglish-0676d2f97745df0.99240443.pdf), facility appendix and Nanded-specific audit references.
4. [GIPE — Nanded PIP Monitoring Report 2018–19](https://gipe.ac.in/wp-content/uploads/2024/03/PIP-Nanded-2018-19.pdf), printed page 8 onward.

## Publication rule

The 65 named PHC records may be used as **historical facility candidates** for research and reconciliation. Do not publish them as confirmed current operating facilities or map points until each identity, current status and coordinate is independently verified.
