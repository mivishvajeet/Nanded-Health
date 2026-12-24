# Milestone 9 — 2021–2026 IDSP Archive, NFHS-6 Confirmation, Facility Repairs & QA Fixes

Date: 2026-12-21  
Branch: `feat/product-ux-multipage-and-deep-data`

## 1. Expanded Official IDSP Archive Scan (`220` of `~820` PDFs)

- Indexed all **820** weekly PDF links on `idsp.mohfw.gov.in/index4.php?lang=1&level=0&linkid=406&lid=3689` by year (`2009–2026`).
- Scanned **100% of 2021–2026** (`41` in 2026, `39` in 2025, `1` in 2024, `35` in 2023, `52` in 2022, `52` in 2021 — **`220` PDFs total**; 3 transient errors in 2021–2022).
- Added **19 new verified Nanded outbreak records** (`15` from 2023/2025 + `4` from 2021–2022), bringing the total to **29 verified Nanded IDSP records** (`24` distinct LGD villages/towns, `25` polygon-joined records, `4` honestly unmapped localities: `Amarabad Tanda 544651`, `Chainapur Tanda`, `Amraabad Deglur`, and `PO-Rahati` homonym).
- **Primary-source QA catches preserved transparently:**
  - **Excluded** `MH/NAN/2025/27/1208` (2025 W27, p. 13): mis-labeled `Maharashtra / Nanded` by IDSP, actually `"Village Nemach, PHC Jaitpur, Sub-District Budar, District Shahdol"` (Madhya Pradesh).
  - **Excluded** `Nandurbar` (`MH/NAN/...`) rows and `Latur` rows tested at `Sentinel Testing Lab Nanded`.
  - **Preserved verbatim typo prefix** `MH/KAJ/2022/50/995` (2022 W50, p. 5 — Biloli, `Shimpala`, `121` Salmonella ADD cases).
  - **Preserved verbatim internal lab contradiction** in `MH/NAN/2023/45/1631` (Manatha, Hadgaon, 6 cases, 1 death: states both `"all 6 blood samples ... negative"` and `"death ... (dengue IgM ELISA positive)"`).
  - **Separated FDA food samples** (`56` / `11` positive) in `MH/NAN/2022/38/769` (`Jaldhara`) from human clinical cases.

## 2. NFHS-6 Official Release & NFHS-5 Polarity Audit

- Downloaded official IIPS PDF (`nfhs6 fact sheet compendiums release writeup for website FINAL 21aug26.pdf`): confirms **NFHS-6 (2023–24)** fieldwork ran **May 2023 – December 2024** across 715 districts; India/State compendium released **29 May 2026**; **Maharashtra District Fact Sheet Compendium released 21 August 2026** behind guest login at `https://www.nfhsiips.in/nfhsuser/publication.php` (no login bypass performed).
- Attempted primary NFHS-5 PDF check at `https://rchiips.org/nfhs/NFHS-5_FCTS/MH/Nanded.pdf` → HTTP `404` (still queued via alternative official mirror).
- **Fixed 5 inverted NFHS-5 polarity bugs** caught during screenshot review of `#/indicators`: `#34` (neonatal tetanus protection), `#62` (diarrhoea ORS), `#63` (diarrhoea zinc), `#64` (diarrhoea care-seeking), and `#66` (fever/ARI care-seeking) corrected from `lower_better` → `higher_better` with automated test coverage in `src/__tests__/indicators.test.ts`.

## 3. Facility Repairs & Anganwadi Exclusion Audit

- Promoted **2 more** quarantined facilities verified in `LivingAtlas` + point-in-polygon checked inside their reported LGD talukas:
  - `NIN-56917` **`NDMC Arabgalli`** (`urban_centre`) → `19.142878, 77.32874` inside `Nanded (4100)` → `802737 Nanded Waghala (M Corp.)`.
  - `NIN-120343` **`Shahapur`** (`subcentre`, Deglur) → `18.606596, 77.633182` inside `Deglur (4110)` → `545626 Shahapur`.
  - Updated totals: **507 mapped**, **114 cross-repaired**, **344 cross-verified**, **86 quarantined** (`28` non-Nanded border points in bbox + `58` unresolved/ambiguous/duplicate Nanded rows incl. duplicate `RH Naigaon` in Mukhed, `Kalambar`, and `Rahati` homonyms).
- `OSM Nominatim` returned `[]` for `Government Ayurved College, Vazirabad, Nanded` and `Arab Galli Nanded`; `Kapsi Bk Loha` returned `Kapsi Kh` (not promoted to avoid mixing `Bk/Kh`).
- Wrote [`data/reports/anganwadi-exclusion-audit.json`](../data/reports/anganwadi-exclusion-audit.json) documenting all **48 excluded Anganwadis** (every single one carries a non-Nanded LGD subdistrict code such as Yavatmal `4086/4087/4089`, Hingoli `4114/4115`, or Telangana/Andhra `4527/5043`).

## 4. Visual Audit & UI Fixes

- Captured headless Chrome screenshots of `#/diseases`, `#/indicators`, `#/resources`, and `#/map`:
  - Fixed `.lib-status-dot.pending` CSS collision on `#/resources` (was inheriting legacy `.pending { padding: 11px; }` box styling).
  - Replaced `CountUp` on `#/diseases` KPI hero with instant numerals (`29`, cases, deaths, lab samples) so values never display mid-roll.
  - Added dynamic multi-year filter pills (`All | 2021 | 2022 | 2023 | 2025 | 2026`) and disease colors (`Cholera`, `Measles`, `AES`, `Scrub Typhus`) on `#/diseases`.
- Confirmed `Nanded-Health-Research.zip` is **absent** from the workspace.

## 5. Remaining Open Queue

- Pre-2021 IDSP archives (`~600` older PDFs, 2009–2020) and `3` transient 2021–2022 errors.
- NFHS-6 Maharashtra District Compendium download via guest login on `nfhsiips.in/nfhsuser/publication.php` and primary NFHS-5 PDF spot-check.
- Verified campus coordinate for `Government Ayurved College, Nanded` and `58` remaining Nanded quarantined facility rows.
- Monthly HMIS OPD/IPD/delivery tables, SHSRC reports, DHAP/GR PDFs, and Marathi press archives.
- Row-level diff against `Nanded-Health-Research.zip` (not present in workspace).
- Pushing local branches `feat/map-icons-keyless-basemap-and-simple-ux` and `feat/product-ux-multipage-and-deep-data` (awaiting explicit user approval).
