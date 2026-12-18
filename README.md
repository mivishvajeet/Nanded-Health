# Nanded Healthcare Atlas · नांदेड आरोग्य नकाशा

A mobile-first bilingual public-data atlas for documented healthcare services, disease events and health reporting coverage across Nanded district, Maharashtra.

## Local development

```bash
npm install
npm run dev
npm run build
```

## Current implementation

- React + TypeScript + Vite application shell
- MapLibre map with OpenStreetMap orientation basemap
- English/Marathi toggle and 16 taluka names
- Find care, disease records and hospital activity navigation
- Explicit pending-boundary and local-record-coverage states
- Elegaon chikungunya outbreak record curated from IDSP Week 33, 2025, PDF page 25

## Data status

- Source and dataset catalogs are now machine-readable under `data/catalog/`.
- One reviewed public-safe event record is stored under `data/curated/disease-events/`.
- HMIS, NFHS-6, MRSAC GIS and facility-directory sources are registered, but their datasets have **not** been imported or reconciled.
- Research ZIP, official boundary polygons/MBTiles, source PDFs, verified facility coordinates and production database are not yet present. The map intentionally does not draw invented boundaries or unverified facility markers.

## Data management

See [data workspace guide](data/README.md), [data management plan](docs/data-management.md), [data model](docs/data-model.md), [ingestion workflow](docs/ingestion.md) and [source discovery register](docs/source-discovery.md).

Run the catalog validator locally:

```bash
python scripts/validate_data_catalog.py
```

A dedicated GitHub Actions workflow runs this check when data or its validator changes.

## Evidence rules

Missing is not zero. District totals are not distributed to villages. Nanded district, Nanded taluka, NWCMC and the TB programme reporting unit are separate geographies. Service mandate, documented delivery, opening hours and current availability are separate facts. Every published number must link to its source locator and reporting period.
