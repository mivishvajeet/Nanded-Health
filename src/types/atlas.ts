export type Lang = "en" | "mr";
export type View = "care" | "disease" | "hospital";
export type BasemapMode = "light" | "streets" | "esri" | "none";
export type MapStatus = "loading" | "ready" | "tile_warning" | "webgl_error";

export interface LayerVisibility {
  basemap: boolean;
  districtOutline: boolean;
  talukaBoundaries: boolean;
  talukaLabels: boolean;
  villages: boolean;
  facilities: boolean;
}

export type FacilityCategory =
  | "medical_college"
  | "district_hospital"
  | "women_hospital"
  | "sdh"
  | "chc_rh"
  | "phc"
  | "urban_centre"
  | "subcentre"
  | "blood_bank"
  | "directory_hospital"
  | "other";

export type FacilityFilterGroup =
  | "hospitals"
  | "phc_urban"
  | "subcentres"
  | "blood_banks"
  | "directory";

export interface FacilityRecord {
  id: string;
  name: string;
  source_name_raw?: string | null;
  category: FacilityCategory;
  source_type_label: string;
  source_id: string;
  source_label: string;
  reported_taluka: string | null;
  spatial_taluka: string | null;
  subdt_lgd: string | null;
  village_lgd: string | null;
  village_name: string | null;
  address: string | null;
  pincode: string | null;
  phone: string | null;
  website?: string | null;
  specialties?: string | null;
  service_time?: string | null;
  lon: number;
  lat: number;
  coord_status: string;
  cross_verified?: boolean;
  repaired?: boolean;
  nin_orig_coord_flagged?: [number, number] | null;
  map_allowed: boolean;
  shared_coord_count: number;
  beds_reported: number | null;
  edition: string;
}

export interface FacilitiesMapDocument {
  schema_version: number;
  generated_date: string;
  mapped_count: number;
  cross_repaired_count?: number;
  cross_verified_count?: number;
  flagged_unmapped_count: number;
  bharatmaps_duplicates_removed?: number;
  nin_duplicates_removed?: number;
  co_located_phc_sc_pairs?: number;
  category_counts: Partial<Record<FacilityCategory, number>>;
  source_counts?: Record<string, number>;
  coord_status_counts?: Record<string, number>;
  official_baseline_rhs_2022_23: {
    source_id: string;
    reference_date: string;
    note: string;
    subcentres: number;
    phcs_rural: number;
    phcs_urban: number;
    phcs_total: number;
    chcs_rural: number;
    chcs_urban: number;
    chcs_total: number;
    sdhs: number;
    district_hospitals: number;
    medical_colleges: number;
  };
  branch_register_counts: {
    phcs_legacy_named: number;
    rh_chc_sdh_named: number;
    subcentres_cho_vacancy_named: number;
    urban_nwcmc_named: number;
    note: string;
  };
  bharatmaps_cross_check: {
    source_id: string;
    inside_district_total: number;
    deduplicated_total?: number;
    by_type: Record<string, number>;
  };
  facilities: FacilityRecord[];
}

export interface TalukaCensus2011 {
  subdt_lgd: string;
  name_en: string;
  total_pop_2011: number;
  rural_pop_2011: number;
  urban_pop_2011: number;
  urban_pct_2011: number;
  towns_2011: { code: string; name: string; pop_2011: number }[];
}

export type NfhsGroup =
  | "all"
  | "maternal_care"
  | "nutrition_anaemia"
  | "immunisation_child_health"
  | "ncd_screening_risk"
  | "household_insurance"
  | "family_planning"
  | "demographics_vital"
  | "education_equity";

export interface NfhsIndicator {
  num: number;
  group: Exclude<NfhsGroup, "all">;
  label: string;
  raw_indicator: string;
  unit: "%" | "per 1,000";
  polarity: "higher_better" | "lower_better" | "neutral";
  nanded_nfhs5: number | null;
  nanded_nfhs4: number | null;
  delta: number | null;
  mh_nfhs5_total: number | null;
  mh_nfhs5_rural: number | null;
  mh_nfhs5_urban: number | null;
  mh_nfhs4_total: number | null;
  india_nfhs5_total?: number | null;
  india_nfhs4_total?: number | null;
  note_nfhs5: string | null;
  note_nfhs4: string | null;
  suppressed: boolean;
}

export interface NfhsDocument {
  schema_version: number;
  source_id: string;
  primary_publisher: string;
  edition: string;
  geography_grain: string;
  indicator_count: number;
  with_nfhs5_value: number;
  with_mh_benchmark: number;
  with_india_benchmark?: number;
  suppressed_count: number;
  note: string;
  indicators: NfhsIndicator[];
}

export type GeoBbox = [number, number, number, number];

export interface GeoJsonPolygon {
  type: "Polygon";
  coordinates: number[][][];
}

export interface GeoJsonMultiPolygon {
  type: "MultiPolygon";
  coordinates: number[][][][];
}

export type BoundaryGeometry = GeoJsonPolygon | GeoJsonMultiPolygon;

export interface DistrictProperties {
  name_en: string;
  name_mr: string;
  source_name: string;
  state_name: string;
  state_lgd_code: string;
  state_census_2011_code: string;
  district_lgd_code: string;
  district_census_2011_code: string;
  source_year_stat?: string;
  taluka_count: number;
  area_sqkm_derived_from_geometry: number;
  bbox: GeoBbox;
  source_id: string;
}

export interface TalukaProperties {
  name_en: string;
  name_mr: string;
  source_name: string;
  aliases: string[];
  subdistrict_lgd_code: string;
  subdistrict_census_2011_code: string;
  district_lgd_code: string;
  district_census_2011_code: string;
  state_lgd_code: string;
  state_census_2011_code: string;
  label_lon: number;
  label_lat: number;
  area_sqkm_derived_from_geometry: number;
  bbox: GeoBbox;
  source_id: string;
}

export interface BoundaryFeature<P> {
  type: "Feature";
  id: string;
  properties: P;
  geometry: BoundaryGeometry;
}

export interface BoundaryFeatureCollection<P> {
  type: "FeatureCollection";
  metadata: {
    source_id: string;
    crs: string;
    boundary_type: string;
    not_cadastral: boolean;
    feature_count?: number;
    simplification_tolerance_deg: number;
    coordinate_precision_decimals: number;
    area_note?: string;
    verification_status?: string;
    subdistrict_lgd_code?: string;
    taluka?: string;
    population_source_id?: string;
  };
  features: BoundaryFeature<P>[];
}

export interface VillageIndexEntry {
  vil_lgd: string;
  vilcode11: string | null;
  name: string;
  name_soi: string | null;
  aliases: string[];
  subdt_lgd: string;
  sdtcode11: string;
  taluka: string;
  gp_code: string | null;
  gp_name: string | null;
  block_lgd: string | null;
  block_name: string | null;
  pop_2011: number | null;
  area_sqkm: number;
  lon: number;
  lat: number;
  bbox: GeoBbox;
  parts: number;
  invalidated: boolean;
  remarks: string | null;
  in_c11: boolean;
  in_dm: boolean;
  events: string[];
}

export interface VillageIndexDocument {
  schema_version: number;
  source_id: string;
  population_source_id: string;
  datameet_cross_check_source_id: string;
  district_lgd_code: string;
  district_census_2011_code: string;
  village_count: number;
  note: string;
  villages: VillageIndexEntry[];
}

export interface VillageFeatureProperties {
  vil_lgd: string;
  vilcode11: string | null;
  name: string;
  name_soi: string | null;
  subdt_lgd: string;
  gp_name: string | null;
  pop_2011: number | null;
  area_sqkm: number;
  invalidated: boolean;
  has_event: boolean;
}

export interface FacilityRole {
  facility_name_as_reported: string;
  role: string;
  coordinate_status: string;
  map_point_allowed: boolean;
}

export interface SourceEvidence {
  source_id: string;
  url: string;
  locator: string;
  evidence_status: string;
}

export interface DiseaseEventRecord {
  record_schema_version: number;
  record_id: string;
  event_type: string;
  disease: {
    name: string;
    classification: string;
  };
  locality: {
    village_as_reported: string;
    subcentre_as_reported: string | null;
    taluka_as_reported: string;
    district_as_reported: string;
    geography_resolution: string;
    matched_village_lgd_code?: string;
    matched_village_census_2011_code?: string;
    matched_village_name_lgd?: string;
    matched_village_name_soi?: string;
    matched_gp_name?: string;
    adjacent_moghali_lgd_code?: string;
    join_basis?: string;
  };
  reporting: {
    programme: string;
    bulletin_week: number;
    year: number;
    bulletin_period?: string;
    event_id: string;
    reported_start_date: string;
    reported_end_date: string;
    status: string;
  };
  counts: {
    reported_cases: number;
    reported_deaths: number;
    laboratory_samples_tested: number | null;
    laboratory_samples_positive: number | null;
    laboratory_note?: string;
    water_samples_note?: string;
    case_count_basis: string;
    sample_counts_are_not_case_counts: boolean;
  };
  age_group_as_reported?: string;
  probable_source?: string;
  narrative_summary?: string;
  linked_facility_ids?: { facility_id: string; label: string; role: string }[];
  facility_roles: FacilityRole[];
  response_actions: string[];
  source_evidence: SourceEvidence[];
  publication: {
    status: string;
    limitations: string[];
  };
}
