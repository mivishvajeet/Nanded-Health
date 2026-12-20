import anganwadiRaw from "../../data/curated/facilities/nanded-anganwadis-summary.json";
import collegesRaw from "../../data/curated/education/nanded-health-colleges.json";

export interface TalukaAnganwadiSummary {
  subdt_lgd: string;
  anganwadi_count: number;
  mini_count: number;
  icds_projects: string[];
  sector_count: number;
}

export interface AnganwadiDoc {
  schema_version: number;
  source_id: string;
  generated_date: string;
  raw_matched_nanded: number;
  verified_in_nanded_talukas: number;
  quarantined_outside_talukas: number;
  villages_with_anganwadi: number;
  matched_to_lgd_village_rows: number;
  note: string;
  talukas: TalukaAnganwadiSummary[];
  by_village_lgd: Record<string, number>;
}

export interface HealthCollegeRecord {
  aishe_code: string;
  name: string;
  raw_name: string;
  discipline: string;
  ownership: string;
  affiliation: string;
  taluka: string;
  subdt_lgd: string | null;
  lon: number;
  lat: number;
  coord_status: string;
  map_allowed: boolean;
  survey_year: number;
}

export const ANGANWADI_DOC = anganwadiRaw as AnganwadiDoc;
export const COLLEGES_DOC = collegesRaw as {
  schema_version: number;
  source_id: string;
  survey_year: number;
  note: string;
  colleges: HealthCollegeRecord[];
};

const AWC_BY_TALUKA = new Map(ANGANWADI_DOC.talukas.map((t) => [t.subdt_lgd, t]));

export function getAnganwadisForTaluka(subdtLgd: string): TalukaAnganwadiSummary | null {
  return AWC_BY_TALUKA.get(subdtLgd) ?? null;
}

export function getAnganwadiCountForVillage(vilLgd: string): number {
  return ANGANWADI_DOC.by_village_lgd[vilLgd] ?? 0;
}

export interface AnganwadiPointProps {
  id: string;
  n: string;
  s: string;
  v: string;
  sec: string;
  p: string;
  m: number;
}

let cachedAnganwadiFc: GeoJSON.FeatureCollection<GeoJSON.Point, AnganwadiPointProps> | null = null;

/** Lazy-loads the 4,121 verified ICDS Anganwadi points (~82 kB gz) only when toggled ON. */
export async function loadAnganwadiGeoJson(): Promise<
  GeoJSON.FeatureCollection<GeoJSON.Point, AnganwadiPointProps>
> {
  if (cachedAnganwadiFc) return cachedAnganwadiFc;
  const mod = await import("../../data/curated/geography/nanded-anganwadis-points.json");
  cachedAnganwadiFc = mod.default as unknown as GeoJSON.FeatureCollection<
    GeoJSON.Point,
    AnganwadiPointProps
  >;
  return cachedAnganwadiFc;
}
