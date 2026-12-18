# Reproducible ingestion workflow

1. Inventory archive members and calculate SHA-256 hashes.
2. Preserve original files where reuse terms permit; otherwise retain source citation, hash and derived aggregate.
3. Record publisher, landing/final URL, edition, publication date, reporting period, retrieval date, format and reuse terms.
4. Inspect PDF tables, scanned pages, legends, footnotes and continuation pages.
5. Normalize official codes as strings and create a dated geography crosswalk.
6. Validate geometry, CRS, topology, stable feature IDs and taluka membership. Supplied GeoJSON is WGS84; independently downloaded EPSG:7755 layers require reprojection.
7. Preserve raw rows and corrections as separate revisions.
8. Generate coverage, reconciliation, withheld and missing-source reports before publishing.

## Acceptance checks

- Reconcile 1,620 supplied boundary features against the 1,628 official directory summary row-by-row; do not assume eight specific villages are missing.
- Verify Elegaon event and treatment/testing roles independently.
- FY 2023–24 dialysis: 38 patients and 2,525 sessions, PDF page 94.
- 2025 GMC figures: 4,06,277 OPD visits and 70,103 IPD as reported in the supplied edition.
- Label 2026 GMC series through 30 May as partial.
- Keep ambiguous taluka OPD/IPD and Mukhed/Mudkhed maternal rows withheld until reconciled.

## Required archive

Place `Nanded-Health-Research.zip` in `data/incoming/` locally. Do not commit sensitive or unlicensed source files.