#!/usr/bin/env python3
"""Validate source/dataset metadata and curated public health records."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / "data/catalog/sources.json"
DATASETS = ROOT / "data/catalog/datasets.json"
EVENTS = ROOT / "data/curated/disease-events"
GEOGRAPHY = ROOT / "data/curated/geography"
FACILITIES = ROOT / "data/curated/facilities"

EXPECTED_TALUKA_LGD_CODES = {str(code) for code in range(4095, 4111)}


def load_json(path: Path):
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def require(condition: bool, message: str, errors: list[str]) -> None:
    if not condition:
        errors.append(message)


def main() -> int:
    errors: list[str] = []
    sources_doc = load_json(SOURCES)
    datasets_doc = load_json(DATASETS)

    sources = sources_doc.get("sources", [])
    source_ids = [item.get("source_id") for item in sources]
    require(len(source_ids) == len(set(source_ids)), "Duplicate source_id in source catalog", errors)
    source_id_set = set(source_ids)

    for source in sources:
        for field in ("source_id", "publisher", "title", "landing_url", "source_type", "reuse_status", "verification_status"):
            require(bool(source.get(field)), f"Source missing {field}: {source.get('source_id')}", errors)

    dataset_ids = [item.get("dataset_id") for item in datasets_doc.get("datasets", [])]
    require(len(dataset_ids) == len(set(dataset_ids)), "Duplicate dataset_id in dataset catalog", errors)
    for dataset in datasets_doc.get("datasets", []):
        for field in ("dataset_id", "title", "storage_layer", "format", "geography_grain", "measure_class", "status"):
            require(bool(dataset.get(field)), f"Dataset missing {field}: {dataset.get('dataset_id')}", errors)
        for source_id in dataset.get("source_ids", []):
            require(source_id in source_id_set, f"Unknown source_id {source_id} in {dataset.get('dataset_id')}", errors)

    for path in sorted(FACILITIES.glob("*.json")):
        if path.name in ("nanded-facilities-map.json", "nanded-anganwadis-summary.json"):
            continue
        facility_doc = load_json(path)
        if "records" not in facility_doc:
            continue
        records = facility_doc.get("records", [])
        if path.name == "phcs-legacy-register.json":
            require(bool(facility_doc.get("dataset_id")), f"{path.name}: missing dataset_id", errors)
            require(bool(facility_doc.get("source", {}).get("url")), f"{path.name}: missing source URL", errors)
            require(facility_doc.get("record_count") == len(records), f"{path.name}: record_count mismatch", errors)
            for record in records:
                for field in ("source_name", "facility_type", "district", "taluka", "source_status", "operational_status", "coordinates_status"):
                    require(bool(record.get(field)), f"{path.name}: record missing {field}", errors)
        else:
            require(
                bool(facility_doc.get("dataset_id") or facility_doc.get("register_id") or facility_doc.get("title")),
                f"{path.name}: missing dataset_id/register_id/title",
                errors,
            )
            if "record_count" in facility_doc:
                require(facility_doc.get("record_count") == len(records), f"{path.name}: record_count mismatch", errors)

    for path in sorted(EVENTS.glob("*.json")):
        event = load_json(path)
        for field in ("record_id", "event_type", "disease", "locality", "reporting", "counts", "facility_roles", "source_evidence", "publication"):
            require(field in event, f"{path.name}: missing {field}", errors)
        for evidence in event.get("source_evidence", []):
            require(evidence.get("source_id") in source_id_set, f"{path.name}: unknown evidence source {evidence.get('source_id')}", errors)
        counts = event.get("counts", {})
        require(counts.get("reported_cases") is not None, f"{path.name}: reported_cases must be explicit", errors)
        require(counts.get("reported_deaths") is not None, f"{path.name}: reported_deaths must be explicit", errors)
        require(counts.get("case_count_basis") == "bulletin_reported_cases" and counts.get("sample_counts_are_not_case_counts") is True, f"{path.name}: case and laboratory sample counts must be explicitly distinguished", errors)
        for facility in event.get("facility_roles", []):
            require(facility.get("coordinate_status") == "unverified" or facility.get("coordinate_evidence"), f"{path.name}: facility coordinate evidence missing", errors)
            if facility.get("coordinate_status") == "unverified":
                require(facility.get("map_point_allowed") is False, f"{path.name}: unverified facility must not be mapped", errors)

    def check_rings(coords, label: str) -> None:
        for ring in coords:
            require(len(ring) >= 4, f"{label}: polygon ring has fewer than 4 positions", errors)
            require(ring[0] == ring[-1], f"{label}: polygon ring is not closed", errors)
            for pos in ring:
                require(
                    len(pos) >= 2 and 76.8 <= pos[0] <= 78.5 and 18.2 <= pos[1] <= 20.0,
                    f"{label}: coordinate out of Nanded WGS84 extent: {pos}",
                    errors,
                )

    geo_count = 0
    if GEOGRAPHY.exists():
        district_path = GEOGRAPHY / "nanded-district.geojson"
        if district_path.exists():
            geo_count += 1
            district_doc = load_json(district_path)
            meta = district_doc.get("metadata", {})
            require(meta.get("source_id") in source_id_set, "nanded-district.geojson: unknown metadata source_id", errors)
            features = district_doc.get("features", [])
            require(len(features) == 1, f"nanded-district.geojson: expected 1 feature, got {len(features)}", errors)
            for feat in features:
                props = feat.get("properties", {})
                require(props.get("district_lgd_code") == "485", "nanded-district.geojson: district_lgd_code must be '485'", errors)
                require(props.get("district_census_2011_code") == "511", "nanded-district.geojson: district_census_2011_code must be '511'", errors)
                geom = feat.get("geometry", {})
                if geom.get("type") == "Polygon":
                    check_rings(geom.get("coordinates", []), "nanded-district.geojson")
                elif geom.get("type") == "MultiPolygon":
                    for poly in geom.get("coordinates", []):
                        check_rings(poly, "nanded-district.geojson")
                else:
                    errors.append(f"nanded-district.geojson: unexpected geometry type {geom.get('type')}")

        talukas_path = GEOGRAPHY / "nanded-talukas.geojson"
        if talukas_path.exists():
            geo_count += 1
            talukas_doc = load_json(talukas_path)
            meta = talukas_doc.get("metadata", {})
            require(meta.get("source_id") in source_id_set, "nanded-talukas.geojson: unknown metadata source_id", errors)
            features = talukas_doc.get("features", [])
            require(len(features) == 16, f"nanded-talukas.geojson: expected 16 features, got {len(features)}", errors)
            seen_codes: set[str] = set()
            for feat in features:
                props = feat.get("properties", {})
                code = str(props.get("subdistrict_lgd_code", ""))
                require(code in EXPECTED_TALUKA_LGD_CODES, f"nanded-talukas.geojson: unexpected LGD code {code}", errors)
                seen_codes.add(code)
                for req_field in ("name_en", "name_mr", "subdistrict_census_2011_code", "label_lon", "label_lat", "bbox", "source_id"):
                    require(bool(props.get(req_field)), f"nanded-talukas.geojson ({code}): missing {req_field}", errors)
                require(props.get("source_id") in source_id_set, f"nanded-talukas.geojson ({code}): unknown source_id", errors)
                geom = feat.get("geometry", {})
                if geom.get("type") == "Polygon":
                    check_rings(geom.get("coordinates", []), f"taluka {code}")
                elif geom.get("type") == "MultiPolygon":
                    for poly in geom.get("coordinates", []):
                        check_rings(poly, f"taluka {code}")
                else:
                    errors.append(f"taluka {code}: unexpected geometry type {geom.get('type')}")
            require(seen_codes == EXPECTED_TALUKA_LGD_CODES, f"nanded-talukas.geojson: missing LGD codes {sorted(EXPECTED_TALUKA_LGD_CODES - seen_codes)}", errors)

        village_index_path = GEOGRAPHY / "nanded-villages-index.json"
        villages_dir = GEOGRAPHY / "villages"
        if village_index_path.exists():
            geo_count += 1
            v_doc = load_json(village_index_path)
            require(v_doc.get("source_id") in source_id_set, "nanded-villages-index.json: unknown source_id", errors)
            villages = v_doc.get("villages", [])
            require(len(villages) == v_doc.get("village_count"), "nanded-villages-index.json: village_count mismatch", errors)
            seen_vlgd: set[str] = set()
            counts_by_taluka: dict[str, int] = {}
            for v in villages:
                vl = str(v.get("vil_lgd", ""))
                require(vl and vl not in seen_vlgd, f"nanded-villages-index.json: duplicate or empty vil_lgd {vl}", errors)
                seen_vlgd.add(vl)
                sc = str(v.get("subdt_lgd", ""))
                require(sc in EXPECTED_TALUKA_LGD_CODES, f"village {vl}: invalid subdt_lgd {sc}", errors)
                counts_by_taluka[sc] = counts_by_taluka.get(sc, 0) + 1
                lon, lat = v.get("lon"), v.get("lat")
                require(
                    isinstance(lon, (int, float)) and isinstance(lat, (int, float)) and 76.8 <= lon <= 78.5 and 18.2 <= lat <= 20.0,
                    f"village {vl}: centroid out of Nanded extent ({lon}, {lat})",
                    errors,
                )
            if villages_dir.exists():
                for code in sorted(EXPECTED_TALUKA_LGD_CODES):
                    p = villages_dir / f"{code}.geojson"
                    require(p.exists(), f"missing per-taluka village GeoJSON: {p.name}", errors)
                    if p.exists():
                        geo_count += 1
                        fc = load_json(p)
                        feats = fc.get("features", [])
                        require(len(feats) == counts_by_taluka.get(code, 0), f"{p.name}: count mismatch vs index", errors)
                        for feat in feats:
                            geom = feat.get("geometry", {})
                            vl = feat.get("properties", {}).get("vil_lgd", "?")
                            if geom.get("type") == "Polygon":
                                check_rings(geom.get("coordinates", []), f"village {vl}")
                            elif geom.get("type") == "MultiPolygon":
                                for poly in geom.get("coordinates", []):
                                    check_rings(poly, f"village {vl}")
                            else:
                                errors.append(f"village {vl}: unexpected geometry type {geom.get('type')}")

    fac_count = 0
    fac_map_path = FACILITIES / "nanded-facilities-map.json"
    if fac_map_path.exists():
        f_doc = load_json(fac_map_path)
        facs = f_doc.get("facilities", [])
        require(len(facs) == f_doc.get("mapped_count"), "nanded-facilities-map.json: mapped_count mismatch", errors)
        seen_fids: set[str] = set()
        for f in facs:
            fid = str(f.get("id", ""))
            require(fid and fid not in seen_fids, f"nanded-facilities-map.json: duplicate or empty id {fid}", errors)
            seen_fids.add(fid)
            require(f.get("source_id") in source_id_set, f"facility {fid}: unknown source_id {f.get('source_id')}", errors)
            require(f.get("map_allowed") is True, f"facility {fid}: non-mappable entry leaked into map dataset", errors)
            require(f.get("coord_status") not in ("outside_district_flagged", "taluka_mismatch_flagged"), f"facility {fid}: flagged anomaly leaked into map dataset", errors)
            lon, lat = f.get("lon"), f.get("lat")
            require(
                isinstance(lon, (int, float)) and isinstance(lat, (int, float)) and 76.8 <= lon <= 78.5 and 18.2 <= lat <= 20.0,
                f"facility {fid}: coordinate outside Nanded extent ({lon}, {lat})",
                errors,
            )
            require(f.get("beds_reported") != 0, f"facility {fid}: placeholder zero beds must be normalized to null", errors)
        fac_count = len(facs)

    c11_path = GEOGRAPHY / "nanded-talukas-census2011.json"
    if c11_path.exists():
        c11_doc = load_json(c11_path)
        t_rows = c11_doc.get("talukas", [])
        require(len(t_rows) == 16, f"nanded-talukas-census2011.json: expected 16 talukas, got {len(t_rows)}", errors)
        require(sum(r.get("total_pop_2011", 0) for r in t_rows) == 3361292, "nanded-talukas-census2011.json: district total sum != 3,361,292", errors)
        require(sum(r.get("rural_pop_2011", 0) for r in t_rows) == 2447394, "nanded-talukas-census2011.json: district rural sum != 2,447,394", errors)
        require(sum(r.get("urban_pop_2011", 0) for r in t_rows) == 913898, "nanded-talukas-census2011.json: district urban sum != 913,898", errors)

    nfhs_path = ROOT / "data/curated/indicators/nfhs5-nanded.json"
    ind_count = 0
    if nfhs_path.exists():
        nfhs_doc = load_json(nfhs_path)
        require(nfhs_doc.get("source_id") in source_id_set, "nfhs5-nanded.json: unknown source_id", errors)
        inds = nfhs_doc.get("indicators", [])
        require(len(inds) == nfhs_doc.get("indicator_count"), "nfhs5-nanded.json: indicator_count mismatch", errors)
        for ind in inds:
            if ind.get("suppressed"):
                require(ind.get("nanded_nfhs5") is None, f"nfhs5 #{ind.get('num')}: suppressed indicator must be null", errors)
        ind_count = len(inds)

    aw_path = FACILITIES / "nanded-anganwadis-summary.json"
    aw_count = 0
    if aw_path.exists():
        aw_doc = load_json(aw_path)
        require(aw_doc.get("source_id") in source_id_set, "nanded-anganwadis-summary.json: unknown source_id", errors)
        t_list = aw_doc.get("talukas", [])
        require(len(t_list) == 16, "nanded-anganwadis-summary.json: expected 16 talukas", errors)
        aw_count = sum(r.get("anganwadi_count", 0) for r in t_list)
        require(aw_count == aw_doc.get("verified_in_nanded_talukas"), "nanded-anganwadis-summary.json: total mismatch", errors)

    aw_geo_path = GEOGRAPHY / "nanded-anganwadis-points.json"
    if aw_geo_path.exists():
        aw_geo = load_json(aw_geo_path)
        aw_feats = aw_geo.get("features", [])
        require(len(aw_feats) == aw_count, f"nanded-anganwadis-points.json: expected {aw_count} features, got {len(aw_feats)}", errors)

    edu_path = ROOT / "data/curated/education/nanded-health-colleges.json"
    if edu_path.exists():
        edu_doc = load_json(edu_path)
        require(edu_doc.get("source_id") in source_id_set, "nanded-health-colleges.json: unknown source_id", errors)
        for col in edu_doc.get("colleges", []):
            if col.get("coord_status") == "outside_district_flagged":
                require(col.get("map_allowed") is False, f"college {col.get('aishe_code')}: flagged college must not be mapped", errors)

    nfhs6_path = ROOT / "data/curated/indicators/nfhs6-nanded-provisional.json"
    nfhs6_count = 0
    if nfhs6_path.exists():
        nfhs6_doc = load_json(nfhs6_path)
        require(nfhs6_doc.get("source_id") in source_id_set, "nfhs6-nanded-provisional.json: unknown source_id", errors)
        require(nfhs6_doc.get("state_benchmark_source_id") in source_id_set, "nfhs6-nanded-provisional.json: unknown state_benchmark_source_id", errors)
        require(nfhs6_doc.get("verification_status") == "provisional_secondary_compilation", "nfhs6-nanded-provisional.json: must remain flagged provisional_secondary_compilation", errors)
        inds6 = nfhs6_doc.get("indicators", [])
        require(len(inds6) == nfhs6_doc.get("indicator_count") == 93, f"nfhs6-nanded-provisional.json: expected 93 indicators, got {len(inds6)}", errors)
        require(any(r.get("num") == 7 and r.get("discrepancy_note") for r in inds6), "nfhs6-nanded-provisional.json: #7 health insurance discrepancy note missing", errors)
        nfhs6_count = len(inds6)

    hmis_path = ROOT / "data/curated/activity/nanded-hmis-2017-19.json"
    hmis_count = 0
    if hmis_path.exists():
        hmis_doc = load_json(hmis_path)
        require(hmis_doc.get("source_id") in source_id_set, "nanded-hmis-2017-19.json: unknown source_id", errors)
        hmis_rows = hmis_doc.get("indicators", [])
        require(len(hmis_rows) == hmis_doc.get("indicator_count") == 54, f"nanded-hmis-2017-19.json: expected 54 indicators, got {len(hmis_rows)}", errors)
        require(any(r.get("num") == 69 and r.get("dq_note") for r in hmis_rows), "nanded-hmis-2017-19.json: #69 FBMDR DQ note missing", errors)
        require(any(r.get("num") == 178 and r.get("dq_note") for r in hmis_rows), "nanded-hmis-2017-19.json: #178 hysterectomy DQ note missing", errors)
        hmis_count = len(hmis_rows)

    gmc_rti_path = FACILITIES / "gmc-nanded-rti-2025-26.json"
    if gmc_rti_path.exists():
        gmc_doc = load_json(gmc_rti_path)
        for sid in gmc_doc.get("source_ids", []):
            require(sid in source_id_set, f"gmc-nanded-rti-2025-26.json: unknown source_id {sid}", errors)
        bb = gmc_doc.get("blood_centre_license", {})
        require(bb.get("licence_no") == "BBF28C2025MH000072", "gmc-nanded-rti-2025-26.json: unexpected blood bank licence_no", errors)
        require(len(bb.get("authorized_components", [])) == 6, "gmc-nanded-rti-2025-26.json: expected 6 blood components", errors)

    support_path = ROOT / "data/curated/context/nanded-support-layers.json"
    support_count = 0
    if support_path.exists():
        sup_doc = load_json(support_path)
        pts = sup_doc.get("points", [])
        require(len(pts) == sup_doc.get("total_count") == 285, f"nanded-support-layers.json: expected 285 points, got {len(pts)}", errors)
        for idx, p in enumerate(pts):
            require(p.get("source_id") in source_id_set, f"support point #{idx}: unknown source_id {p.get('source_id')}", errors)
            require(str(p.get("subdt_lgd", "")) in EXPECTED_TALUKA_LGD_CODES, f"support point #{idx}: invalid subdt_lgd {p.get('subdt_lgd')}", errors)
            lon, lat = p.get("lon"), p.get("lat")
            require(
                isinstance(lon, (int, float)) and isinstance(lat, (int, float)) and 76.8 <= lon <= 78.5 and 18.2 <= lat <= 20.0,
                f"support point #{idx}: coordinate out of Nanded WGS84 extent ({lon}, {lat})",
                errors,
            )
            for forbidden in ("contact_number", "postal_address1", "phone", "mobile"):
                require(forbidden not in p, f"support point #{idx}: privacy-sensitive field {forbidden} leaked", errors)
        support_count = len(pts)

    yatra_path = FACILITIES / "nanded-2026-authorised-health-institutions.json"
    if yatra_path.exists():
        y_doc = load_json(yatra_path)
        require(y_doc.get("source_id") in source_id_set, "nanded-2026-authorised-health-institutions.json: unknown source_id", errors)
        y_recs = y_doc.get("records", [])
        require(len(y_recs) == y_doc.get("record_count") == 21, f"nanded-2026-authorised-health-institutions.json: expected 21 records, got {len(y_recs)}", errors)
        for r in y_recs:
            require(r.get("taluka") is None, f"yatra {r.get('facility_id')}: unstated taluka must stay null", errors)
            require(r.get("map_eligibility") is False and r.get("coordinates") is None, f"yatra {r.get('facility_id')}: must not map without verified coords", errors)

    cho26_path = FACILITIES / "nanded-subcentre-cho-vacancy-2026.json"
    if cho26_path.exists():
        c_doc = load_json(cho26_path)
        require(c_doc.get("source_id") in source_id_set, "nanded-subcentre-cho-vacancy-2026.json: unknown source_id", errors)
        c_recs = c_doc.get("records", [])
        require(len(c_recs) == c_doc.get("record_count") == 39, f"nanded-subcentre-cho-vacancy-2026.json: expected 39 records, got {len(c_recs)}", errors)
        for r in c_recs:
            require(r.get("map_eligibility") is False and r.get("coordinates") is None, f"cho26 {r.get('record_id')}: must not map without verified coords", errors)

    recon25_path = FACILITIES / "subcentre-cho-map-reconciliation.json"
    if recon25_path.exists():
        r_doc = load_json(recon25_path)
        r_recs = r_doc.get("records", [])
        require(len(r_recs) == r_doc.get("comparison", {}).get("roster_count") == 39, f"subcentre-cho-map-reconciliation.json: expected 39 records, got {len(r_recs)}", errors)

    gac_path = ROOT / "data/curated/education/gac-nanded-charter-2021.json"
    if gac_path.exists():
        gac_doc = load_json(gac_path)
        require(gac_doc.get("source_id") in source_id_set, "gac-nanded-charter-2021.json: unknown source_id", errors)
        require(gac_doc.get("approved_intake_2021_charter", {}).get("ug_bams") == 125, "gac-nanded-charter-2021.json: expected 125 UG BAMS seats", errors)

    cho_audit_path = FACILITIES / "cho-2025-unmatched-audit.json"
    if cho_audit_path.exists():
        ca_doc = load_json(cho_audit_path)
        require(len(ca_doc.get("candidates", [])) + len(ca_doc.get("no_close_match_records", [])) == 22, "cho-2025-unmatched-audit.json: expected 22 audited records", errors)

    heigit_path = ROOT / "data/curated/indicators/heigit-travel-time-2026.json"
    if heigit_path.exists():
        hg_doc = load_json(heigit_path)
        require(hg_doc.get("source_id") in source_id_set, "heigit-travel-time-2026.json: unknown source_id", errors)
        require(len(hg_doc.get("nanded_by_minute", [])) == 12, "heigit-travel-time-2026.json: expected 12 time buckets", errors)
        require(hg_doc.get("primary_care_nanded_present") is False, "heigit-travel-time-2026.json: primary_care_nanded_present must remain False", errors)

    if errors:
        print("DATA CATALOG VALIDATION FAILED")
        for error in errors:
            print(f"- {error}")
        return 1

    print(
        f"Data catalog valid: {len(sources)} sources, {len(dataset_ids)} datasets, "
        f"{len(list(EVENTS.glob('*.json')))} curated event records, {geo_count} geography layers, "
        f"{fac_count} mapped facilities, {aw_count} Anganwadis, {ind_count} NFHS-5 indicators, "
        f"{nfhs6_count} NFHS-6 provisional, {hmis_count} HMIS rows, {support_count} support/context points"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
