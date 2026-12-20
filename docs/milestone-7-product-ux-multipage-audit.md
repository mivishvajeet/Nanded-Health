# Milestone 7 — Multi-Page Product Architecture, India NFHS-5 Benchmarks & Editorial Refinement

**Date:** 2026-12-20  
**Branch:** `feat/product-ux-multipage-and-deep-data` (from `a98f9bd`)  
**Status:** Verified locally (`typecheck`, `28/28` unit tests, `build`, `validate_data_catalog.py`); live visual check ready at `http://localhost:5173/`.

## 1. Milestone Audit Summary
- **Watermark check:** Zero `basemaps.cartocdn.com` or API-key references remain anywhere in `src/`, `index.html`, `vite.config.ts`, or `.env*` (verified by grep and unit test). Keyless **OpenFreeMap** vector tiles (`positron` / `fiord` / `liberty`) with **Esri** Light/Dark Gray fallback remain active.
- **Unmerged remote branches preserved untouched:** `origin/data/government-phc-register-baseline`, `origin/data/registry-and-idsp-ingestion`, `origin/data/rh-chc-sdh-register`, `origin/data/subcentre-register-baseline`, `origin/data/urban-health-facility-register`, `origin/docs/*`.
- **Single-page clutter resolved:** Replaced the vertically stacked dashboard with a calm, client-side hash-routed **10-page publication** (`#/` Home, `#/map`, `#/indicators`, `#/facilities`, `#/diseases`, `#/case-studies`, `#/nutrition`, `#/education`, `#/resources`, `#/about`).
- **Continuous decorative loops removed:** Disabled looping pulse rings (`pulse-ring`) and removed continuous flowing pipe illustrations from the Home page. Interactions respond strictly to user clicks/hover/selection while honoring `prefers-reduced-motion`.

## 2. Deepened Data & Source Register (`27 → 32` Sources)
1. **NFHS-5 India Benchmarks (`102 / 104` matched):** Enriched `data/curated/indicators/nfhs5-nanded.json` (`schema_version: 2`) from `NFHS-5-States.csv` (`state == "India"`), stripping leading indicator numbers & footnote digits so Nanded vs Maharashtra vs India displays accurately across 2019–21 & 2015–16:
   - Health insurance (`#12`): Nanded **`15.7%`** · MH `20.0%` · **India `41.0%`**
   - 4+ pregnancy check-ups (`#33`): Nanded **`53.5%`** (down from `70.5%`) · MH `70.3%` · India `58.1%`
   - Institutional births (`#42`): Nanded **`94.8%`** · MH `94.7%` · India `88.6%`
   - Full vaccination 12–23 mo (`#49`): Nanded **`75.7%`** (up from `51.1%`) · MH `73.5%` · India `76.4%`
   - Child anaemia 6–59 mo (`#81`): Nanded **`76.1%`** · MH `68.9%` · India `67.1%`
   - Women anaemia 15–49 yr (`#84`): Nanded **`57.3%`** · MH `54.2%` · India `57.0%`
2. **Government Ayurved College, Nanded (`GAC-NANDED-OFFICIAL`):** Added `PENDING-GAC` (`est. 1956`, `government`, `100` BAMS seats / `125` w/ EWS, `230` beds at attached hospital, MUHS affiliated, `map_allowed: false` pending verified coordinate).
3. **Dr. Shankarrao Chavan GMC Nanded (`GMC-NANDED-OFFICIAL`):** Added `150` MBBS seats/year (`15%` AIQ, `84%` State Merit, `1` Central), `21` departments, and preserved **conflicting bed figures (`~750` vs `~1,080` across disclosures)** transparently.
4. **Additional primary catalogued references:** `NANDED-GOV-HOSPITALS` (`nanded.gov.in` hospitals list), `IFPRI-NANDED-DNP-NFHS5` (CGSpace `10568/119934`), `NFHS-OFFICIAL-PORTAL` (`nfhsiips.in` / DHS Maharashtra `FA35`).

## 3. What Remains Pending (Honest Open Gaps)
- Primary IIPS NFHS-5 PDF spot-check and NFHS-6 (when published).
- Exact weekly bulletin PDF retrieval for **Harbal, Kandhar** fever investigation (currently shown strictly as a *discovery lead* on `#/diseases`, NOT added as a curated event).
- Authoritative coordinates for the `89` remaining quarantined facility records (after promoting `NIN-7679 NDMC Sangavi` to `943144 Sangvi Kh.` via LivingAtlas; `Kalambar` Loha vs Mukhed and `Rahati` Nanded vs Kandhar remain documented homonym conflicts, `NIN-110352 RH Naigaon` is a corrupted duplicate of mapped `NIN-109488`, and `RH Umari` remains misplaced in Hadgaon across mirrors), `48` excluded Anganwadi geocodes, and `Government Ayurved College, Nanded` (Vazirabad, PIN `431601`).
- District HMIS monthly OPD/IPD/delivery tables, SHSRC statistical publications, Maharashtra GR annexures, and Marathi press archives verified against primary circulars.
- `Nanded-Health-Research.zip` row-level diff (absent from workspace).
- Live headless browser screenshots remain blocked until Chrome remote debugging (`chrome://inspect/#remote-debugging`) is enabled.
- Legacy single-page components (`CaseStudySection.tsx`, `SourcePipelineSection.tsx`, `DataCharts.tsx`, `NfhsExplorer.tsx`) have been removed cleanly.
