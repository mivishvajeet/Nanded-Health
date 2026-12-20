# Nanded Healthcare Atlas — Evidence-Backed Case Study

**District:** Nanded (LGD `485` · Census 2011 `511`), Maharashtra  
**Edition:** 20 December 2026 (`feat/map-icons-keyless-basemap-and-simple-ux`)  
**Companion interactive view:** *Interactive Data Case Study* & *Inside the Research Machine* sections in the web atlas.

---

## Executive Summary

Public-health information for an Indian district rarely fails because zero data exists — it fails because the data is **fragmented, mis-located, inconsistently named, and difficult for ordinary citizens to read**. Across **27 registered sources** and **10,000+ audited raw rows** (`1,660` LGD village rows, `1,609` Census 2011 village rows, `1,723` DataMeet rows, `~611` facility records, `4,169` Anganwadi rows, `104` NFHS-5 indicators, and `6` AISHE health-college records), Nanded Healthcare Atlas turns disconnected portals into a single verifiable map.

---

## Chapter 1 — One District, Two Very Different Worlds

- **Total population (Census 2011 PCA, verified vs `nanded.gov.in`):** **`3,361,292`** (`2,447,394` rural + `913,898` urban, `27.2%` urban).
- **Sharp urban–rural divide:**
  - **Nanded taluka (`4100`):** `719,188` total — **`80.9%` urban** (`581,959` urban vs `137,229` rural).
  - **Four 100% rural talukas:** Mahur (`99,940`), Himayatnagar (`109,727`), Ardhapur (`109,332`), Naigaon (Khairgaon) (`182,868`).
- **Statistical trap uncovered:** Dividing combined urban + rural facility counts by rural-only village polygons inflated Nanded taluka's apparent per-100k rate roughly **4×**. Replacing denominators with verified PCA totals fixed the distortion; rural PHCs + Sub-Centres are now compared apples-to-apples against rural population only.

---

## Chapter 2 — The Hidden Frontline (`503` Health Centres + `4,121` Anganwadis)

- **Mapped healthcare facilities (`schema_version: 2`):** **`503`** (`1` Medical College, `1` District Hospital, `1` Women's Hospital, `4` SDHs, `11` CHC/RH, `70` PHCs, `11` Urban Centres, `375` Sub-Centres, `3` historical 2015 Blood Banks, `25` NHP Directory Hospitals, `1` admin/other).
- **Official benchmark check (MoHFW RHS 2022–23, p. 104):** Sub-Centres reach `375 / 377` (**99.5%**), PHCs `70 / 68` (2025 vs 2022–23 editions), SDHs `4 / 4`.
- **PM GatiShakti / ICDS Anganwadis:** **`4,169`** raw Nanded-matched records → **`4,121` verified inside LGD talukas `4095–4110`** (`3,995` joined directly to **`1,066` LGD revenue villages**; **`48` bad cross-district geocodes excluded**). Leading talukas: Nanded (`522`), Kinwat (`454`), Mukhed (`417`), Hadgaon (`362`), Loha (`347`), Kandhar (`305`).

---

## Chapter 3 — The Broken-Data Detective Story (`110` Pins Repaired, `90` Quarantined)

Raw `NIN 2025` coordinates contained severe systematic errors:
- Hadgaon displayed only `2` valid pins and Bhokar only `1`.
- **`NIN-41860` PHC Moghali** was placed in **Hingoli** (`77.41152, 19.72631`). Cross-checking Bharatmaps restored it into **`544884` `Ilegaon Patti Bhokar` (Bhokar)**.
- **`NIN-42443` NDMC Hyderbagh** and **`NIN-168254` NDMC Jangamwadi Municipal Hospital** sat on a **Loha placeholder** (`77.18133, 19.10464`). LivingAtlas restored both to Nanded city.
- **`NIN-94402` PHC Markhel** sat on the Deglur town centroid (`77.57627, 18.54587`) and was restored to Markhel village (`545674`).
- **Two genuine Andhbori Sub-Centres preserved:** `BM-40127` (`544309` `Andhbori (Chi.)`) and `NIN-137961` (near `544376` `Andhbori (I.)`) sit **25.7 km apart** in two distinct Kinwat villages.
- **Quarantine discipline:** **`90` unresolved anomalies** (`28` non-Nanded talukas in bbox, `38` taluka mismatches incl. `RH Umari` & `RH Naigaon`, `24` outside district) remain excluded from map pins rather than guessed.

---

## Chapter 4 — The Mother & Child Paradox (NFHS-5 `2019–21` vs NFHS-4 `2015–16`)

*District-level household survey estimates — never downscaled to talukas or villages. Secondary CSV mirror (`pratapvardhan/NFHS-5`) pending primary IIPS PDF spot-check.*

| Indicator | NFHS-4 (`2015–16`) | NFHS-5 (`2019–21`) | Change | Maharashtra (`NFHS-5`) | Direction |
| --- | ---: | ---: | ---: | ---: | --- |
| `#49` Fully vaccinated toddlers (12–23 mo) | 51.1% | **75.7%** | **+24.6 pp** | 73.5% | Better than MH |
| `#43` Public hospital births | 50.7% | **66.7%** | **+16.0 pp** | 55.8% | Better than MH |
| `#42` All institutional births | 84.3% | **94.8%** | **+10.5 pp** | 94.7% | Matches MH |
| `#33` 4+ antenatal check-ups | 70.5% | **53.5%** | **−17.0 pp** | 70.3% | **Behind MH** |
| `#81` Child anaemia (6–59 mo) | 53.6% | **76.1%** | **+22.5 pp** | 68.9% | **Worse than MH** |
| `#84` Women anaemia (15–49 yr) | 47.5% | **57.3%** | **+9.8 pp** | 54.2% | **Worse than MH** |
| `#73` Under-5 stunting | 40.4% | **36.0%** | **−4.4 pp** | 35.2% | Slight gap |
| `#12` Household health insurance | 18.9% | **15.7%** | **−3.2 pp** | 20.0% | **Low / behind MH** |

**Core policy takeaway:** Delivery access and routine vaccination surged, yet **antenatal continuity (`−17.0 pp`) and anaemia control (`76.1%` child anaemia)** moved sharply in the wrong direction. Four indicators (`#40`, `#68`, `#69`, `#71`) have `<25` unweighted cases and remain explicitly suppressed (`null`).

---

## Chapter 5 — Outbreak Precision: Elegaon, IDSP Week 33 (`2025`)

- Event **`MH/NAN/2025/33/1525`**: **10 reported Chikungunya cases**, **0 deaths**, **6 serum samples tested (`6` positive IgM ELISA)**.
- **Strict epidemiologic rule:** Those **6 positive samples are laboratory tests, NOT 6 additional cases**.
- **Homonym disambiguation:** Nanded contains three similarly named villages across Ardhapur (`544664`), Dharmabad (`544967`), and Bhokar (`544884`). Gram Panchayat matching (`ELEGAON (P.B.)`) locks strictly onto **`544884` `Ilegaon Patti Bhokar`**, immediately adjacent to repaired `PHC Moghali`.

---

## Open Gaps & Research Next Queue

- **0** news clippings / **0** scanned document images currently ingested (explicitly shown as `0` in the Source Pipeline — zero fabricated counts).
- Pending primary PDF retrievals: IIPS NFHS-5 primary PDF spot-check, NFHS-6 (when published), IDSP **Harbal (Kandhar)** fever investigation PDF, **Government Ayurved College, Nanded** (`gacnanded.com`, est. 1956), SHSRC/HMIS hospital activity, and `Nanded-Health-Research.zip` row-level diff.
- Remaining **`90` quarantined facility rows** and **`48` excluded Anganwadi geocodes**.
