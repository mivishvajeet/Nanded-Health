import villageIndexRaw from "../../data/curated/geography/nanded-villages-index.json";
import { curatedDiseaseEvents } from "./curatedData";
import type {
  BoundaryFeatureCollection,
  DiseaseEventRecord,
  VillageFeatureProperties,
  VillageIndexDocument,
  VillageIndexEntry,
} from "../types/atlas";

export const VILLAGE_INDEX_DOC = villageIndexRaw as VillageIndexDocument;
export const NANDED_VILLAGES: VillageIndexEntry[] = VILLAGE_INDEX_DOC.villages;

const VILLAGE_BY_LGD = new Map<string, VillageIndexEntry>(
  NANDED_VILLAGES.map((v) => [v.vil_lgd, v])
);

const VILLAGES_BY_TALUKA = new Map<string, VillageIndexEntry[]>();
for (const v of NANDED_VILLAGES) {
  const list = VILLAGES_BY_TALUKA.get(v.subdt_lgd) ?? [];
  list.push(v);
  VILLAGES_BY_TALUKA.set(v.subdt_lgd, list);
}

// Explicit dynamic import map so Vite splits each taluka into its own tiny chunk (~10-50 KB gz)
// Zero village polygon bytes are downloaded until a user selects/zooms into a taluka.
export const TALUKA_VILLAGE_LOADERS: Record<string, () => Promise<{ default: string }>> = {
  "4095": () => import("../../data/curated/geography/villages/4095.geojson?raw"),
  "4096": () => import("../../data/curated/geography/villages/4096.geojson?raw"),
  "4097": () => import("../../data/curated/geography/villages/4097.geojson?raw"),
  "4098": () => import("../../data/curated/geography/villages/4098.geojson?raw"),
  "4099": () => import("../../data/curated/geography/villages/4099.geojson?raw"),
  "4100": () => import("../../data/curated/geography/villages/4100.geojson?raw"),
  "4101": () => import("../../data/curated/geography/villages/4101.geojson?raw"),
  "4102": () => import("../../data/curated/geography/villages/4102.geojson?raw"),
  "4103": () => import("../../data/curated/geography/villages/4103.geojson?raw"),
  "4104": () => import("../../data/curated/geography/villages/4104.geojson?raw"),
  "4105": () => import("../../data/curated/geography/villages/4105.geojson?raw"),
  "4106": () => import("../../data/curated/geography/villages/4106.geojson?raw"),
  "4107": () => import("../../data/curated/geography/villages/4107.geojson?raw"),
  "4108": () => import("../../data/curated/geography/villages/4108.geojson?raw"),
  "4109": () => import("../../data/curated/geography/villages/4109.geojson?raw"),
  "4110": () => import("../../data/curated/geography/villages/4110.geojson?raw"),
};

const villageGeoCache = new Map<
  string,
  BoundaryFeatureCollection<VillageFeatureProperties>
>();

export async function loadTalukaVillagesGeoJson(
  subdistrictLgdCode: string
): Promise<BoundaryFeatureCollection<VillageFeatureProperties> | null> {
  const cached = villageGeoCache.get(subdistrictLgdCode);
  if (cached) return cached;

  const loader = TALUKA_VILLAGE_LOADERS[subdistrictLgdCode];
  if (!loader) return null;

  const mod = await loader();
  const parsed = JSON.parse(
    mod.default
  ) as BoundaryFeatureCollection<VillageFeatureProperties>;
  villageGeoCache.set(subdistrictLgdCode, parsed);
  return parsed;
}

export function getVillageByLgd(vilLgd: string | null): VillageIndexEntry | null {
  if (!vilLgd) return null;
  return VILLAGE_BY_LGD.get(vilLgd) ?? null;
}

export function getVillagesForTaluka(subdistrictLgdCode: string): VillageIndexEntry[] {
  return VILLAGES_BY_TALUKA.get(subdistrictLgdCode) ?? [];
}

export function getTalukaCensus2011VillagePopSum(subdistrictLgdCode: string): number {
  let total = 0;
  for (const v of getVillagesForTaluka(subdistrictLgdCode)) {
    if (v.pop_2011 !== null) total += v.pop_2011;
  }
  return total;
}

export function getEventsForVillage(vilLgd: string): DiseaseEventRecord[] {
  return curatedDiseaseEvents.filter(
    (ev) => ev.locality.matched_village_lgd_code === vilLgd
  );
}

export function searchVillages(query: string, limit = 18): VillageIndexEntry[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];

  const exact: VillageIndexEntry[] = [];
  const prefix: VillageIndexEntry[] = [];
  const contains: VillageIndexEntry[] = [];

  for (const v of NANDED_VILLAGES) {
    const nameLower = v.name.toLowerCase();
    const soiLower = v.name_soi?.toLowerCase() ?? "";
    const gpLower = v.gp_name?.toLowerCase() ?? "";
    const aliasMatch = v.aliases.some((a) => a.toLowerCase().includes(q));
    const eventMatch = v.events.some((id) => id.toLowerCase().includes(q));
    const codeMatch = v.vil_lgd === q || v.vilcode11 === q;

    if (codeMatch || nameLower === q || soiLower === q) {
      exact.push(v);
    } else if (nameLower.startsWith(q) || soiLower.startsWith(q)) {
      prefix.push(v);
    } else if (
      nameLower.includes(q) ||
      soiLower.includes(q) ||
      gpLower.includes(q) ||
      aliasMatch ||
      eventMatch ||
      v.vil_lgd.includes(q)
    ) {
      contains.push(v);
    }
  }

  return [...exact, ...prefix, ...contains].slice(0, limit);
}

export function formatInteger(n: number, lang: "en" | "mr"): string {
  return new Intl.NumberFormat(lang === "mr" ? "mr-IN" : "en-IN").format(n);
}
