import districtRaw from "../../data/curated/geography/nanded-district.geojson?raw";
import talukasRaw from "../../data/curated/geography/nanded-talukas.geojson?raw";
import idsp2025W16 from "../../data/curated/disease-events/idsp-2025-week16-nanded-vishnupuri.json";
import idsp2025W22 from "../../data/curated/disease-events/idsp-2025-week22-nanded-amarabad-tanda.json";
import idsp2025W33 from "../../data/curated/disease-events/idsp-2025-week33-nanded.json";
import idsp2026W03 from "../../data/curated/disease-events/idsp-2026-week03-nanded-wadgaon.json";
import idsp2026W06 from "../../data/curated/disease-events/idsp-2026-week06-nanded-islapur.json";
import idsp2026W15 from "../../data/curated/disease-events/idsp-2026-week15-nanded-kawalguda-bk.json";
import idsp2026W32 from "../../data/curated/disease-events/idsp-2026-week32-nanded-kopra.json";
import idsp2026W33 from "../../data/curated/disease-events/idsp-2026-week33-nanded-amraabad.json";
import idsp2026W36 from "../../data/curated/disease-events/idsp-2026-week36-nanded-wadgaon-hadgaon.json";
import idsp2026W37 from "../../data/curated/disease-events/idsp-2026-week37-nanded-harbal.json";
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
  idsp2026W37 as DiseaseEventRecord,
  idsp2026W36 as DiseaseEventRecord,
  idsp2026W33 as DiseaseEventRecord,
  idsp2026W32 as DiseaseEventRecord,
  idsp2026W15 as DiseaseEventRecord,
  idsp2026W06 as DiseaseEventRecord,
  idsp2026W03 as DiseaseEventRecord,
  idsp2025W33 as DiseaseEventRecord,
  idsp2025W22 as DiseaseEventRecord,
  idsp2025W16 as DiseaseEventRecord,
];
