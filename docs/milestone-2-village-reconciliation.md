# Milestone 2 — Revenue-Village Register & 3-Way Reconciliation Report

**Date:** 19 December 2026  
**Branch:** `feat/village-register-and-map` (branched from `fix/map-rendering-and-navigation`)  
**Machine-readable report:** `data/reports/village-reconciliation.json`

## 1. Summary Counts Across Sources

| Source / Step | Count | Notes |
|---|---:|---|
| `LGD_Villages.parquet` raw rows in Nanded (`dtcode11='511'` or `dist_lgd=485`) | 1,660 | Includes split MultiPolygon parts and null-code parcels |
| Split MultiPolygon fragment rows dissolved by `vil_lgd` (`ST_Union_Agg`) | 51 | e.g., Sakur, Ambadi Tanda, Zalakwadi, Marlak Kh., Wanegaon |
| Unassigned parcels (`vil_lgd = 0` / blank `vilcode11`) | 21 | Includes 10 NWCMC/Nanded urban parcels (e.g., Wazirabad, Kautha, Taroda Bk.); retained in report |
| **Distinct valid LGD revenue villages curated** | **1,588** | `0` invalid geometries after repairing `544256` Ambadi Tanda |
| Invalidated rows flagged (`Remark = 'village invalidated'`) | 15 | Subset of the 1,588 distinct villages; explicitly flagged |
| Invalid geometries repaired (`ST_Buffer(geom, 0)`) | 1 | `544256` Ambadi Tanda (Kinwat): `3.1072 km²` → `3.1072 km²` |
| `Census_Villages.parquet` rows in Nanded (all with `t_pop2011`) | 1,609 | Historical 2011 Census population |
| `datameet/indian_village_boundaries` `mh/mh.csv` (`district_code_2011='511'`) | 1,723 | Cross-check CSV only |
| Exact `vilcode11` match: LGD ∩ Census 2011 | 1,560 | 98.2% of 1,588 |
| Exact `vilcode11` match: LGD ∩ DataMeet | 1,560 | 98.2% of 1,588 |
| Census 2011 codes absent from LGD | 49 | Includes urbanizing Himayatnagar (20,285), Mugat (6,422), uninhabited `(D)` villages |
| LGD villages absent from Census 2011 join | 28 | `pop_2011: null` (missing, **not** zero) |
| DataMeet codes absent from LGD | 42 | Retained as sample in reconciliation JSON |
| Repo doc references (`Common Village Master` / supplied archive) | 1,628 / 1,620 | **Supplied archive not locally present** — cannot claim direct row-level diff yet |

Accounting check: `1,588 distinct + 51 dissolved fragments + 21 unassigned = 1,660 raw LGD rows`. `1,560 matched + 49 Census-only = 1,609 Census rows`. `1,560 matched + 28 LGD-only = 1,588 LGD villages`.

## 2. Taluka-Wise Breakdown

| LGD | Taluka | LGD distinct | Invalidated | Null-code | Census 2011 rows | Census 2011 village pop sum* | DataMeet rows |
|---|---|---:|---:|---:|---:|---:|---:|
| 4095 | Mahur | 83 | 3 | 1 | 93 | 94,150 | 93 |
| 4096 | Kinwat | 176 | 4 | 4 | 187 | 209,189 | 197 |
| 4097 | Himayatnagar | 72 | 0 | 0 | 77 | 108,904 | 75 |
| 4098 | Hadgaon | 151 | 1 | 1 | 152 | 229,882 | 163 |
| 4099 | Ardhapur | 55 | 2 | 1 | 55 | 106,610 | 58 |
| 4100 | Nanded | 96 | 0 | 10 | 93 | 170,461 | 112 |
| 4101 | Mudkhed | 56 | 0 | 0 | 53 | 90,841 | 62 |
| 4102 | Bhokar | 85 | 1 | 0 | 82 | 102,187 | 88 |
| 4103 | Umri | 67 | 0 | 0 | 67 | 84,845 | 68 |
| 4104 | Dharmabad | 56 | 0 | 0 | 51 | 61,632 | 57 |
| 4105 | Biloli | 91 | 1 | 0 | 91 | 136,338 | 90 |
| 4106 | Naigaon (Khairgaon) | 90 | 0 | 0 | 91 | 182,112 | 108 |
| 4107 | Loha | 126 | 1 | 2 | 128 | 217,106 | 137 |
| 4108 | Kandhar | 126 | 0 | 1 | 124 | 221,974 | 140 |
| 4109 | Mukhed | 147 | 1 | 1 | 151 | 252,062 | 152 |
| 4110 | Deglur | 111 | 1 | 0 | 114 | 168,529 | 123 |

\*Sum of `t_pop2011` from matched Census 2011 rural village polygons (`2,436,822` across 1,609 rows). Excludes urban municipal populations (NWCMC and statutory towns) and is historical 2011 data — not current population.

## 3. Elegaon Disambiguation (`MH/NAN/2025/33/1525`)

A naive exact-name match on `"Elegaon"` would have pinned the **Bhokar / SC-Moghali** chikungunya event to the wrong taluka (**Dharmabad**, `544967`) or **Ardhapur** (`544664`). Multi-field inspection resolved the correct revenue village:

| LGD / Census 2011 | `vilname11` | `vilnam_soi` | Gram Panchayat | Taluka | Match decision |
|---|---|---|---|---|---|
| **`544884`** | **`Ilegaon Patti Bhokar`** | **`Elegaon`** | **`ELEGAON (P.B.)`** | **Bhokar (`4102`)** | **Matched** (adjacent to Moghali `544885`, GP `MOGHALI`) |
| `544664` | `Yelegaon` | `Elegaon` | `YELEGAON` | Ardhapur (`4099`) | Excluded homonym |
| `544967` | `Elegaon` | `Vilegaon (D)` | `YELEGAON (DH)` | Dharmabad (`4104`) | Excluded homonym |

- **PHC Moghali** and **GMC Nanded** remain **unmapped** (`map_point_allowed: false`) pending Milestone 3 coordinate verification.

## 4. Progressive Loading Architecture & Payload Sizes

To keep mobile loading fast without downloading all 1,588 polygons up front, each taluka is split into its own dynamically imported GeoJSON chunk (`data/curated/geography/villages/4095.geojson`–`4110.geojson`):

- District zoom initial village polygon download: **0 KB**
- Per-taluka chunk range: **10.2 KB gz** (Ardhapur, 55 villages) to **49.6 KB gz** (Kinwat, 176 villages)
- All 16 taluka files combined: `1,606,284` B raw (`378,557` B gzipped)
- Searchable village index (`nanded-villages-index.json`): `684,641` B raw (`94,181` B gzipped)

## 5. Remaining Gaps for Milestone 2/3

- Direct row-level diff against the supplied `Nanded-Health-Research.zip` (1,620 features / 1,628 Common Village Master) requires placing the archive in `data/incoming/`.
- PHC, Sub-Centre, RH/CHC/SDH catchment assignments and verified facility coordinates are queued for Milestone 3 (building on the unmerged branch registers already identified in Milestone 1).
- Marathi village transliterations/names (`pan_local` from `LGD_Panchayats.parquet`) can be joined in a follow-up enrichment pass.
