import { curatedDiseaseEvents, nandedDistrictGeoJson, nandedTalukasGeoJson } from "./curatedData";
import type {
  BoundaryFeature,
  DiseaseEventRecord,
  DistrictProperties,
  GeoBbox,
  TalukaProperties,
} from "../types/atlas";

export const NANDED_DISTRICT_FEATURE: BoundaryFeature<DistrictProperties> =
  nandedDistrictGeoJson.features[0];

export const NANDED_TALUKA_FEATURES: BoundaryFeature<TalukaProperties>[] =
  [...nandedTalukasGeoJson.features].sort((a, b) =>
    a.properties.name_en.localeCompare(b.properties.name_en)
  );

export function findTalukaByName(
  name: string | null
): BoundaryFeature<TalukaProperties> | null {
  if (!name) return null;
  const key = name.trim().toLowerCase();
  return (
    NANDED_TALUKA_FEATURES.find((feature) => {
      const p = feature.properties;
      return (
        p.name_en.toLowerCase() === key ||
        p.source_name.toLowerCase() === key ||
        p.name_mr === name.trim() ||
        p.aliases.some((alias) => alias.toLowerCase() === key)
      );
    }) ?? null
  );
}

export function getEventsForTaluka(talukaNameEn: string): DiseaseEventRecord[] {
  const key = talukaNameEn.trim().toLowerCase();
  return curatedDiseaseEvents.filter(
    (event) => event.locality.taluka_as_reported.trim().toLowerCase() === key
  );
}

export interface TalukaSearchResult {
  feature: BoundaryFeature<TalukaProperties>;
  matchedEventLocality?: string;
}

export function searchTalukas(query: string): TalukaSearchResult[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return NANDED_TALUKA_FEATURES.map((feature) => ({ feature }));
  }

  const q = trimmed.toLowerCase();
  const results: TalukaSearchResult[] = [];

  for (const feature of NANDED_TALUKA_FEATURES) {
    const p = feature.properties;
    const directMatch =
      p.name_en.toLowerCase().includes(q) ||
      p.source_name.toLowerCase().includes(q) ||
      p.name_mr.includes(trimmed) ||
      p.subdistrict_lgd_code.includes(q) ||
      p.subdistrict_census_2011_code.includes(q) ||
      p.aliases.some((alias) => alias.toLowerCase().includes(q));

    const matchedEvent = curatedDiseaseEvents.find(
      (event) =>
        event.locality.taluka_as_reported.toLowerCase() === p.name_en.toLowerCase() &&
        (event.locality.village_as_reported.toLowerCase().includes(q) ||
          event.record_id.toLowerCase().includes(q) ||
          event.disease.name.toLowerCase().includes(q) ||
          (event.locality.subcentre_as_reported?.toLowerCase().includes(q) ?? false))
    );

    if (directMatch || matchedEvent) {
      results.push({
        feature,
        matchedEventLocality: matchedEvent && !directMatch
          ? matchedEvent.locality.village_as_reported
          : undefined,
      });
    }
  }

  return results;
}

export function computeBboxBounds(
  bbox: GeoBbox
): [[number, number], [number, number]] {
  return [
    [bbox[0], bbox[1]],
    [bbox[2], bbox[3]],
  ];
}

export function isValidNandedCoordinate(lon: number, lat: number): boolean {
  return (
    Number.isFinite(lon) &&
    Number.isFinite(lat) &&
    lon >= 76.8 &&
    lon <= 78.5 &&
    lat >= 18.2 &&
    lat <= 20.0
  );
}

export function formatAreaSqKm(area: number, lang: "en" | "mr"): string {
  return new Intl.NumberFormat(lang === "mr" ? "mr-IN" : "en-IN", {
    maximumFractionDigits: 1,
  }).format(area);
}
