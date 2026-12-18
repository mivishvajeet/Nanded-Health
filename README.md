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
- Elegaon event summary from the project brief, clearly marked as not yet source-page verified

## Not yet imported

The research ZIP, official boundary polygons/MBTiles, source PDFs, verified facility coordinates and resulting database are not yet imported. The map intentionally does not draw invented boundaries or unverified facility markers.

## Evidence rules

Missing is not zero. District totals are not distributed to villages. Nanded district, Nanded taluka, NWCMC and the TB programme reporting unit are separate geographies. Service mandate, documented delivery, opening hours and current availability are separate facts. Every published number must link to its source locator and reporting period.

See [data model](docs/data-model.md) and [ingestion workflow](docs/ingestion.md).

## Research sources

See the expanded [source discovery register](docs/source-discovery.md) for additional HMIS, SHSRC, NHSRC, IDSP, MRSAC, Collector and NFHS-6 sources, including a verified Elegaon outbreak citation at IDSP Week 33, 2025 PDF page 25.
