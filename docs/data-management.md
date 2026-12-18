# Data management plan

## Current state

The source discovery register has been converted into machine-readable source and dataset catalogs. One public-safe outbreak record is curated: the Elegaon chikungunya event from IDSP Week 33, 2025, PDF page 25. HMIS, NFHS-6, facility-directory and MRSAC GIS sources are registered but are not represented as imported datasets.

## Lifecycle

`discovered → authorized → downloaded → hashed → extracted → normalized → reconciled → reviewed → curated → published`

Each transition must be evidenced. A source can remain at an earlier stage indefinitely; do not promote a dataset because a portal exists.

## Required ingestion metadata

For every downloaded artifact capture: source_id, dataset_id, publisher, landing_url, final_url, source title, edition, publication date, reporting period, retrieval timestamp (UTC), original filename, media type, byte size, SHA-256, reuse terms, parser/version, extraction locator and reviewer/status.

## Data quality gates

1. Source: publisher, edition, URL and reuse terms verified.
2. Structure: headers, units, footnotes, continuation pages and row grain understood.
3. Geography: source codes retained as strings; crosswalk is dated and reversible.
4. Time: event dates, reporting dates, publication dates and fiscal periods stored separately.
5. Measures: count/ratio/rate, unit, numerator, denominator and flow/stock semantics explicit.
6. Coverage: reporting completeness and missingness are measured; absence is not zero.
7. Reconciliation: totals, duplicates and alternate editions compared; unresolved rows withheld.
8. Privacy: no person-level records or unsafe small-area disclosure.
9. Spatial: no facility point without coordinate source, precision and verification date.
10. Publication: every figure has a source locator and a visible limitation statement.

## First ingestion queue

- IDSP: archive Week 33 2025 PDF with checksum and preserve the Elegaon page-25 locator.
- HMIS: retrieve original MoHFW exports or authorized SHSRC exports; Dataful copies remain comparison mirrors.
- NFHS-6: retrieve Nanded district factsheet; do not substitute Maharashtra state factsheet.
- Facilities: inspect MRSAC Health GIS metadata and reconcile Collector directory candidates.
- GMC: archive the exact clinical disclosure edition and keep OPD/IPD workload separate from prevalence.
