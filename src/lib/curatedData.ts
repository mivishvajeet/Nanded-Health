import districtRaw from "../../data/curated/geography/nanded-district.geojson?raw";
import talukasRaw from "../../data/curated/geography/nanded-talukas.geojson?raw";
import idspEvent from "../../data/curated/disease-events/idsp-2025-week33-nanded.json";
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

export const curatedDiseaseEvents: DiseaseEventRecord[] = [
  idspEvent as DiseaseEventRecord,
];
