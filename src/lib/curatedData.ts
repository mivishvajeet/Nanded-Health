import districtRaw from "../../data/curated/geography/nanded-district.geojson?raw";
import talukasRaw from "../../data/curated/geography/nanded-talukas.geojson?raw";
import ev00 from "../../data/curated/disease-events/idsp-2026-week37-nanded-harbal.json";
import ev01 from "../../data/curated/disease-events/idsp-2026-week36-nanded-wadgaon-hadgaon.json";
import ev02 from "../../data/curated/disease-events/idsp-2026-week33-nanded-amraabad.json";
import ev03 from "../../data/curated/disease-events/idsp-2026-week32-nanded-kopra.json";
import ev04 from "../../data/curated/disease-events/idsp-2026-week15-nanded-kawalguda-bk.json";
import ev05 from "../../data/curated/disease-events/idsp-2026-week06-nanded-islapur.json";
import ev06 from "../../data/curated/disease-events/idsp-2026-week03-nanded-wadgaon.json";
import ev07 from "../../data/curated/disease-events/idsp-2025-week48-nanded-hyderbagh-cholera.json";
import ev08 from "../../data/curated/disease-events/idsp-2025-week42-nanded-chainapur-tanda.json";
import ev09 from "../../data/curated/disease-events/idsp-2025-week33-nanded.json";
import ev10 from "../../data/curated/disease-events/idsp-2025-week22-nanded-amarabad-tanda.json";
import ev11 from "../../data/curated/disease-events/idsp-2025-week16-nanded-vishnupuri.json";
import ev12 from "../../data/curated/disease-events/idsp-2023-week42-nanded-yelegaon.json";
import ev13 from "../../data/curated/disease-events/idsp-2023-week42-nanded-osmannagar.json";
import ev14 from "../../data/curated/disease-events/idsp-2023-week42-nanded-chandola.json";
import ev15 from "../../data/curated/disease-events/idsp-2023-week42-nanded-umribazar.json";
import ev16 from "../../data/curated/disease-events/idsp-2023-week45-nanded-manatha.json";
import ev17 from "../../data/curated/disease-events/idsp-2023-week45-nanded-dhamangaon.json";
import ev18 from "../../data/curated/disease-events/idsp-2023-week45-nanded-dhamandari.json";
import ev19 from "../../data/curated/disease-events/idsp-2023-week35-nanded-himayatnagar-aes.json";
import ev20 from "../../data/curated/disease-events/idsp-2023-week42-nanded-bhumpur-scrub.json";
import ev21 from "../../data/curated/disease-events/idsp-2023-week17-nanded-walki-bk.json";
import ev22 from "../../data/curated/disease-events/idsp-2023-week02-nanded-kinwat-measles.json";
import ev23 from "../../data/curated/disease-events/idsp-2023-week02-nanded-hyderbagh-measles.json";
import ev24 from "../../data/curated/disease-events/idsp-2023-week02-nanded-rahati-measles.json";
import ev25 from "../../data/curated/disease-events/idsp-2022-week50-nanded-shimpala.json";
import ev26 from "../../data/curated/disease-events/idsp-2022-week38-nanded-jaldhara.json";
import ev27 from "../../data/curated/disease-events/idsp-2021-week47-nanded-nagral.json";
import ev28 from "../../data/curated/disease-events/idsp-2021-week47-nanded-digras-k.json";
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
  ev00 as DiseaseEventRecord,
  ev01 as DiseaseEventRecord,
  ev02 as DiseaseEventRecord,
  ev03 as DiseaseEventRecord,
  ev04 as DiseaseEventRecord,
  ev05 as DiseaseEventRecord,
  ev06 as DiseaseEventRecord,
  ev07 as DiseaseEventRecord,
  ev08 as DiseaseEventRecord,
  ev09 as DiseaseEventRecord,
  ev10 as DiseaseEventRecord,
  ev11 as DiseaseEventRecord,
  ev12 as DiseaseEventRecord,
  ev13 as DiseaseEventRecord,
  ev14 as DiseaseEventRecord,
  ev15 as DiseaseEventRecord,
  ev16 as DiseaseEventRecord,
  ev17 as DiseaseEventRecord,
  ev18 as DiseaseEventRecord,
  ev19 as DiseaseEventRecord,
  ev20 as DiseaseEventRecord,
  ev21 as DiseaseEventRecord,
  ev22 as DiseaseEventRecord,
  ev23 as DiseaseEventRecord,
  ev24 as DiseaseEventRecord,
  ev25 as DiseaseEventRecord,
  ev26 as DiseaseEventRecord,
  ev27 as DiseaseEventRecord,
  ev28 as DiseaseEventRecord,
];
