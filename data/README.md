# Data workspace and lifecycle

This repository separates source discovery, incoming files, normalized staging data and reviewed public datasets.

## Folder contract

- `catalog/`: source and dataset registries; metadata only.
- `incoming/`: local, unmodified source downloads. Do not commit large, restricted or sensitive files.
- `raw/`: immutable source snapshots only when redistribution is permitted; retain original filenames and hashes.
- `staging/`: extracted and normalized rows with source-row locators; never overwrite raw snapshots.
- `curated/`: reviewed, public-safe records ready for application use. Each record must reference its source.
- `reports/`: validation, coverage, reconciliation and withheld-row reports.

Only `catalog/` and approved `curated/` records are committed by default. Raw source files may be stored locally or in an approved object store; the manifest must still record their checksum and retrieval metadata.

## Add a new source

1. Add a stable `source_id` to `catalog/sources.json`.
2. Record publisher, exact landing URL, source type, geography grain, coverage dates, reuse status and verification status.
3. Add or update the dataset in `catalog/datasets.json`; link it to one or more source IDs.
4. Download only from a public, authorized endpoint. Do not bypass login, rate limits or access controls.
5. Record retrieval time, final URL, filename, media type, byte size and SHA-256 in the ingestion report.
6. Preserve the original and its edition. Never silently replace a source snapshot.
7. Extract to staging with source page/row locators and explicit missing/zero/suppressed states.
8. Reconcile geography, periods, units, duplicates and totals. Keep unresolved rows withheld.
9. Promote to curated only after review; update coverage and validation reports.

## Observation status vocabulary

Use distinct values: `reported`, `reported_zero`, `missing`, `suppressed`, `pending_verification`, `not_applicable`, `withheld`. A blank cell is not a zero.

## Safety and analytical rules

- Never commit person-level patient or beneficiary data.
- Never allocate district or taluka totals to villages.
- Do not publish small-area filters that could expose individuals.
- Keep event counts, HMIS workload, survey estimates, facility capacity and service mandates as separate measure classes.
- Do not add monthly rows unless the indicator is a flow and its definition permits aggregation.
- A facility directory record is not proof of current operation or service availability.
- A map point requires separately documented coordinate evidence and accuracy.
- Retain unmapped source rows; do not force a geography join.

## Validation

Run:

```bash
python scripts/validate_data_catalog.py
```

The validator checks source references, dataset metadata and the curated Elegaon event's key invariants. It does not certify source authenticity or replace human review.
