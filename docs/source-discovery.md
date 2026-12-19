# Expanded source discovery register

Research pass: 18 December 2026. These are additional leads beyond the project brief. A source being discovered does not mean its data has been downloaded, licensed for redistribution, reconciled or imported. Preserve the original publisher and edition in the production source register.

## Priority A — health workload and programme indicators

| Source | Geography / period | Contents and use | Caveats | Link |
|---|---|---|---|---|
| Maharashtra SHSRC Data Analytics / HMIS Analyzer | State platform; explore district and subdistrict availability | Map, bar, line, pie, comparison and indicator table; possible official HMIS visualization/export route | Inspect anonymous access, export endpoints, data dictionary and reporting coverage before harvesting | https://www.shsrcmaharashtra.in/data-analytics.php |
| Dataful Nanded HMIS annual/subdistrict | Nanded; FY 2013-14 to 2021-22 | 143,650 rows, 13 columns; family planning, maternal health, immunization; subdistrict, facility category, rural/urban, public/private | Secondary republisher. Reconcile to MoHFW HMIS; note provisional values, blanks, duplicate totals and source definitions | https://dataful.in/datasets/13816/ |
| Dataful Nanded HMIS monthly/subdistrict, broad series | Nanded; FY 2008-09 to 2021-22 | 132,120 rows, 13 columns; 601 distinct indicators; monthly values | Secondary republisher. Monthly series includes missing values and provisional flags; do not sum monthly totals without indicator semantics | https://dataful.in/datasets/16308/ |
| Dataful Nanded HMIS monthly FY 2021-22 | Nanded; FY 2021-22 | 295,800 rows, monthly, subdistrict and category fields | Separate extract/edition; reconcile against broad monthly series before treating as independent | https://dataful.in/datasets/10157/ |
| Dataful Nanded HMIS subdistrict historical | Nanded; FY 2014-15 to 2019-20 | 24,947 rows; taluka/subdistrict health indicators | Older extract with different schema and indicator set; preserve as a distinct source edition | https://dataful.in/datasets/16982/ |
| NHSRC HMIS analysis | Nanded; 2013-14 | Historical district HMIS analysis report | Historical baseline only; not current service availability | https://qps.nhsrcindia.org/hi/node/7160 |

## Priority A — outbreak events

| Source | Use | Evidence |
|---|---|---|
| IDSP weekly outbreak archive | Event-level records, weekly reporting, disease, cases, deaths, dates, narrative and response | https://idsp.mohfw.gov.in/index4.php?lang=1&level=0&lid=3689&linkid=406 |
| IDSP Week 33, 2025 PDF | Verified Elegaon chikungunya event | https://idsp.mohfw.gov.in/WriteReadData/l892s/59012980081759128805.pdf#page=25 |
| NCDC IDSP programme overview | Programme methodology and annual outbreak-report context | https://ncdc.mohfw.gov.in/includes/About/CentresAndDivision/IDSP.php |

### Verified Elegaon record from IDSP PDF page 25

- Event ID: MH/NAN/2025/33/1525
- Disease: Chikungunya
- Locality: Elegaon, SC-Moghali, Bhokar, Nanded
- Cases: 10; deaths: 0
- Reported dates: 04-08-2025 to 11-08-2025
- Status: Under Surveillance
- Treatment: PHC Moghali
- Laboratory: all six serum samples sent to GMC Nanded tested positive by Chikungunya IgM ELISA
- Response: entomological survey, source reduction and community awareness

Model the affected village, sub-centre reference, treating PHC and testing hospital as distinct entities and event roles. Do not make an unverified point for any facility. The PDF page is a precise citation locator.

## Priority B — health facility geography

| Source | Use | Caveats | Link |
|---|---|---|---|
| MRSAC Health GIS project | Official state health facility GIS initiative; potential spatial and attribute data access | Public project description confirms mapping and spatial/non-spatial integration objectives, but does not itself provide a verified bulk download | https://mrsac.gov.in/MRSAC/flipbook/project/health-gis |
| MRSAC web applications | Health GIS Geoportal entry point and other state GIS portals | Inspect portal terms, layer metadata, services and download permissions | https://mrsac.gov.in/MRSAC/pages/web_applications |
| Nanded Collector hospital directory | Official named hospital directory, address and contact leads | Exclude veterinary hospital; directory presence does not prove operating status, service availability or coordinate accuracy | https://nanded.gov.in/en/public-utility-category/hospitals/ |
| GMC Nanded official website | Facility history, address and clinical disclosures | Separate campus and predecessor hospital identity; do not merge records without dated identity crosswalk | https://www.drscgmcnanded.in/ |

## Priority B — survey and contextual indicators

| Source | Use | Caveats | Link |
|---|---|---|---|
| NFHS-6 IIPS release portal | Official 2023-24 district factsheet compendiums; fieldwork May 2023–Dec 2024 | Retrieve Maharashtra/Nanded district factsheet, not state factsheet; preserve survey design, denominator and uncertainty | https://www.nfhsiips.in/nfhsuser/release-details.php |
| NFHS-6 India/state fact sheet PDF | Indicator definitions and state-level context | State estimates are not Nanded district estimates | https://www.nfhsiips.in/nfhsuser/assets/National%20Family%20Health%20Survey%20%28NFHS-6%29%202023-2024%20Fact%20Sheets.pdf |

## Import and verification queue

1. Obtain original HMIS exports and data dictionaries; use Dataful copies as discovery/QA mirrors until provenance and reuse are confirmed.
2. Inspect HMIS Analyzer network requests and public export controls manually; do not bypass authentication or access controls.
3. Obtain MRSAC Health GIS layer metadata, geometry service endpoints, coordinate reference system, last update, reuse terms and downloadable formats from the portal owner.
4. Download and hash the exact IDSP Week 33 2025 PDF; retain page 25 and parse all table headers/continuation pages.
5. Download the Nanded NFHS-6 district factsheet and extract only district-level indicators with denominators and uncertainty.
6. Verify Collector directory entries against dated facility schedules and official facility identifiers.
7. For every source capture publisher, landing URL, final URL, title/edition, publication date, reporting period, retrieval timestamp, SHA-256, format, reuse terms and extraction locator.

## Interpretation constraints

- HMIS indicators describe administrative reporting, not necessarily all people or all care delivered.
- A blank, suppressed, absent row and reported zero are different states.
- Monthly observations are not additive unless the indicator is a flow and reporting definitions permit aggregation.
- Taluka-level HMIS is not village-level evidence.
- A portal map symbol is not enough to verify a facility's current location or service.
- IDSP weekly bulletins describe event episodes, not annual disease incidence.
- NFHS estimates are survey estimates, not facility patient counts or village estimates.

## Priority A/B — newly discovered open geospatial repositories (19 December 2026)

| Source | Contents for Nanded | Status / caveats | Link |
|---|---|---|---|
| `ramSeraph/indian_admin_boundaries` (`districts`, `subdistricts`) | `LGD_Districts.parquet` (`dist_lgd=485`, `dtcode11=511`), `LGD_Subdistricts.parquet` (16 valid Nanded talukas, `4095–4110`) | Extracted and validated for Milestone 1 reference display; not cadastral | https://github.com/ramSeraph/indian_admin_boundaries/releases |
| `ramSeraph/indian_admin_boundaries` (`villages`, `panchayats`, `census-2011`) | `LGD_Villages.parquet`, `SOI_villages.parquet`, `Census_Villages.parquet`, `LGD_Panchayats.parquet`, `PC11_TV_DIR.csv.7z` | Queued for Milestone 2 row-level reconciliation against 1,628 Common Village Master | https://github.com/ramSeraph/indian_admin_boundaries/releases/tag/villages |
| `datameet/indian_village_boundaries` (`mh/`) | `mh.csv` contains 1,723 Nanded rows (`district_code_2011='511'`) across subdistricts `4095–4110`; `mh1.geojson`/`mh2.geojson` | Queued for Milestone 2 cross-check; verify count vs 1,628 LGD and 1,620 supplied archive | https://github.com/datameet/indian_village_boundaries/tree/master/mh |
| `ramSeraph/indian_facilities` (`health`) | `Datagov_NIN_Health_Facilties_2025.parquet`, `NHP_Hospital_Directory_2025.parquet`, `Bharatmaps_Health_Centers.parquet`, `NCOG_SOI_Hospitals.parquet`, `NCOG_SOI_Dispensaries.parquet`, `GatiShakti_ICDS_Anganvadis.parquet`, `Bhuvan_SISDP_Anganwadis.parquet`, `Datagov_NHP_Blood_Banks_2015.parquet`, `LivingAtlas_Health_Facilities.parquet` | Discovery leads for Milestone 3; reconcile against official branch registers and primary PDFs before mapping | https://github.com/ramSeraph/indian_facilities/releases/tag/health |
