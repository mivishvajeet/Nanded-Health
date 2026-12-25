# Milestone 15 — Primary IIPS NFHS-5 PDF Proof, HeiGIT Road Travel-Time & OSM 2026-11-27 Audit

Date: 2026-12-25  
Branch: `feat/m15-iips-nfhs5-access-and-osm2026`

## 1. Primary IIPS NFHS-5 Nanded PDF Verified (`SHA-256` Checked)
- Discovered via `yashveeeeeeer/india-geodata` (`health-nfhs5-districts`):
  - **`nfhs5-districts.csv` (`12` indicators, `2019–20`):** **`12/12` exact match** against our `104`-row [nfhs5-nanded.json](../data/curated/indicators/nfhs5-nanded.json) (no extra indicators).
  - **Archived primary IIPS PDF** (`6` pp., `857 KB`, `%PDF-1.5`, SHA-256 **`1c297de6f88fdcad5609519ad3a00372c96728878738a07b2426dd3829ce9b1f`**): resolves our earlier `rchiips.org` 404 blocker.
  - **15/15 key rows verified verbatim**, including **`#12` Health Insurance = `15.7%`** (`NFHS-4 = 18.9%`), formally proving our NFHS-5 table is faithful to the primary PDF while the provisional NFHS-6 sheet's `18.8%` comparative column remains flagged pending the primary NFHS-6 PDF.

## 2. HeiGIT / HDX Road Travel-Time to Hospitals (`Feb 2026`, `CC BY-SA`)
- Curated [heigit-travel-time-2026.json](../data/curated/indicators/heigit-travel-time-2026.json) from `heigit-india-access-2026-02` (`health-district-shares.csv` + `hospital-access.csv`):
  - **Nanded cumulative modeled reach (`3.78M` 2026 grid pop.):** `10m: 0.0%`, `20m: 1.14%`, **`30m: 6.48%`**, `40m: 31.61%`, `50m: 52.51%`, **`60m: 71.27%`**, `90m: 97.26%`, `120m: 100.0%`.
  - Benchmarked against **Latur (`30m: 43.75%`)**, **Parbhani (`15.05%`)**, **Hingoli (`60m: 18.81%`)**, **Yavatmal (`30m: 17.54%`)**, and **Pune (`30m: 95.27%`)**.
  - **Mandatory OSM-completeness caveat:** `primary-access.csv` has **`0` rows for Nanded**, and HeiGIT models strictly against OSM-mapped hospitals — severe OSM building-polygon under-mapping exaggerates apparent travel time vs real-world government hospitals.
- Wired into [IndicatorsPage.tsx](../src/pages/IndicatorsPage.tsx).

## 3. `osm-healthcare-2026-11-27.geojson` Audit (`6,855` India Building Polygons)
- **`38`** building polygons inside Nanded bbox (`[76.8, 18.2, 78.5, 20.0]`) — nearly all belong to neighbouring **Hingoli, Basmath, Nizamabad, and Udgir**.
- **`0` quarantined Nanded rows rescued** (discarded substring false positive `Talni` vs `Nizamabad`), and no building polygon exists for **Government Ayurved College Nanded** or **SDH Wadi Budruk**.

## 4. Next Queued Steps (Milestone 15, Parts 2 & 3)
- `water/village-taps` (`india-village-taps-2026-12`, `38.6 MB` CSV — May 2024 JJM archive): stream/filter Nanded rows onto `1,588` LGD revenue villages.
- `water/groundwater-quality` (`india-groundwater-quality-2026-12`, `15.2 + 14.6 MB` Parquet): clip fluoride/nitrate/arsenic/TDS/pH samples inside Nanded.
