# Reproducible ingestion workflow

1. Register the publisher and source in `data/catalog/sources.json`.
2. Register the dataset, grain, measure class and source links in `data/catalog/datasets.json`.
3. Inventory archive members and calculate SHA-256 hashes.
4. Preserve original files where reuse terms permit; otherwise retain source citation, hash and derived aggregate.
5. Record publisher, landing/final URL, edition, publication date, reporting period, retrieval timestamp, format and reuse terms.
6. Inspect PDF tables, scanned pages, legends, footnotes and continuation pages.
7. Normalize official codes as strings and create a dated geography crosswalk.
8. Validate geometry, CRS, topology, stable feature IDs and taluka membership. Supplied GeoJSON is WGS84; independently downloaded EPSG:7755 layers require reprojection.
9. Preserve raw rows and corrections as separate revisions.
10. Generate coverage, reconciliation, withheld and missing-source reports before publishing.
11. Promote reviewed, public-safe records to `data/curated/`; every record must retain a source locator.

See [data workspace conventions](../data/README.md) and [data management gates](data-management.md).

## Acceptance checks

- Reconcile 1,620 supplied boundary features against the 1,628 official directory summary row-by-row; do not assume eight specific villages are missing.
- Elegaon IDSP event: 10 reported cases, 0 deaths, six positive laboratory samples; preserve the distinction between cases and samples and keep PHC Moghali (treatment) separate from GMC Nanded (testing). Source: IDSP Week 33, 2025, PDF page 25.
- FY 2023–24 dialysis: 38 patients and 2,525 sessions, PDF page 94.
- 2025 GMC figures: 4,06,277 OPD visits and 70,103 IPD as reported in the supplied edition; do not publish until the exact edition is archived and checked.
- Label 2026 GMC series through 30 May as partial.
- Keep ambiguous taluka OPD/IPD and Mukhed/Mudkhed maternal rows withheld until reconciled.

## Required archive

Place `Nanded-Health-Research.zip` in `data/incoming/` locally. Do not commit sensitive or unlicensed source files.
