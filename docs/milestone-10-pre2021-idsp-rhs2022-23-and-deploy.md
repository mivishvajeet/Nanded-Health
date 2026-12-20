# Milestone 10 — Pre-2021 IDSP Archive, RHS 2022–23 Primary Tables, Facility Repair & GitHub Pages

Date: 2026-12-21  
Branch: `feat/idsp-pre2021-hmis-and-deploy`

## 1. Full 2009–2026 Official IDSP Archive Scan (`817` of `820` PDFs — `99.6%`)

- Diagnosed why earlier archive scans skipped older links:
  - **`500`** pre-2021 links used `http://` (returned HTTP `400 Bad Request` until normalized to `https://`).
  - **`14`** links (including all **`3`** previously failed 2021–2022 bulletins) used `www.idsp.mohfw.gov.in` (DNS failed until normalized to `idsp.mohfw.gov.in`).
- Scanned all **`504`** remaining PDFs (pre-2021 + 3 fixed 2021–2022 `www.` links) with `pypdf`, hitting **`34`** PDFs (`39` pages) and leaving only **`3` unreachable URLs** (`99.6%` archive completion):
  - `https://164.100.54.41/WriteReadData/l892s/52195839271608540270.pdf` (2020 raw IP timeout)
  - `https://idsp.nic.in/WriteReadData/DOB2009/25_wkl_Revised.pdf` (2009 legacy domain DNS)
  - `https://idsp.nic.in/WriteReadData/DOB2009/35wk_Final.pdf` (2009 legacy domain DNS)
- Added **`31` new verified 2010–2018 Nanded records** → **`60` total curated Nanded outbreak records** (`50` village-polygon-linked refs, **`90` catalogued sources**, **`19` datasets**).
- **Deduplications & false-positive exclusions:**
  - **Merged follow-ups:** `2012 W12 + W13` (Hadgaon, 23 cases — reclassified from ADD → **Hepatitis A** after 2/14 positive at NIV Pune) and `2012 W33 + W35` (Kerul/Kerur, Biloli, 20 cases, 2 stool samples negative for cholera).
  - **Excluded:** `2014 W02` (`SC Nanded`, Haveli, **Pune**), `2012 W27` (`Village Nanded`, Lakhandur, **Bhandara**), `2011 W35` (`Gangakhed`, Parbhani — GMC Nanded lab), `2019 W37` (`Parbhani` — GMC Nanded lab), and `2012 W17` multi-district H1N1 (`Mumbai/Nanded/Nashik/Parbhani` with no district split).
  - **Honestly unmapped (kept out of polygons):** `Pothachiwad` (hamlet), `Tupdal` (`Bk./Kh.` twin ambiguity), `Nai Aabadi` (colony/ward), `Naveri` (vs `Navha`), `2014 W35` multi-taluka dengue (124 cases), and `2012 W21` district-only H1N1 (6 cases, 1 death).

## 2. Primary MoHFW `Health Dynamics of India 2022–23` (`RHS 2022–23.pdf`) Extraction

- Downloaded official **`65.6 MB`** PDF (`nhm.tn.gov.in/.../RHS 2022-23.pdf`, 240 pages). Text layer omits table bodies (outlined/embedded layout), so pages were rendered via macOS PDFKit (`offset: PDF page = printed page + 24`) and visually transcribed:
  - **Printed p. 104 (PDF p. 128) — Nanded (as on 31 Mar 2023):** `377` rural SCs, `68` rural / `16` urban PHCs, `14` rural / `1` urban CHCs, `4` SDHs, `1` DH, `1` Medical College.
  - **State-level only (NOT distributed to Nanded):** Table 15 (`p. 134`, rural PHC doctors: `1,906` req / `4,926` sanc / `4,065` in pos / `861` vacant), Table 20 (`p. 139`, rural CHC specialists: `1,044` req / `515` sanc / `337` in pos / `178` vacant / `707` shortfall), Table 31 (`p. 150`, DH `1,432/1,083`, SDH `2,040/1,359`), and Table 38 (`p. 160`, MH beds: PHC `18,276`, CHC `15,004`, SDH `7,903`, DH `4,108`, MC `16,998`).
- Saved to [`data/curated/indicators/rhs-2022-23-capacity.json`](../data/curated/indicators/rhs-2022-23-capacity.json) and surfaced cleanly inside `src/pages/FacilitiesPage.tsx` with explicit state-level disclaimer.

## 3. Facility QA Repair, Reconciliation Sync & Commercial Paywall Audit

- **Repaired `NIN-166627 Chikhali bk` (`subcentre`, Kinwat):** moved ~27 km north from misplaced `Dayal Dhanora (544367)` (`19.32307, 78.14569`) to cross-verified `LivingAtlas 147488` + `BharatMaps 40337` coordinate (`19.546334, 78.25331`) inside **`544299 Chikhli Bk`** (repaired count: `114 → 115`; mapped total remains `507`).
- **Annotated 6 quarantine audits** in [`data/reports/facility-reconciliation.json`](../data/reports/facility-reconciliation.json) (including `NIN-110352 RH Naigaon` confirmed duplicate of mapped `NIN-109488`, `0.001 km` apart in `545151 Naigaon`; `Belli`/`Dagadgaon`/`Jamb`/`Rajura` retained quarantined to avoid PHC fallback/conflation) and synced summary counts (`507` mapped, `86` quarantined: `28` non-Nanded + `35` taluka mismatch + `23` outside district).
- Audited all 4 **Dataful HMIS** sources (`13816, 16308, 10157, 16982`) — verified via JSON-LD that **`isAccessibleForFree: false`** (commercial paywall; documented honestly in `sources.json`, not scraped).
- Confirmed **`subdt_lgd == spatial_taluka`** and **`village_lgd -> subdt_lgd`** have **`0` mismatches** across all 507 mapped facilities.

## 4. Hosted Deployment Setup (GitHub Pages)

- Updated [`vite.config.ts`](../vite.config.ts) with `base: process.env.VITE_BASE_PATH || "/"` (verified `0` root-relative `fetch()` calls in `src/`; `HashRouter` works cleanly under `/Nanded-Health/`).
- Added [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) running `typecheck`, `test`, `build` (with `VITE_BASE_PATH: /${{ github.event.repository.name }}/`), and `actions/deploy-pages@v4`.
- **One-time repo step:** enable **Settings → Pages → Source: GitHub Actions** on GitHub after merging `feat/idsp-pre2021-hmis-and-deploy` to `main`.

## 5. Remaining Blocked / External Items

- **NFHS-6 Maharashtra District Compendium** (released 21 Aug 2026) sits behind guest login at `nfhsiips.in/nfhsuser/publication.php`; not bypassed. Primary NFHS-5 `rchiips.org` PDF returned 404 (DHS Program page had no direct Nanded link in static HTML).
- **Government Ayurved College, Nanded** exact campus pin (`gacnanded.com` lists Vazirabad address/phone, no map embed; Photon/Nominatim had no college entry).
- **CAG Report No. 2 of 2024** (`saiindia.gov.in` timed out HTTP 000 after 45s) & **Dataful HMIS** (paywalled).
- **`Nanded-Health-Research.zip`** remains absent from the workspace.
- **GitHub Pages activation** requires enabling Pages in repository settings after merge.
