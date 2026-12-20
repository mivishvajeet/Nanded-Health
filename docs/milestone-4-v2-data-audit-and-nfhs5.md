# Milestone 4 — v2 Cross-Source Data Repair, Census 2011 Reconciliation & NFHS-5 Integration

**Date:** 2026-12-20  
**Branch:** `feat/atlas-visual-polish-and-charts`  
**Status:** Verified locally (`typecheck`, `test`, `build`, `validate_data_catalog.py`); remote browser screenshot verification pending Chrome remote debugging.

## 1. Forensic Bugs Discovered in v1 & Fixed in v2

| Issue in v1 | Root cause | Fix in v2 |
| --- | --- | --- |
| Severe under-coverage in `NIN 2025` (e.g., Hadgaon had only 2 pins; Bhokar had 1; `PHC Moghali` placed in Hingoli at `77.41152, 19.72631`) | `DATAGOV-NIN-2025` contains systematically corrupted/placeholder coordinates (`77.18133, 19.10464` Loha point reused for Nanded NDMC clinics; Deglur town centroid reused for Markhel; Telangana points for border villages) | Cross-repaired **110** broken NIN coordinates using **Bharatmaps** (`87` direct + co-located campus fixes) and **LivingAtlas** (`2`: `NDMC Hyderbagh`, `NDMC Jangamwadi`). Original flagged NIN coordinates are preserved in `nin_orig_coord_flagged`. |
| Duplicate Sub-Centres in Bharatmaps (exact `0.00 km` overlap, e.g., duplicate Malegaon rows) | Upstream NIC/Bharatmaps duplication | Deduplicated **17** Bharatmaps rows (`430 → 413`) and **1** NIN spelling duplicate (`nin_duplicates_removed: 1`). |
| Misleading shared-coordinate warning on legitimate PHC + Sub-Centre campuses | Single flag `shared_coord_count > 1` conflated campus co-location with street/area geocoding | Split into **`co_located_phc_sc`** (**27** pairs / **54** rows, informational note) vs **`shared_coordinate_in_taluka`** (**8** clusters / **23** rows, caution banner). |
| Distorted `facilities_per_100k` rate in Nanded taluka (~4× too high) | v1 divided combined urban + rural facility counts by rural-only village polygon sum (~170k) | Replaced with exact verified Census 2011 PCA denominators (`total_pop_2011`, `rural_pop_2011`, `urban_pop_2011`), summing exactly to `3,361,292`. Added separate `rural_phc_sc_per_100k_rural` (PHCs + Sub-Centres per 100k rural population). |
| Wrong urban population figures from earlier web snippet | Search snippets misstated Nanded/Hadgaon/Bhokar/Mudkhed urban counts | Parsed `census2011.co.in` subdistrict tables directly; sums match `nanded.gov.in` official totals exactly (`3,361,292 = 2,447,394 rural + 913,898 urban`). |
| Ambiguous NFHS-5 rows 86–97 | Blood sugar and blood pressure rows had identical labels across sexes | Explicitly disambiguated with `Women —` (`86–88`, `92–94`) and `Men —` (`89–91`, `95–97`). |
| `Andbori` assumption check | Initially suspected the two remaining `Andbori` records in Kinwat were duplicates | Verified against LGD village index: Kinwat has **two** distinct revenue villages — `544309` `Andhbori  (Chi.)` (`BM-40127`) and `544376` `Andhbori (I.)` (near `NIN-137961`) — **25.7 km apart**. Both kept. |
| Raw source naming vs display naming | Mixed casing/typos (`R H Mahoor`, `Mudkhed` without `RH` prefix) | Cleaned display `name` while preserving original string in `source_name_raw` (32 populated rows). |

## 2. v1 → v2 Facility Register Summary

- **Mapped facilities:** `335` → **`503`** (`schema_version: 2`)
- **Cross-repaired from Bharatmaps / LivingAtlas:** **`110`** (all originally `DATAGOV-NIN-2025`)
- **Multi-source cross-verified:** **`340`**
- **Quarantined anomalies:** `199` → **`90`** (`28` non-Nanded taluka in bbox, `38` taluka mismatch, `24` outside district)
- **By category:**
  - `medical_college`: 1 · `district_hospital`: 1 · `women_hospital`: 1 · `sdh`: 4 · `chc_rh`: 11
  - `phc`: **70** (vs 68 in RHS 2022–23) · `urban_centre`: **11** · `subcentre`: **375** (vs 377 in RHS 2022–23, 99.5%)
  - `blood_bank`: 3 (2015 dir.) · `directory_hospital`: 25 (`beds='0'` normalized to `null`) · `other`: 1
- **By source:** `DATAGOV-NIN-2025`: 415 · `RAMSERAPH-BHARATMAPS-HEALTH`: 60 · `DATAGOV-NHP-HOSPITALS-2025`: 25 · `DATAGOV-NHP-BLOODBANKS-2015`: 3
- **Notable repairs:**
  - **`NIN-41860` PHC Moghali** → Bhokar (`4102`), village **`544884` `Ilegaon Patti Bhokar`** (SOI: `Elegaon`), original NIN Hingoli coord `[77.41152, 19.72631]` archived.
  - **`NIN-94402` PHC Markhel** → Deglur (`4110`), village **`545674` `Markhel`** (`co_located_phc_sc`), original Deglur centroid `[77.57627, 18.54587]` archived.
  - **`NIN-42443` NDMC Hyderbagh** & **`NIN-168254` NDMC Jangamwadi Municipal Hospital** → Nanded (`4100`), repaired via `RAMSERAPH-LIVINGATLAS-HEALTH` (original Loha placeholder `[77.18133, 19.10464]` archived).
- **Major still-quarantined rows (`90` total):**
  - `RH Umari` (`NIN-20673`), `RH Naigaon` (`NIN-110352`, reported Naigaon → plotted Mukhed), `PHC Kalambar` (`NIN-85128`), `PHC Rahati` (`NIN-34234`), `PHC Dahelitanda` (`NIN-116122`), `PHC Kapsi` (`NIN-112186`), `PHC Umaribazar` (`NIN-105162`), `NDMC Arabgalli` (`NIN-56917`), `NDMC Sangavi` (`NIN-7679`), plus 4 neighboring-district PHCs in the bbox (`Akhada Balapur`, `Arli`, `Pahapal`, `Tembhurni`).

## 3. Verified Census 2011 Taluka Totals & v2 Facility Counts

Source: `CENSUS-2011-TALUKA-PCA` (`data/curated/geography/nanded-talukas-census2011.json`). Sums verified against `nanded.gov.in` (**3,361,292** total = **2,447,394** rural + **913,898** urban). Historical 2011 counts; post-2011 urban/NP reclassifications are not reflected.

| LGD | Taluka | Total 2011 | Rural 2011 | Urban 2011 | Urban % | v2 Mapped Facilities |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 4095 | Mahur | 99,940 | 99,940 | 0 | 0.0% | 33 |
| 4096 | Kinwat | 247,786 | 207,732 | 40,054 | 16.2% | 78 |
| 4097 | Himayatnagar | 109,727 | 109,727 | 0 | 0.0% | 22 |
| 4098 | Hadgaon | 259,986 | 232,553 | 27,433 | 10.6% | 34 |
| 4099 | Ardhapur | 109,332 | 109,332 | 0 | 0.0% | 14 |
| 4100 | Nanded | 719,188 | 137,229 | 581,959 | 80.9% | 74 |
| 4101 | Mudkhed | 115,696 | 92,179 | 23,517 | 20.3% | 21 |
| 4102 | Bhokar | 138,313 | 105,414 | 32,899 | 23.8% | 12 |
| 4103 | Umri | 99,019 | 85,518 | 13,501 | 13.6% | 13 |
| 4104 | Dharmabad | 96,776 | 63,035 | 33,741 | 34.9% | 13 |
| 4105 | Biloli | 170,159 | 140,476 | 29,683 | 17.4% | 29 |
| 4106 | Naigaon (Khairgaon) | 182,868 | 182,868 | 0 | 0.0% | 27 |
| 4107 | Loha | 241,885 | 217,760 | 24,125 | 10.0% | 23 |
| 4108 | Kandhar | 248,870 | 224,027 | 24,843 | 10.0% | 40 |
| 4109 | Mukhed | 293,885 | 266,235 | 27,650 | 9.4% | 37 |
| 4110 | Deglur | 227,862 | 173,369 | 54,493 | 23.9% | 33 |
| — | **Nanded District** | **3,361,292** | **2,447,394** | **913,898** | **27.2%** | **503** |

## 4. NFHS-5 (2019–21) vs NFHS-4 (2015–16) District Indicators

Source: `PRATAPVARDHAN-NFHS5-CSV` (`data/curated/indicators/nfhs5-nanded.json`), a secondary CSV transcription of official IIPS/MoHFW District Fact Sheets. Spot-checking against primary PDFs and retrieving NFHS-6 (2023–24) remain open.

- **Coverage:** 104 indicators · 100 with NFHS-5 values · 100 matched to Maharashtra state benchmarks · **4 suppressed** (`<25` unweighted cases, stored as `null`, never `0`): `#40`, `#68`, `#69`, `#71`.
- **Geographic scope:** District-level household survey estimates only — **never downscaled** to talukas or villages.
- **Selected highlights:**
  - `#33` 4+ ANC visits: `70.5%` → **`53.5%`** (−17.0 pp; MH `70.3%`)
  - `#42` Institutional births: `84.3%` → **`94.8%`** (+10.5 pp; MH `94.7%`)
  - `#43` Institutional births in public facility: `50.7%` → **`66.7%`** (+16.0 pp; MH `55.8%`)
  - `#49` Fully vaccinated (12–23 mo): `51.1%` → **`75.7%`** (+24.6 pp; MH `73.5%`)
  - `#73` Under-5 stunting: `40.4%` → **`36.0%`** (−4.4 pp; MH `35.2%`)
  - `#74` Under-5 wasting: `20.1%` → **`19.0%`** (−1.1 pp; MH `25.6%`)
  - `#81` Child anaemia (6–59 mo): `53.6%` → **`76.1%`** (+22.5 pp; MH `68.9%`)
  - `#84` Women anaemia (15–49 yr): `47.5%` → **`57.3%`** (+9.8 pp; MH `54.2%`)
  - `#12` Household health insurance coverage: `18.9%` → **`15.7%`** (−3.2 pp; MH `20.0%`)
  - `#88` / `#91` Elevated blood sugar (or med): Women **`9.1%`** (MH `12.4%`) · Men **`12.1%`** (MH `13.6%`)
  - `#94` / `#97` Elevated blood pressure (or med): Women **`16.7%`** (MH `23.1%`) · Men **`17.3%`** (MH `24.4%`)
  - `#102` Men tobacco use (15+ yr): **`36.7%`** (MH `33.8%`)

## 5. Remaining Open Gaps & Next Steps

1. **Primary PDF verification:** Spot-check `nfhs5-nanded.json` against IIPS official Nanded District Fact Sheet PDF; retrieve NFHS-6 (2023–24) once published.
2. **Quarantined 90 facilities:** Verify authoritative coordinates for `RH Umari`, `RH Naigaon`, `PHC Kalambar`, `PHC Rahati`, `PHC Dahelitanda`, `PHC Kapsi`, `PHC Umaribazar`, `NDMC Arabgalli`, and `NDMC Sangavi`.
3. **Unreconciled source zip:** `Nanded-Health-Research.zip` is absent from the workspace, so row-level diffing against the 1,620-feature / 1,628-village Common Village Master remains pending.
4. **Additional public-health datasets:** Anganwadis (`GatiShakti` / `Bhuvan SISDP`), `LGD_Panchayats` Marathi local names, SHSRC/HMIS hospital activity, GMC Nanded disclosures, medical education register, and multi-week IDSP archive.
5. **Visual verification:** Live browser screenshots remain blocked until Chrome remote debugging is enabled (`chrome://inspect/#remote-debugging`).
