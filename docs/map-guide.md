# Map guide · Nanded Healthcare Atlas

This guide explains what the map is intended to show, how a reader should interpret it and which spatial claims are currently allowed.

## Current implementation versus target

**Implemented now**
- MapLibre GL JS map canvas.
- OpenStreetMap raster basemap for orientation.
- Navigation controls and responsive map layout.
- English/Marathi application shell, taluka index and record panel.

**Not yet implemented**
- Official district, taluka or village boundary overlays.
- Searchable village geometry and vector tiles.
- Verified facility point layer.
- Event point/area overlays joined to verified geography IDs.
- HMIS or NFHS thematic choropleths.
- Data-coverage and provenance overlays.

The current basemap is not an official administrative boundary layer. The atlas must not imply otherwise.

## Intended layer stack

| Order | Layer | Geometry | Intended interaction | Publication gate |
|---:|---|---|---|---|
| 1 | OpenStreetMap basemap | Raster tiles | Pan, zoom, orientation | Attribution and tile-use compliance |
| 2 | District boundary | Polygon | District extent and fit-to-view | Official source, edition, CRS, topology |
| 3 | Taluka boundaries | Polygon | Select one of 16 talukas | Stable code and district membership |
| 4 | Revenue villages | Polygon | Search/select village; zoom to feature | Row-level reconciliation, valid topology |
| 5 | Facilities | Point | Open facility evidence panel | Identity, coordinate source, precision and verification date |
| 6 | Disease events | Point or area only as supported | Open bulletin/event details | Event source locator and geography resolution |
| 7 | Hospital activity | Aggregated thematic layer/chart | Filter by period and facility | Definition, unit, coverage and disclosure review |
| 8 | Data coverage | Polygon/outline/hatch | Show available, missing and withheld records | Coverage denominator and missingness rules |

Layer visibility should be controlled independently. A user should be able to turn layers on/off and never confuse a disease event with a health facility.

## Interaction design

1. **Search:** village, taluka, facility or event ID. Search results identify their geography level.
2. **Select:** clicking a polygon or marker opens a right-side detail panel.
3. **Zoom:** fit the selected feature's verified geometry; do not zoom to guessed coordinates.
4. **Filter:** disease, date range, source, facility type and reporting period, only where supported by available data.
5. **Inspect:** show source title, publisher, report period, page/row, last verified date and caveats.
6. **Compare:** allow comparison only for the same indicator definition, unit, geography grain and compatible reporting periods.
7. **Share:** URL state may preserve selected geography and visible layers after stable IDs are available.

## Spatial rules

- Keep district, taluka, NWCMC, TB programme unit, revenue village, habitation/tanda, gram panchayat and municipal ward as distinct geography types.
- Preserve official codes as strings, including leading zeroes.
- Keep source geography labels and normalized geography IDs side-by-side.
- Retain unmatched names in an exceptions table; never force a spatial join.
- Reconcile the supplied 1,620 village features against the 1,628 Common Village Master directory entries row-by-row. The difference of eight does not identify which villages are absent.
- Validate CRS, geometry validity, topology, duplicate IDs and taluka membership before tile generation.
- Supplied GeoJSON is WGS84; independently sourced EPSG:7755 data must be transformed using a documented CRS operation.
- Use vector tiles for large boundary collections; do not ship a district-wide raw SQLite/GeoPackage payload to the browser.

## Disease-event geography

An outbreak bulletin can mention several locations with different roles. The Elegaon record illustrates this:

- **Elegaon:** affected locality named in the bulletin.
- **PHC Moghali:** treatment location named in the bulletin.
- **GMC Nanded:** laboratory testing location named in the bulletin.

These must remain separate event/facility relationships. The record currently has no verified geometry join; do not plot a pin until a defensible coordinate or polygon join is available.

## Map performance and accessibility

- Load only the visible/needed vector-tile layers.
- Debounce search and avoid rebuilding the full map source on every keystroke.
- Cluster dense point layers at small scales; reveal individual points only at appropriate zoom levels.
- Keep popups and controls keyboard accessible, with text alternatives for map-only distinctions.
- Provide a synchronized list/table alternative to map selection.
- Use clear legend labels, not color alone.
- Test mobile touch targets, low-bandwidth loading and reduced-motion preferences.
- Record tile/source attribution visibly.

## Current user-facing status labels

Use explicit labels such as:
- Verified boundary
- Boundary pending verification
- Facility identity verified; coordinates pending
- Reported event locality; geometry not joined
- Data available for this period
- No record found in the reviewed sources
- Missing / suppressed / withheld

Never use “no cases” when the actual meaning is “no bulletin located”.
