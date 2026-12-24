import c11Raw from "../../data/curated/geography/nanded-talukas-census2011.json";
import { FACILITIES_DOC, NANDED_FACILITIES } from "./facilities";
import { NANDED_TALUKA_FEATURES } from "./geography";
import { getVillagesForTaluka } from "./villages";
import type { TalukaCensus2011 } from "../types/atlas";

export const CENSUS_2011_DOC = c11Raw as {
  district_total: number;
  district_rural: number;
  district_urban: number;
  talukas: TalukaCensus2011[];
};

const C11_BY_TALUKA = new Map<string, TalukaCensus2011>(
  CENSUS_2011_DOC.talukas.map((t) => [t.subdt_lgd, t])
);

export function getTalukaCensus2011(subdtLgd: string): TalukaCensus2011 | null {
  return C11_BY_TALUKA.get(subdtLgd) ?? null;
}

export type ChoroplethMode =
  | "none"
  | "facilities"
  | "facilities_per_100k"
  | "census_pop_2011";

export interface TalukaMetricRow {
  subdt_lgd: string;
  name_en: string;
  name_mr: string;
  area_sqkm: number;
  villages_count: number;
  total_pop_2011: number;
  rural_pop_2011: number;
  urban_pop_2011: number;
  urban_pct_2011: number;
  facilities_total: number;
  hospitals_count: number;
  phc_urban_count: number;
  rural_phc_sc_count: number;
  subcentres_count: number;
  facilities_per_100k: number | null;
  rural_phc_sc_per_100k_rural: number | null;
}

export function buildTalukaMetrics(): TalukaMetricRow[] {
  return NANDED_TALUKA_FEATURES.map((f) => {
    const p = f.properties;
    const code = p.subdistrict_lgd_code;
    const facs = NANDED_FACILITIES.filter((r) => r.subdt_lgd === code);
    const c11 = C11_BY_TALUKA.get(code)!;

    const hospitalsCount = facs.filter((r) =>
      ["medical_college", "district_hospital", "women_hospital", "sdh", "chc_rh", "blood_bank"].includes(
        r.category
      )
    ).length;
    const phcUrbanCount = facs.filter((r) =>
      ["phc", "urban_centre"].includes(r.category)
    ).length;
    const subcentresCount = facs.filter((r) => r.category === "subcentre").length;
    const ruralPhcScCount = facs.filter((r) =>
      ["phc", "subcentre"].includes(r.category)
    ).length;

    // Apples-to-apples rates using EXACT verified Census 2011 denominators!
    return {
      subdt_lgd: code,
      name_en: p.name_en,
      name_mr: p.name_mr,
      area_sqkm: p.area_sqkm_derived_from_geometry,
      villages_count: getVillagesForTaluka(code).length,
      total_pop_2011: c11.total_pop_2011,
      rural_pop_2011: c11.rural_pop_2011,
      urban_pop_2011: c11.urban_pop_2011,
      urban_pct_2011: c11.urban_pct_2011,
      facilities_total: facs.length,
      hospitals_count: hospitalsCount,
      phc_urban_count: phcUrbanCount,
      rural_phc_sc_count: ruralPhcScCount,
      subcentres_count: subcentresCount,
      facilities_per_100k:
        c11.total_pop_2011 > 0
          ? Math.round((facs.length / c11.total_pop_2011) * 1000000) / 10
          : null,
      rural_phc_sc_per_100k_rural:
        c11.rural_pop_2011 > 0
          ? Math.round((ruralPhcScCount / c11.rural_pop_2011) * 1000000) / 10
          : null,
    };
  });
}

export const CHOROPLETH_RAMPS = {
  light: ["#ebf2ea", "#c9dec8", "#93bf9b", "#54916c", "#265c41"],
  dark: ["#1f322a", "#26473a", "#2d644e", "#498f6d", "#7ec49b"],
} as const;

export const CHOROPLETH_BREAKS: Record<
  Exclude<ChoroplethMode, "none">,
  { stops: [number, number, number, number]; unitEn: string; unitMr: string; titleEn: string; titleMr: string }
> = {
  facilities: {
    stops: [15, 22, 30, 40],
    unitEn: "mapped facilities",
    unitMr: "नोंदवलेली केंद्रे",
    titleEn: "Mapped Facilities (v2 fused)",
    titleMr: "नकाशावरील आरोग्य केंद्रे",
  },
  facilities_per_100k: {
    stops: [10, 13, 16, 22],
    unitEn: "per 100k total pop. (2011)",
    unitMr: "प्रति १ लाख एकूण लोकसंख्या (२०११)",
    titleEn: "Facilities / 100k (2011 Total)*",
    titleMr: "केंद्रे प्रति १ लाख (२०११ एकूण)*",
  },
  census_pop_2011: {
    stops: [110000, 160000, 230000, 290000],
    unitEn: "Census 2011 total pop.",
    unitMr: "२०११ एकूण लोकसंख्या",
    titleEn: "Census 2011 Total Pop.",
    titleMr: "जनगणना २०११ एकूण लोकसंख्या",
  },
};

export function getChoroplethColor(
  value: number | null,
  mode: Exclude<ChoroplethMode, "none">,
  theme: "light" | "dark"
): string {
  if (value === null || !Number.isFinite(value)) {
    return theme === "dark" ? "#262b28" : "#e3e0d6";
  }
  const [b1, b2, b3, b4] = CHOROPLETH_BREAKS[mode].stops;
  const ramp = CHOROPLETH_RAMPS[theme];
  if (value <= b1) return ramp[0];
  if (value <= b2) return ramp[1];
  if (value <= b3) return ramp[2];
  if (value <= b4) return ramp[3];
  return ramp[4];
}

export function getMetricValue(
  row: TalukaMetricRow,
  mode: Exclude<ChoroplethMode, "none">
): number | null {
  switch (mode) {
    case "facilities":
      return row.facilities_total;
    case "facilities_per_100k":
      return row.facilities_per_100k;
    case "census_pop_2011":
      return row.total_pop_2011;
  }
}

export interface BaselineComparisonRow {
  id: string;
  labelEn: string;
  labelMr: string;
  rhs: number | null;
  mapped: number;
  branch: number | null;
  noteEn: string;
}

export function buildBaselineComparison(): BaselineComparisonRow[] {
  const b = FACILITIES_DOC.official_baseline_rhs_2022_23;
  const c = FACILITIES_DOC.category_counts;
  const br = FACILITIES_DOC.branch_register_counts;

  return [
    {
      id: "mc",
      labelEn: "Medical College",
      labelMr: "वैद्यकीय महाविद्यालय",
      rhs: b.medical_colleges,
      mapped: c.medical_college ?? 0,
      branch: null,
      noteEn: "Dr. S.C. GMC Nanded",
    },
    {
      id: "dh",
      labelEn: "District Hospital",
      labelMr: "जिल्हा रुग्णालय",
      rhs: b.district_hospitals,
      mapped: c.district_hospital ?? 0,
      branch: null,
      noteEn: "District Hospital, Nanded",
    },
    {
      id: "sdh",
      labelEn: "Sub-District Hosp.",
      labelMr: "उपजिल्हा रुग्णालय",
      rhs: b.sdhs,
      mapped: c.sdh ?? 0,
      branch: 4,
      noteEn: "Hadgaon, Gokunda, Deglur, Mukhed",
    },
    {
      id: "chc",
      labelEn: "CHC / Rural Hosp.",
      labelMr: "CHC / ग्रामीण रुग्णालय",
      rhs: b.chcs_total,
      mapped: c.chc_rh ?? 0,
      branch: 6,
      noteEn: "RH Umari mapped (OSM); 2nd RH Naigaon (NIN-110352) confirmed dup of NIN-109488",
    },
    {
      id: "phc",
      labelEn: "PHC (rural)",
      labelMr: "PHC (ग्रामीण)",
      rhs: b.phcs_rural,
      mapped: c.phc ?? 0,
      branch: br.phcs_legacy_named,
      noteEn: "Moghali (Bharatmaps), Umaribazar (OSM) & 18+ repaired (vs 68 in RHS 22-23)",
    },
    {
      id: "urban",
      labelEn: "Urban Centres",
      labelMr: "नागरी आरोग्य केंद्रे",
      rhs: b.phcs_urban + b.chcs_urban,
      mapped: c.urban_centre ?? 0,
      branch: br.urban_nwcmc_named,
      noteEn: "Hyderbagh, Jangamwadi, Sangavi & Arabgalli repaired via LivingAtlas",
    },
    {
      id: "sc",
      labelEn: "Sub-Centres",
      labelMr: "उपकेंद्रे",
      rhs: b.subcentres,
      mapped: c.subcentre ?? 0,
      branch: br.subcentres_cho_vacancy_named,
      noteEn: "99.5% of RHS 22-23 count after cross-repair & dedup",
    },
  ];
}

export function buildInverseDistrictMask(
  districtGeom: GeoJSON.Polygon | GeoJSON.MultiPolygon
): GeoJSON.Feature<GeoJSON.Polygon> {
  const worldRing: number[][] = [
    [-179, -85],
    [-179, 85],
    [179, 85],
    [179, -85],
    [-179, -85],
  ];
  const holes: number[][][] =
    districtGeom.type === "Polygon"
      ? [districtGeom.coordinates[0]]
      : districtGeom.coordinates.map((poly) => poly[0]);

  return {
    type: "Feature",
    properties: {},
    geometry: {
      type: "Polygon",
      coordinates: [worldRing, ...holes],
    },
  };
}
