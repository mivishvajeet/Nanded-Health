# Milestone 13 — 2026 Authorised Hospitals (SDH/RH Shifts), CHO Vacancies & HomePage Sync

Date: 2026-12-24  
Branch: `feat/pr13-2026-cho-sdh-and-overture`

## 1. Surfacing PR #13 Curated Datasets on `#/facilities`
Wired three previously unreferenced datasets merged from PR #13 (`origin/main`) into [FacilitiesPage.tsx](../src/pages/FacilitiesPage.tsx) with interactive charts and explicit caveats:

- **April 2026 Maharashtra Yatra Authorised Institutions (`21` records, `YATRA-MH-AUTHORISED-HCF-2026`):**
  - Lists **`1` District Hospital + `9` Sub-District Hospitals + `11` Rural Hospitals** vs MoHFW RHS 2022–23 (`1 DH + 4 SDH + 14 rural CHC`).
  - Side-by-side comparison highlights **4 NIN 2025 RHs listed as SDHs** (`Biloli`, `Himayatnagar`, `Kandhar`, `Loha`), **3 NIN 2025 PHCs listed as RHs** (`Ardhapur`, `Malegaon`, `Kundalwadi`), and **`SDH Wadi`** (corroborated via news/tender searches as the new 100-bed Wadi Budruk SDH, Nanded North).
  - Kept strictly as *administrative corroboration pending primary Public Health Department GR confirmation*; unstated talukas & coordinates remain `null` (`map_eligibility: false`).
- **November 2026 Ayushman Arogya Mandir Sub-Centre CHO Vacancies (`39` records, `NHM-MH-AAM-SC-VACANCY-2026`):**
  - Interactive bar chart reveals **`35` of `39` (`89.7%`)** advertised CHO counselling vacancies sit in **`Kinwat (18)` and `Mahur (17)`** tribal talukas (remaining: Deglur `2`, Biloli `1`, Kandhar `1`), with `10` exact matches against the 2025 partial vacancy list.
  - Explicitly separated from the `377` functional Sub-Centre aggregate (RHS 2022–23); CHO counselling vacancy ≠ facility closure or district vacancy rate.
- **February 2025 ZP Nanded CHO Roster Reconciliation (`39` records):**
  - Toggleable audit table (`17` exact matches / `22` manual-review candidates across `376` mapped Sub-Centres; `39/39` own building; `10` tribal / `29` non-tribal).

## 2. Live OSM/Photon Verification (Honest Nulls Retained)
- Queried `photon.komoot.io` for `Government Ayurved College Nanded`, `Ayurved College Vazirabad Nanded`, `Sub District Hospital Wadi Nanded`, `Wadi Budruk Hospital Nanded`, `Rural Hospital Ardhapur`, `Rural Hospital Kundalwadi`, and `Rural Hospital Malegaon`:
  - Confirmed existing mapped towns (`SDH Degloor N/7210929645`, `RH Barad N/7225067225`, `RH Mudkhed N/7225067212`, `RH Loha N/7226727392`).
  - **No unambiguous distinct OSM POI** exists for **Government Ayurved College Nanded** or **SDH Wadi Budruk**, so both remain unmapped (`null` / `map_allowed: false`).
- Note: DuckDB CLI / Python module is not installed locally, so `overture_places_india.parquet` HTTP range query remains queued.

## 3. HomePage Copy Sync & Quality Hardening
- Replaced 6 static labels in [HomePage.tsx](../src/pages/HomePage.tsx) with dynamic counts (`4,626` → `4,629`, `505` → `508`, `2021–26` → `2010–26`).
- Fixed enum-string mismatch in `FacilitiesPage.tsx` (`exact_name_and_taluka` vs `exact_name_and_taluka_match`) and literal JSX backticks.
- Extended [validate_data_catalog.py](../scripts/validate_data_catalog.py) and added [pr13-2026-updates.test.ts](../src/__tests__/pr13-2026-updates.test.ts) (`11/11` suites, `37/37` tests).
