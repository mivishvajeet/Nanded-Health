export type Lang = "en" | "mr";
export type View = "care" | "disease" | "hospital";
export type BasemapMode = "osm" | "light" | "none";
export type MapStatus = "loading" | "ready" | "tile_warning" | "webgl_error";

export interface LayerVisibility {
  basemap: boolean;
  districtOutline: boolean;
  talukaBoundaries: boolean;
  talukaLabels: boolean;
  villages: boolean;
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
    subcentre_as_reported: string;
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
    event_id: string;
    reported_start_date: string;
    reported_end_date: string;
    status: string;
  };
  counts: {
    reported_cases: number;
    reported_deaths: number;
    laboratory_samples_tested: number;
    laboratory_samples_positive: number;
    case_count_basis: string;
    sample_counts_are_not_case_counts: boolean;
  };
  facility_roles: FacilityRole[];
  response_actions: string[];
  source_evidence: SourceEvidence[];
  publication: {
    status: string;
    limitations: string[];
  };
}
