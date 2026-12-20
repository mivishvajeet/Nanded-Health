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
FACILITIES = ROOT / "data/curated/facilities"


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
        facility_doc = load_json(path)
        require(bool(facility_doc.get("dataset_id")), f"{path.name}: missing dataset_id", errors)
        require(bool(facility_doc.get("source", {}).get("url")), f"{path.name}: missing source URL", errors)
        records = facility_doc.get("records", [])
        require(facility_doc.get("record_count") == len(records), f"{path.name}: record_count mismatch", errors)
        for record in records:
            for field in ("source_name", "facility_type", "district", "taluka", "source_status", "operational_status", "coordinates_status"):
                require(bool(record.get(field)), f"{path.name}: record missing {field}", errors)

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

    if errors:
        print("DATA CATALOG VALIDATION FAILED")
        for error in errors:
            print(f"- {error}")
        return 1

    print(f"Data catalog valid: {len(sources)} sources, {len(dataset_ids)} datasets, {len(list(EVENTS.glob('*.json')))} curated event records")
    return 0


if __name__ == "__main__":
    sys.exit(main())
