import facilitiesRaw from "../../data/curated/facilities/nanded-facilities-map.json";
import type {
  FacilitiesMapDocument,
  FacilityCategory,
  FacilityFilterGroup,
  FacilityRecord,
} from "../types/atlas";

export const FACILITIES_DOC = facilitiesRaw as FacilitiesMapDocument;
export const NANDED_FACILITIES: FacilityRecord[] = FACILITIES_DOC.facilities;

const FACILITY_BY_ID = new Map<string, FacilityRecord>(
  NANDED_FACILITIES.map((f) => [f.id, f])
);

const FACILITIES_BY_TALUKA = new Map<string, FacilityRecord[]>();
const FACILITIES_BY_VILLAGE = new Map<string, FacilityRecord[]>();

for (const f of NANDED_FACILITIES) {
  if (f.subdt_lgd) {
    const tList = FACILITIES_BY_TALUKA.get(f.subdt_lgd) ?? [];
    tList.push(f);
    FACILITIES_BY_TALUKA.set(f.subdt_lgd, tList);
  }
  if (f.village_lgd) {
    const vList = FACILITIES_BY_VILLAGE.get(f.village_lgd) ?? [];
    vList.push(f);
    FACILITIES_BY_VILLAGE.set(f.village_lgd, vList);
  }
}

export const CATEGORY_TO_GROUP: Record<FacilityCategory, FacilityFilterGroup> = {
  medical_college: "hospitals",
  district_hospital: "hospitals",
  women_hospital: "hospitals",
  sdh: "hospitals",
  chc_rh: "hospitals",
  phc: "phc_urban",
  urban_centre: "phc_urban",
  subcentre: "subcentres",
  blood_bank: "blood_banks",
  directory_hospital: "directory",
  other: "hospitals",
};

export const CATEGORY_COLORS: Record<FacilityCategory, string> = {
  medical_college: "#8c2323",
  district_hospital: "#a83226",
  women_hospital: "#b8456c",
  sdh: "#c45a28",
  chc_rh: "#1e6e6c",
  phc: "#2e6f40",
  urban_centre: "#477d59",
  subcentre: "#6d9973",
  blood_bank: "#7a1f47",
  directory_hospital: "#526378",
  other: "#76796e",
};

export const CATEGORY_LABELS: Record<FacilityCategory, { en: string; mr: string }> = {
  medical_college: { en: "Medical College Hospital", mr: "शासकीय वैद्यकीय महाविद्यालय रुग्णालय" },
  district_hospital: { en: "District Hospital", mr: "जिल्हा रुग्णालय" },
  women_hospital: { en: "Women's Hospital", mr: "स्त्री रुग्णालय" },
  sdh: { en: "Sub-District Hospital (SDH)", mr: "उपजिल्हा रुग्णालय (SDH)" },
  chc_rh: { en: "CHC / Rural Hospital (RH)", mr: "ग्रामीण रुग्णालय / CHC" },
  phc: { en: "Primary Health Centre (PHC)", mr: "प्राथमिक आरोग्य केंद्र (PHC)" },
  urban_centre: { en: "Urban Health Centre", mr: "नागरी आरोग्य केंद्र" },
  subcentre: { en: "Sub-Centre", mr: "उपकेंद्र" },
  blood_bank: { en: "Blood Bank (2015 dir.)", mr: "रक्तपेढी (२०१५ नोंद)" },
  directory_hospital: { en: "NHP Directory Hospital", mr: "NHP निर्देशिका रुग्णालय" },
  other: { en: "Other / Admin", mr: "इतर / प्रशासकीय" },
};

export const FILTER_GROUP_META: {
  id: FacilityFilterGroup;
  color: string;
  en: string;
  mr: string;
}[] = [
  { id: "hospitals", color: "#a83226", en: "Hospitals", mr: "रुग्णालये" },
  { id: "phc_urban", color: "#2e6f40", en: "PHC / Urban", mr: "PHC / नागरी" },
  { id: "subcentres", color: "#6d9973", en: "Sub-Centres", mr: "उपकेंद्रे" },
  { id: "blood_banks", color: "#7a1f47", en: "Blood Banks", mr: "रक्तपेढ्या" },
  { id: "directory", color: "#526378", en: "NHP Dir.", mr: "NHP निर्देशिका" },
];

export const DEFAULT_ACTIVE_GROUPS: Record<FacilityFilterGroup, boolean> = {
  hospitals: true,
  phc_urban: true,
  subcentres: true,
  blood_banks: true,
  directory: true,
};

export function getGroupCounts(): Record<FacilityFilterGroup, number> {
  const counts: Record<FacilityFilterGroup, number> = {
    hospitals: 0,
    phc_urban: 0,
    subcentres: 0,
    blood_banks: 0,
    directory: 0,
  };
  for (const f of NANDED_FACILITIES) {
    counts[CATEGORY_TO_GROUP[f.category]] += 1;
  }
  return counts;
}

export function getFacilityById(id: string | null): FacilityRecord | null {
  if (!id) return null;
  return FACILITY_BY_ID.get(id) ?? null;
}

const HOSPITAL_TIER_ORDER: Partial<Record<FacilityCategory, number>> = {
  medical_college: 1,
  district_hospital: 2,
  women_hospital: 3,
  sdh: 4,
  chc_rh: 5,
  blood_bank: 6,
  phc: 7,
  urban_centre: 8,
  directory_hospital: 9,
  other: 10,
  subcentre: 11,
};

export function getMajorHospitals(): FacilityRecord[] {
  return NANDED_FACILITIES.filter(
    (f) =>
      f.category === "medical_college" ||
      f.category === "district_hospital" ||
      f.category === "women_hospital" ||
      f.category === "sdh" ||
      f.category === "chc_rh" ||
      f.category === "blood_bank"
  ).sort(
    (a, b) =>
      (HOSPITAL_TIER_ORDER[a.category] ?? 99) - (HOSPITAL_TIER_ORDER[b.category] ?? 99) ||
      a.name.localeCompare(b.name)
  );
}

export function getFacilitiesForTaluka(subdtLgd: string): FacilityRecord[] {
  const list = FACILITIES_BY_TALUKA.get(subdtLgd) ?? [];
  return [...list].sort(
    (a, b) =>
      (HOSPITAL_TIER_ORDER[a.category] ?? 99) - (HOSPITAL_TIER_ORDER[b.category] ?? 99) ||
      a.name.localeCompare(b.name)
  );
}

export function getFacilitiesForVillage(vilLgd: string): FacilityRecord[] {
  return FACILITIES_BY_VILLAGE.get(vilLgd) ?? [];
}

export function searchFacilities(query: string, limit = 20): FacilityRecord[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const matches: FacilityRecord[] = [];
  for (const f of NANDED_FACILITIES) {
    const isGmcAlias = q === "gmc" && f.category === "medical_college";
    const isRhAlias = q === "rh" && f.category === "chc_rh";
    const isPhcAlias = q === "phc" && f.category === "phc";
    const isSdhAlias = q === "sdh" && f.category === "sdh";
    if (
      isGmcAlias ||
      isRhAlias ||
      isPhcAlias ||
      isSdhAlias ||
      f.name.toLowerCase().includes(q) ||
      f.source_type_label.toLowerCase().includes(q) ||
      (f.spatial_taluka?.toLowerCase().includes(q) ?? false) ||
      (f.village_name?.toLowerCase().includes(q) ?? false) ||
      (f.address?.toLowerCase().includes(q) ?? false) ||
      (f.pincode?.includes(q) ?? false)
    ) {
      matches.push(f);
    }
  }
  return matches
    .sort(
      (a, b) =>
        (HOSPITAL_TIER_ORDER[a.category] ?? 99) - (HOSPITAL_TIER_ORDER[b.category] ?? 99) ||
        a.name.localeCompare(b.name)
    )
    .slice(0, limit);
}

export function buildFacilitiesGeoJson(
  activeGroups: Record<FacilityFilterGroup, boolean>
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: NANDED_FACILITIES.filter(
      (f) => activeGroups[CATEGORY_TO_GROUP[f.category]]
    ).map((f) => ({
      type: "Feature",
      id: f.id,
      properties: {
        id: f.id,
        name: f.name,
        category: f.category,
        group: CATEGORY_TO_GROUP[f.category],
        color: CATEGORY_COLORS[f.category],
        source_label: f.source_label,
        spatial_taluka: f.spatial_taluka ?? "",
        village_name: f.village_name ?? "",
        coord_status: f.coord_status,
        shared_coord_count: f.shared_coord_count,
        tier: HOSPITAL_TIER_ORDER[f.category] ?? 10,
      },
      geometry: {
        type: "Point",
        coordinates: [f.lon, f.lat],
      },
    })),
  };
}

export const COORD_STATUS_LABELS: Record<string, { en: string; mr: string }> = {
  nin_verified_in_taluka: {
    en: "Verified inside reported taluka (NIN 2025)",
    mr: "नोंदवलेल्या तालुक्यात पडताळलेले स्थान (NIN 2025)",
  },
  cross_repaired_bharatmaps: {
    en: "Cross-repaired via Bharatmaps (NIN coord broken)",
    mr: "Bharatmaps द्वारे दुरुस्त स्थान (मूळ NIN त्रुटीपूर्ण)",
  },
  cross_repaired_livingatlas: {
    en: "Cross-repaired via LivingAtlas (NIN coord broken)",
    mr: "LivingAtlas द्वारे दुरुस्त स्थान (मूळ NIN त्रुटीपूर्ण)",
  },
  cross_repaired_osm: {
    en: "Cross-repaired via OpenStreetMap (NIN coord broken)",
    mr: "OpenStreetMap द्वारे दुरुस्त स्थान (मूळ NIN त्रुटीपूर्ण)",
  },
  bharatmaps_verified_in_taluka: {
    en: "Verified in taluka (Bharatmaps / NIC)",
    mr: "तालुक्यात पडताळलेले स्थान (Bharatmaps / NIC)",
  },
  co_located_phc_sc: {
    en: "Co-located PHC + Sub-Centre campus",
    mr: "PHC आणि उपकेंद्र एकत्रित परिसर",
  },
  verified_in_reported_taluka: {
    en: "Verified inside reported taluka",
    mr: "नोंदवलेल्या तालुक्यात पडताळलेले स्थान",
  },
  shared_coordinate_in_taluka: {
    en: "Shared / area-centroid coordinate",
    mr: "सामायिक / परिसर-केंद्रित अंदाजे स्थान",
  },
  historical_directory_2015: {
    en: "Historical 2015 directory point",
    mr: "ऐतिहासिक २०१५ निर्देशिका बिंदू",
  },
  directory_point_in_district: {
    en: "NHP directory point inside district",
    mr: "जिल्ह्यातील NHP निर्देशिका बिंदू",
  },
};
