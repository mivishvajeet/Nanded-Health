import districtRaw from "../../data/curated/geography/nanded-district.geojson?raw";
import talukasRaw from "../../data/curated/geography/nanded-talukas.geojson?raw";
import type {
  BoundaryFeatureCollection,
  DiseaseEventRecord,
  DistrictProperties,
  TalukaProperties,
} from "../types/atlas";

export const nandedDistrictGeoJson = JSON.parse(
  districtRaw
) as BoundaryFeatureCollection<DistrictProperties>;

export const nandedTalukasGeoJson = JSON.parse(
  talukasRaw
) as BoundaryFeatureCollection<TalukaProperties>;

const eventModules = import.meta.glob<DiseaseEventRecord>(
  "../../data/curated/disease-events/*.json",
  { eager: true, import: "default" }
);

export const curatedDiseaseEvents: DiseaseEventRecord[] = Object.values(eventModules).sort(
  (a, b) =>
    b.reporting.year - a.reporting.year ||
    b.reporting.bulletin_week - a.reporting.bulletin_week ||
    a.record_id.localeCompare(b.record_id)
);
