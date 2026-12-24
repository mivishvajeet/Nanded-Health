# Milestone 12 — Provisional NFHS-6, GMC Nanded 2025–26 PDFs, HMIS 2017–19, WASH/Context Layers & PubMed Evidence

Date: 2026-12-23  
Branch: `feat/nfhs6-gmc2026-wash-and-pubmed`

## 1. NFHS-6 (2023–24) Provisional Nanded & 4-Round MH/India Benchmarks
- Curated [nfhs6-nanded-provisional.json](../data/curated/indicators/nfhs6-nanded-provisional.json):
  - **`93` Nanded NFHS-6 (2023–24) provisional rows** from `nabinpatra007/nfhs6-district-data-india` (independent compilation of IIPS PDFs; **NOT** official primary IIPS release — guest login on `nfhsiips.in` was not bypassed).
  - **`74` harmonized Maharashtra & India 4-round series (`NFHS-3 → 4 → 5 → 6`)** from Pakhare et al. (`DOI 10.5281/zenodo.20460014`).
  - Explicitly warns that NFHS-6 omits anaemia rows present in NFHS-5 (`104` → `93`) and renumbers rows — matched by text/definition, never by `num`.
  - Preserves **`#7` Health Insurance conflict verbatim** (`18.8%` NFHS-5 printed in provisional sheet vs `15.7%` in `nfhs5-nanded.json`; NFHS-6 = `16.3%`).
- Wired into [IndicatorsPage.tsx](../src/pages/IndicatorsPage.tsx) alongside a bug fix removing a stray duplicate `useMemo` hook inside `.map()`.

## 2. Dr. S.C. GMC Nanded Primary 2025–26 PDFs (`drscgmcnanded.in`)
- Curated [gmc-nanded-rti-2025-26.json](../data/curated/facilities/gmc-nanded-rti-2025-26.json) from 4 live primary PDFs (plus 1 scanned RTI-officers PDF reviewed):
  - **Blood Centre Form 26G licence `BBF28C2025MH000072`** (old `AD/BB/039`, Site ID `MH0001167`, valid `2026-01-22` to `2031-01-21`, 6 authorized components, **16 aggregate technical staff**; no personal names).
  - **Citizen Charter (24×7)**: Dean `02462-229274`, Emergency `02462-235712/13`, 24×7 lab/radiology/blood bank/generator.
  - **Marathi RTI Budget `2210 2481`** (transcribed visually from rendered PDFKit pages `col_p129/131/132.png`; legacy Devanagari fonts prevent plain text extraction):
    - **FY 2023–24 full year:** `₹87.62 cr` sanctioned / `₹81.04 cr` spent / **`₹6.59 cr` surrendered** (led by `₹5.85 cr` salaries & `₹47.06 L` contractual; capital machinery `4210 1629` = `₹0`).
    - **FY 2024–25 Apr–Nov partial year:** `₹81.56 L` routed to Haffkine (`Materials & Supplies`), `₹2.40 cr` machinery printed *निरंक* (nil spent), Minor Works locked, **Sickle Cell Unit `2210 E 016` = `₹0` spent**.
  - **Privacy & bed-conflict audit:** `col_p119.png` / `hosp_p136` / `hosp_p180` are individual salary/nurse rosters and are intentionally excluded. Numerals resembling `1080/1100/1200` on those budget pages are rupee amounts, so the `~750 vs ~1,080` bed count conflict remains open.
- Wired into [EducationPage.tsx](../src/pages/EducationPage.tsx).

## 3. Historical Maharashtra HMIS (`FY 2017–18` & `2018–19 Apr–Dec provisional`)
- Curated [nanded-hmis-2017-19.json](../data/curated/activity/nanded-hmis-2017-19.json) (`54` paired Nanded vs Maharashtra indicators from `dhavalpotdar/Analyzing-HMIS-Data-Maharashtra`, `master` branch):
  - Total OPD **`2,199,314`** (`1,992,229` Allopathic + `207,085` AYUSH), Dental OPD `38,854`, IPD `164,106`, Major/Minor ops `6,628 / 10,410`, Reported deliveries `48,418` (`32,093` public, `16,240` private, `85` home), C-sections (`5.5%` public / `10.1%` private), Live births `48,269`, Still births `309`, Fully immunized 9–11m `34,080`, Maternal deaths `16`, Infant deaths `375`.
  - **DQ flags kept verbatim:** `FBMDR = 0` despite 16–21 maternal deaths; hysterectomy share dropped `26.3% → 0.1%`. Explicitly labeled **historical Apr–Dec provisional**, never current 2025–26 activity.
- Wired into [FacilitiesPage.tsx](../src/pages/FacilitiesPage.tsx).

## 4. `ramSeraph/indian_facilities` Support & One Health Layers + 10 Verified PubMed PMIDs
- Curated [nanded-support-layers.json](../data/curated/context/nanded-support-layers.json) via DuckDB `ST_Within` strictly inside Nanded's 16 LGD talukas (`285` points, separate from `508` core facilities):
  - `95` SBM waste plants, `87` SBM public toilets, `55` SoI veterinary hospitals, `16` dumpsites, `15` landfills, `16` Bharatmaps tribal welfare schools, `1` GatiShakti CCI (personal/contact fields stripped).
  - Checked zero-coverage national releases explicitly documented: `Bhuvan_SISDP_Anganwadis = 0`, `GatiShakti_Palna_Creches = 0`.
- Added **10 NCBI E-utilities verified PubMed PMIDs** (`37636191`, `37323752`, `30539897`, `28770429`, `27185977`, `26591951`, `21528792`, `21727682`, `21073036`, `15981441`) to [sources.json](../data/catalog/sources.json) and routed `PUBMED-` → **Research Publications** (and `VET` → **Healthcare Infrastructure**) in [ResourcesPage.tsx](../src/pages/ResourcesPage.tsx).

## 5. Remaining Queued Work
- Official IIPS NFHS-6 PDF spot-check (once guest-login PDFs are supplied/unlocked) and `~750 vs ~1,080` GMC bed count primary confirmation.
- `overture_places_india.parquet` DuckDB range check for Government Ayurved College Nanded campus pin + remaining `57` Nanded quarantined facility rows.
- Current `2024–26` monthly HMIS OPD/IPD tables, NWCMC PDFs, SHSRC reports, and `Nanded-Health-Research.zip` diff (when supplied).
- Merge feature branches into `main` (with user approval) and enable GitHub Pages (`Settings → Pages → GitHub Actions`).
