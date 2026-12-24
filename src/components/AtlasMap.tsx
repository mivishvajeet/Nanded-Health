import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl, {
  type Map as MapLibreMap,
  type MapLayerMouseEvent,
  type StyleSpecification,
} from "maplibre-gl";
import {
  AlertTriangle,
  HelpCircle,
  Layers,
  Loader2,
  Maximize2,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import {
  buildInverseDistrictMask,
  buildTalukaMetrics,
  CHOROPLETH_BREAKS,
  CHOROPLETH_RAMPS,
  getChoroplethColor,
  getMetricValue,
  type ChoroplethMode,
} from "../lib/analytics";
import { nandedDistrictGeoJson, nandedTalukasGeoJson } from "../lib/curatedData";
import {
  buildFacilitiesGeoJson,
  CATEGORY_LABELS,
  COORD_STATUS_LABELS,
  DEFAULT_ACTIVE_GROUPS,
  FACILITIES_DOC,
  FILTER_GROUP_META,
  getFacilityById,
  getGroupCounts,
} from "../lib/facilities";
import {
  computeBboxBounds,
  findTalukaByName,
  formatAreaSqKm,
  NANDED_DISTRICT_FEATURE,
  NANDED_TALUKA_FEATURES,
} from "../lib/geography";
import {
  ANGANWADI_DOC,
  loadAnganwadiGeoJson,
  type AnganwadiPointProps,
} from "../lib/anganwadis";
import { buildAnganwadiIconSvg, registerFacilityMapIcons } from "../lib/mapIcons";
import supportRaw from "../../data/curated/context/nanded-support-layers.json";
import {
  formatInteger,
  getVillageByLgd,
  loadTalukaVillagesGeoJson,
} from "../lib/villages";
import { FacilityIcon } from "./FacilityIcon";
import type {
  BasemapMode,
  BoundaryFeatureCollection,
  FacilityCategory,
  FacilityFilterGroup,
  FacilityRecord,
  Lang,
  LayerVisibility,
  MapStatus,
  TalukaProperties,
  VillageFeatureProperties,
  View,
} from "../types/atlas";

interface AtlasMapProps {
  lang: Lang;
  theme: "light" | "dark";
  view: View;
  selectedTaluka: string | null;
  selectedVillageLgd: string | null;
  selectedFacilityId: string | null;
  onSelectTaluka: (talukaNameEn: string | null) => void;
  onSelectVillage: (vilLgd: string | null) => void;
  onSelectFacility: (facilityId: string | null) => void;
  resetSignal: number;
  showAnganwadisSignal?: number;
  compact?: boolean;
}

const DISTRICT_SOURCE_ID = "nanded-district";
const MASK_SOURCE_ID = "nanded-outside-mask";
const TALUKA_SOURCE_ID = "nanded-talukas";
const VILLAGE_SOURCE_ID = "nanded-villages";
const FACILITY_SOURCE_ID = "nanded-facilities";
const ANGANWADI_SOURCE_ID = "nanded-anganwadis";
const SUPPORT_SOURCE_ID = "nanded-support-wash";
const REPAIR_ARC_SOURCE_ID = "nanded-repair-arc";

const SUPPORT_LABELS: Record<string, string> = {
  waste_processing_plant: "SBM Waste Processing Plant",
  public_toilet: "SBM Public / Community Toilet",
  veterinary_hospital: "Veterinary Hospital (One Health)",
  dumpsite: "SBM Dumpsite",
  landfill: "SBM Landfill",
  tribal_welfare_school: "Tribal Welfare School",
  child_care_institute: "Child Care Institute",
};

const SUPPORT_GEOJSON: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: supportRaw.points.map((p) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: [p.lon, p.lat] },
    properties: {
      layer: p.layer,
      name: p.name,
      subtype: p.subtype ?? "",
      taluka: p.taluka,
      source_id: p.source_id,
    },
  })),
};

const AWC_ICON_SRC = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  buildAnganwadiIconSvg(32)
)}`;

const EMPTY_FC: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
const GROUP_COUNTS = getGroupCounts();
const TALUKA_METRICS = buildTalukaMetrics();
const METRIC_BY_CODE = new Map(TALUKA_METRICS.map((m) => [m.subdt_lgd, m]));
const DISTRICT_MASK_FEATURE = buildInverseDistrictMask(
  NANDED_DISTRICT_FEATURE.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon
);

const GROUP_ICON_CATEGORY: Record<FacilityFilterGroup, FacilityCategory> = {
  hospitals: "district_hospital",
  phc_urban: "phc",
  subcentres: "subcentre",
  blood_banks: "blood_bank",
  directory: "directory_hospital",
};

const LEGEND_CATEGORIES: FacilityCategory[] = [
  "medical_college",
  "district_hospital",
  "women_hospital",
  "sdh",
  "chc_rh",
  "phc",
  "urban_centre",
  "blood_bank",
  "subcentre",
  "directory_hospital",
];

// Smooth cubic ease-out for silky zoom/fly transitions
const smoothEase = (t: number) => 1 - Math.pow(1 - t, 3);

function buildRepairArcGeoJson(
  facility: FacilityRecord | null
): GeoJSON.FeatureCollection {
  if (!facility || !facility.repaired || !facility.nin_orig_coord_flagged) {
    return EMPTY_FC;
  }
  const [ox, oy] = facility.nin_orig_coord_flagged;
  const tx = facility.lon;
  const ty = facility.lat;
  const mx = (ox + tx) / 2;
  const my = (oy + ty) / 2 + Math.hypot(tx - ox, ty - oy) * 0.18;
  const coords: [number, number][] = [];
  for (let i = 0; i <= 28; i += 1) {
    const t = i / 28;
    const inv = 1 - t;
    coords.push([
      inv * inv * ox + 2 * inv * t * mx + t * t * tx,
      inv * inv * oy + 2 * inv * t * my + t * t * ty,
    ]);
  }
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: { kind: "arc" },
        geometry: { type: "LineString", coordinates: coords },
      },
      {
        type: "Feature",
        properties: { kind: "old" },
        geometry: { type: "Point", coordinates: [ox, oy] },
      },
    ],
  };
}

function resolveMapStyle(
  basemapMode: BasemapMode,
  showBasemap: boolean,
  theme: "light" | "dark"
): string | StyleSpecification {
  if (!showBasemap || basemapMode === "none") {
    return {
      version: 8,
      glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
      sources: {},
      layers: [
        {
          id: "background",
          type: "background",
          paint: { "background-color": theme === "dark" ? "#151a17" : "#ebe8df" },
        },
      ],
    };
  }

  // OpenFreeMap: 100% keyless, watermark-free, crisp vector tiles!
  if (basemapMode === "light") {
    return theme === "dark"
      ? "https://tiles.openfreemap.org/styles/fiord"
      : "https://tiles.openfreemap.org/styles/positron";
  }

  if (basemapMode === "streets") {
    return theme === "dark"
      ? "https://tiles.openfreemap.org/styles/fiord"
      : "https://tiles.openfreemap.org/styles/liberty";
  }

  // Keyless Esri Light/Dark Gray raster fallback (HTTP 200, no API key required)
  const tileUrl =
    theme === "dark"
      ? "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
      : "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}";

  return {
    version: 8,
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      basemap: {
        type: "raster",
        tiles: [tileUrl],
        tileSize: 256,
        attribution: "Tiles © Esri · Boundaries: LGD",
      },
    },
    layers: [
      {
        id: "background",
        type: "background",
        paint: { "background-color": theme === "dark" ? "#151a17" : "#ebe8df" },
      },
      {
        id: "basemap-raster",
        type: "raster",
        source: "basemap",
        paint: { "raster-opacity": theme === "dark" ? 0.92 : 0.96 },
      },
    ],
  };
}

function buildChoroplethMatchExpr(
  mode: ChoroplethMode,
  theme: "light" | "dark"
): maplibregl.ExpressionSpecification | string {
  if (mode === "none") {
    return theme === "dark" ? "#3b6b56" : "#315b48";
  }
  const cases: (string | maplibregl.ExpressionSpecification)[] = [];
  for (const row of TALUKA_METRICS) {
    cases.push(row.subdt_lgd, getChoroplethColor(getMetricValue(row, mode), mode, theme));
  }
  return [
    "match",
    ["get", "subdistrict_lgd_code"],
    ...cases,
    theme === "dark" ? "#262b28" : "#e3e0d6",
  ] as unknown as maplibregl.ExpressionSpecification;
}

function addAtlasLayers(
  map: MapLibreMap,
  visibility: LayerVisibility,
  selectedTalukaCode: string | null,
  selectedVillageLgd: string | null,
  selectedFacilityId: string | null,
  villageData: BoundaryFeatureCollection<VillageFeatureProperties> | null,
  anganwadiData: GeoJSON.FeatureCollection<GeoJSON.Point, AnganwadiPointProps> | null,
  showAnganwadis: boolean,
  showSupport: boolean,
  activeGroups: Record<FacilityFilterGroup, boolean>,
  highlightDiseaseEvents: boolean,
  choropleth: ChoroplethMode,
  theme: "light" | "dark"
) {
  if (!map.getSource(MASK_SOURCE_ID)) {
    map.addSource(MASK_SOURCE_ID, {
      type: "geojson",
      data: DISTRICT_MASK_FEATURE as unknown as GeoJSON.Feature,
    });
  }
  if (!map.getSource(TALUKA_SOURCE_ID)) {
    map.addSource(TALUKA_SOURCE_ID, {
      type: "geojson",
      data: nandedTalukasGeoJson as unknown as GeoJSON.FeatureCollection,
    });
  }
  if (!map.getSource(VILLAGE_SOURCE_ID)) {
    map.addSource(VILLAGE_SOURCE_ID, {
      type: "geojson",
      data: (villageData as unknown as GeoJSON.FeatureCollection) ?? EMPTY_FC,
    });
  }
  if (!map.getSource(DISTRICT_SOURCE_ID)) {
    map.addSource(DISTRICT_SOURCE_ID, {
      type: "geojson",
      data: nandedDistrictGeoJson as unknown as GeoJSON.FeatureCollection,
    });
  }
  if (!map.getSource(FACILITY_SOURCE_ID)) {
    map.addSource(FACILITY_SOURCE_ID, {
      type: "geojson",
      data: buildFacilitiesGeoJson(activeGroups),
    });
  }
  if (!map.getSource(ANGANWADI_SOURCE_ID)) {
    map.addSource(ANGANWADI_SOURCE_ID, {
      type: "geojson",
      data: (anganwadiData as unknown as GeoJSON.FeatureCollection) ?? EMPTY_FC,
      cluster: true,
      clusterMaxZoom: 12,
      clusterRadius: 48,
    });
  }
  if (!map.getSource(SUPPORT_SOURCE_ID)) {
    map.addSource(SUPPORT_SOURCE_ID, {
      type: "geojson",
      data: SUPPORT_GEOJSON,
    });
  }
  if (!map.getSource(REPAIR_ARC_SOURCE_ID)) {
    map.addSource(REPAIR_ARC_SOURCE_ID, {
      type: "geojson",
      data: buildRepairArcGeoJson(getFacilityById(selectedFacilityId)),
    });
  }

  const talukaVis = visibility.talukaBoundaries ? "visible" : "none";
  const villageVis = visibility.villages ? "visible" : "none";
  const districtVis = visibility.districtOutline ? "visible" : "none";
  const facVis = visibility.facilities ? "visible" : "none";
  const awcVis = showAnganwadis ? "visible" : "none";
  const supVis = showSupport ? "visible" : "none";
  const isDark = theme === "dark";

  // Soft outside-district focus mask so Nanded stands out cleanly
  if (!map.getLayer("outside-mask")) {
    map.addLayer({
      id: "outside-mask",
      type: "fill",
      source: MASK_SOURCE_ID,
      layout: { visibility: districtVis },
      paint: {
        "fill-color": isDark ? "#0d120f" : "#efeae0",
        "fill-opacity": isDark ? 0.52 : 0.44,
      },
    });
  }

  // Taluka base fill (choropleth-ready)
  if (!map.getLayer("talukas-fill")) {
    map.addLayer({
      id: "talukas-fill",
      type: "fill",
      source: TALUKA_SOURCE_ID,
      layout: { visibility: talukaVis },
      paint: {
        "fill-color": buildChoroplethMatchExpr(choropleth, theme) as never,
        "fill-opacity": choropleth === "none" ? (isDark ? 0.14 : 0.05) : isDark ? 0.6 : 0.64,
        "fill-opacity-transition": { duration: 280 },
      },
    });
  }

  if (!map.getLayer("talukas-hover-fill")) {
    map.addLayer({
      id: "talukas-hover-fill",
      type: "fill",
      source: TALUKA_SOURCE_ID,
      layout: { visibility: talukaVis },
      filter: ["==", ["get", "subdistrict_lgd_code"], ""],
      paint: {
        "fill-color": isDark ? "#87b89c" : "#315b48",
        "fill-opacity": 0.16,
      },
    });
  }

  // Revenue villages (lazy-loaded per selected taluka)
  if (!map.getLayer("villages-fill")) {
    map.addLayer({
      id: "villages-fill",
      type: "fill",
      source: VILLAGE_SOURCE_ID,
      layout: { visibility: villageVis },
      paint: {
        "fill-color": [
          "case",
          ["==", ["get", "has_event"], true],
          "#c05737",
          ["==", ["get", "invalidated"], true],
          "#8b8170",
          isDark ? "#6fa183" : "#315b48",
        ],
        "fill-opacity": [
          "case",
          ["==", ["get", "has_event"], true],
          highlightDiseaseEvents ? 0.44 : 0.26,
          ["==", ["get", "invalidated"], true],
          0.16,
          0.07,
        ],
      },
    });
  }

  if (!map.getLayer("villages-hover-fill")) {
    map.addLayer({
      id: "villages-hover-fill",
      type: "fill",
      source: VILLAGE_SOURCE_ID,
      layout: { visibility: villageVis },
      filter: ["==", ["get", "vil_lgd"], ""],
      paint: { "fill-color": isDark ? "#9ecbb0" : "#315b48", "fill-opacity": 0.24 },
    });
  }

  if (!map.getLayer("villages-line")) {
    map.addLayer({
      id: "villages-line",
      type: "line",
      source: VILLAGE_SOURCE_ID,
      layout: { visibility: villageVis, "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": [
          "case",
          ["==", ["get", "has_event"], true],
          "#8e3e24",
          isDark ? "#79a489" : "#4b6d5b",
        ],
        "line-width": ["case", ["==", ["get", "has_event"], true], 2, 0.72],
        "line-opacity": 0.74,
      },
    });
  }

  if (!map.getLayer("villages-selected-fill")) {
    map.addLayer({
      id: "villages-selected-fill",
      type: "fill",
      source: VILLAGE_SOURCE_ID,
      layout: { visibility: villageVis },
      filter: ["==", ["get", "vil_lgd"], selectedVillageLgd ?? ""],
      paint: { "fill-color": "#c05737", "fill-opacity": 0.34 },
    });
  }

  if (!map.getLayer("villages-selected-line")) {
    map.addLayer({
      id: "villages-selected-line",
      type: "line",
      source: VILLAGE_SOURCE_ID,
      layout: { visibility: villageVis, "line-join": "round", "line-cap": "round" },
      filter: ["==", ["get", "vil_lgd"], selectedVillageLgd ?? ""],
      paint: { "line-color": "#7b2f16", "line-width": 2.4 },
    });
  }

  // Taluka outlines
  if (!map.getLayer("talukas-line")) {
    map.addLayer({
      id: "talukas-line",
      type: "line",
      source: TALUKA_SOURCE_ID,
      layout: { visibility: talukaVis, "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": isDark ? "#7ca78c" : "#2d5542",
        "line-width": 1.2,
        "line-opacity": isDark ? 0.65 : 0.74,
      },
    });
  }

  if (!map.getLayer("talukas-selected-line")) {
    map.addLayer({
      id: "talukas-selected-line",
      type: "line",
      source: TALUKA_SOURCE_ID,
      layout: { visibility: talukaVis, "line-join": "round", "line-cap": "round" },
      filter: ["==", ["get", "subdistrict_lgd_code"], selectedTalukaCode ?? ""],
      paint: {
        "line-color": isDark ? "#cfe7d7" : "#163125",
        "line-width": 2.6,
      },
    });
  }

  // District outline with soft casing
  if (!map.getLayer("district-outline-casing")) {
    map.addLayer({
      id: "district-outline-casing",
      type: "line",
      source: DISTRICT_SOURCE_ID,
      layout: { visibility: districtVis, "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": isDark ? "#0d1310" : "#faf8f2",
        "line-width": 4.8,
        "line-opacity": 0.9,
      },
    });
  }

  if (!map.getLayer("district-outline")) {
    map.addLayer({
      id: "district-outline",
      type: "line",
      source: DISTRICT_SOURCE_ID,
      layout: { visibility: districtVis, "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": isDark ? "#9bd1b1" : "#173426",
        "line-width": 2.3,
      },
    });
  }

  // Repair arc (shows where a broken NIN coordinate moved FROM -> TO!)
  if (!map.getLayer("repair-arc-line")) {
    map.addLayer({
      id: "repair-arc-line",
      type: "line",
      source: REPAIR_ARC_SOURCE_ID,
      filter: ["==", ["get", "kind"], "arc"],
      paint: {
        "line-color": "#c05737",
        "line-width": 2.6,
        "line-dasharray": [2.2, 1.8],
        "line-opacity": 0.9,
      },
    });
  }
  if (!map.getLayer("repair-arc-old-dot")) {
    map.addLayer({
      id: "repair-arc-old-dot",
      type: "circle",
      source: REPAIR_ARC_SOURCE_ID,
      filter: ["==", ["get", "kind"], "old"],
      paint: {
        "circle-radius": 6.5,
        "circle-color": "#b63426",
        "circle-stroke-color": "#fff",
        "circle-stroke-width": 2,
      },
    });
  }

  // Clustered ICDS Anganwadis (4,121 points lazily loaded when toggled ON!)
  if (!map.getLayer("anganwadi-clusters")) {
    map.addLayer({
      id: "anganwadi-clusters",
      type: "circle",
      source: ANGANWADI_SOURCE_ID,
      filter: ["has", "point_count"],
      layout: { visibility: awcVis },
      paint: {
        "circle-color": [
          "step",
          ["get", "point_count"],
          "#e69f55",
          40,
          "#d4721f",
          160,
          "#b04b12",
        ],
        "circle-radius": ["step", ["get", "point_count"], 14, 40, 19, 160, 24],
        "circle-stroke-color": "#fff",
        "circle-stroke-width": 2.2,
        "circle-opacity": 0.92,
      },
    });
  }
  if (!map.getLayer("anganwadi-cluster-count")) {
    map.addLayer({
      id: "anganwadi-cluster-count",
      type: "symbol",
      source: ANGANWADI_SOURCE_ID,
      filter: ["has", "point_count"],
      layout: {
        visibility: awcVis,
        "text-field": ["get", "point_count_abbreviated"],
        "text-font": ["Noto Sans Bold"],
        "text-size": 11,
        "text-allow-overlap": true,
      },
      paint: { "text-color": "#ffffff" },
    });
  }
  if (!map.getLayer("anganwadi-points")) {
    map.addLayer({
      id: "anganwadi-points",
      type: "symbol",
      source: ANGANWADI_SOURCE_ID,
      filter: ["!", ["has", "point_count"]],
      layout: {
        visibility: awcVis,
        "icon-image": "atlas-icon-anganwadi",
        "icon-size": ["interpolate", ["linear"], ["zoom"], 10, 0.36, 12.5, 0.54, 15, 0.78],
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
      },
      paint: { "icon-opacity": 0.95 },
    });
  }

  // Toggleable WASH, Waste, Veterinary & Tribal-School Context Points (285 ST_Within-clipped)
  if (!map.getLayer("support-wash-points")) {
    map.addLayer({
      id: "support-wash-points",
      type: "circle",
      source: SUPPORT_SOURCE_ID,
      layout: { visibility: supVis },
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 4, 12, 6.5, 15, 8.5],
        "circle-color": [
          "match",
          ["get", "layer"],
          "public_toilet",
          "#2d5f78",
          "veterinary_hospital",
          "#4d7c3f",
          "tribal_welfare_school",
          "#b44527",
          "child_care_institute",
          "#8d3f5b",
          "#8c6239",
        ],
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 1.6,
        "circle-opacity": 0.92,
      },
    });
  }

  // Selected facility ring (under the custom SVG icon!)
  if (!map.getLayer("facilities-selected-ring")) {
    map.addLayer({
      id: "facilities-selected-ring",
      type: "circle",
      source: FACILITY_SOURCE_ID,
      layout: { visibility: facVis },
      filter: ["==", ["get", "id"], selectedFacilityId ?? ""],
      paint: {
        "circle-radius": 20,
        "circle-color": "rgba(182,91,61,0.18)",
        "circle-stroke-color": "#c05737",
        "circle-stroke-width": 2.6,
      },
    });
  }

  // Sub-Centres — compact health hut SVG icons (subtle at district zoom, crisp zoomed in)
  if (!map.getLayer("facilities-subcentres")) {
    map.addLayer({
      id: "facilities-subcentres",
      type: "symbol",
      source: FACILITY_SOURCE_ID,
      layout: {
        visibility: facVis,
        "icon-image": "atlas-icon-subcentre",
        "icon-size": ["interpolate", ["linear"], ["zoom"], 7.5, 0.28, 9.8, 0.48, 12.5, 0.72, 15, 0.9],
        "icon-allow-overlap": ["step", ["zoom"], false, 9.8, true],
        "icon-ignore-placement": true,
      },
      filter: ["==", ["get", "group"], "subcentres"],
      paint: {
        "icon-opacity": ["interpolate", ["linear"], ["zoom"], 7.5, 0.56, 9.8, 0.92, 12, 1],
        "icon-opacity-transition": { duration: 220 },
      },
    });
  }

  // Major facilities — PHC house, Urban clinic, Blood drop, CHC octagon, NHP "H"
  if (!map.getLayer("facilities-major")) {
    map.addLayer({
      id: "facilities-major",
      type: "symbol",
      source: FACILITY_SOURCE_ID,
      filter: ["all", ["!=", ["get", "group"], "subcentres"], [">", ["get", "tier"], 4]],
      layout: {
        visibility: facVis,
        "icon-image": ["concat", "atlas-icon-", ["get", "category"]],
        "icon-size": [
          "interpolate",
          ["linear"],
          ["zoom"],
          7.5,
          ["case", ["<=", ["get", "tier"], 6], 0.56, 0.44],
          10.5,
          ["case", ["<=", ["get", "tier"], 6], 0.76, 0.62],
          13.5,
          ["case", ["<=", ["get", "tier"], 6], 0.96, 0.84],
        ],
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
        "symbol-sort-key": ["get", "tier"],
      },
      paint: {
        "icon-opacity": 0.98,
      },
    });
  }

  // Top-tier hospitals — GMC shield crest, District Hospital cross, Women's Hospital heart, SDH "H"
  if (!map.getLayer("facilities-tier1")) {
    map.addLayer({
      id: "facilities-tier1",
      type: "symbol",
      source: FACILITY_SOURCE_ID,
      filter: ["<=", ["get", "tier"], 4],
      layout: {
        visibility: facVis,
        "icon-image": ["concat", "atlas-icon-", ["get", "category"]],
        "icon-size": ["interpolate", ["linear"], ["zoom"], 7.5, 0.7, 10.5, 0.9, 13.5, 1.12],
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
        "symbol-sort-key": ["get", "tier"],
      },
      paint: {
        "icon-opacity": 1,
      },
    });
  }
}

const MAPPED_FAC_COUNT = FACILITIES_DOC.mapped_count;

const mapText = {
  en: {
    badge: "MAP",
    subBadge: `Vector Map · No API Key · ${MAPPED_FAC_COUNT} health facilities`,
    subBadgeStreets: `Detailed Streets · ${MAPPED_FAC_COUNT} health facilities`,
    subBadgeEsri: `Esri Light Gray · ${MAPPED_FAC_COUNT} health facilities`,
    subBadgeNone: `Boundaries only · ${MAPPED_FAC_COUNT} health facilities`,
    loadingVillages: "Loading villages…",
    reset: "Reset to district view",
    layers: "Map style & layers",
    basemap: "Background map",
    light: "Clean Light",
    streets: "Streets",
    esri: "Esri Gray",
    none: "Minimal",
    shading: "Color by",
    shadeNone: "Outlines",
    shadeFac: "Facilities",
    shadeRate: "Per 100k*",
    shadePop: "Population",
    districtLayer: "District outline",
    talukaLayer: "16 talukas",
    villageLayer: "Villages (zoomed in)",
    facilityLayer: `Health icons (${MAPPED_FAC_COUNT})`,
    labelLayer: "Taluka names",
    mapKey: "Icons",
    mapKeyTitle: "WHAT EACH ICON MEANS",
    tileWarning: "Background map had trouble loading. Try Esri Gray or Minimal mode.",
    useEsri: "Try Esri Gray",
    useOffline: "Minimal mode",
    retry: "Retry",
    webglErrorTitle: "Interactive map could not start",
    webglErrorBody:
      "Your browser blocked WebGL rendering. Use search and the simple charts below to explore every facility, village, and health indicator.",
    clickHint: "Click to open",
    lgdLabel: "LGD",
    areaUnit: "km²",
    popLabel: "Pop (2011)",
    popMissing: "no Census record",
    gpLabel: "GP",
    eventBadge: "IDSP outbreak record",
    invalidatedBadge: "Invalidated in LGD",
    fullscreen: "Fullscreen",
    elegaonPin: "Elegaon · 10 cases",
    anganwadis: "Anganwadis",
    loadingAwc: "Loading 4,121 Anganwadis…",
    awcClusterHint: "Click cluster to zoom in",
    awcMiniTag: "Mini Anganwadi",
    awcSector: "Sector",
  },
  mr: {
    badge: "नकाशा",
    subBadge: `स्वच्छ वेक्टर नकाशा · ${MAPPED_FAC_COUNT} आरोग्य केंद्रे`,
    subBadgeStreets: `सविस्तर रस्ते · ${MAPPED_FAC_COUNT} आरोग्य केंद्रे`,
    subBadgeEsri: `Esri राखाडी नकाशा · ${MAPPED_FAC_COUNT} केंद्रे`,
    subBadgeNone: `फक्त सीमा · ${MAPPED_FAC_COUNT} आरोग्य केंद्रे`,
    loadingVillages: "गावे लोड होत आहेत…",
    reset: "जिल्हा दृश्य पूर्ववत करा",
    layers: "नकाशा प्रकार व थर",
    basemap: "मूळ नकाशा",
    light: "स्वच्छ",
    streets: "रस्ते",
    esri: "Esri राखाडी",
    none: "किमान",
    shading: "रंगछटा",
    shadeNone: "सीमा",
    shadeFac: "केंद्रे",
    shadeRate: "प्रति १ लाख*",
    shadePop: "लोकसंख्या",
    districtLayer: "जिल्हा सीमा",
    talukaLayer: "१६ तालुके",
    villageLayer: "गावे (झूम केल्यावर)",
    facilityLayer: `आरोग्य चिन्हे (${MAPPED_FAC_COUNT})`,
    labelLayer: "तालुका नावे",
    mapKey: "चिन्हे",
    mapKeyTitle: "प्रत्येक चिन्हाचा अर्थ",
    tileWarning: "मूळ नकाशा लोड झाला नाही. Esri राखाडी किंवा किमान मोड निवडा.",
    useEsri: "Esri वापरा",
    useOffline: "किमान मोड",
    retry: "पुन्हा प्रयत्न",
    webglErrorTitle: "नकाशा सुरू होऊ शकला नाही",
    webglErrorBody: "ब्राउझरमध्ये WebGL बंद आहे. खालील शोध व सोपे आलेख वापरा.",
    clickHint: "पहाण्यासाठी क्लिक करा",
    lgdLabel: "LGD",
    areaUnit: "चौ. किमी",
    popLabel: "लोकसंख्या (२०११)",
    popMissing: "नोंद उपलब्ध नाही",
    gpLabel: "ग्रामपंचायत",
    eventBadge: "IDSP उद्रेक नोंद",
    invalidatedBadge: "LGD मध्ये रद्द नोंद",
    fullscreen: "पूर्ण स्क्रीन",
    elegaonPin: "एलगाव · १० प्रकरणे",
    anganwadis: "अंगणवाड्या",
    loadingAwc: "४,१२१ अंगणवाड्या लोड होत आहेत…",
    awcClusterHint: "झूम करण्यासाठी क्लिक करा",
    awcMiniTag: "मिनी अंगणवाडी",
    awcSector: "बीट / क्षेत्र",
  },
} as const;

type HoverState =
  | { kind: "taluka"; props: TalukaProperties; x: number; y: number }
  | { kind: "village"; props: VillageFeatureProperties; x: number; y: number }
  | { kind: "facility"; record: FacilityRecord; x: number; y: number }
  | { kind: "anganwadi"; props: AnganwadiPointProps; x: number; y: number }
  | { kind: "support"; props: { layer: string; name: string; subtype: string; taluka: string; source_id: string }; x: number; y: number };

const ELEGAON_COORD: [number, number] = [77.7127, 19.10946];

export function AtlasMap({
  lang,
  theme,
  view,
  selectedTaluka,
  selectedVillageLgd,
  selectedFacilityId,
  onSelectTaluka,
  onSelectVillage,
  onSelectFacility,
  resetSignal,
  showAnganwadisSignal = 0,
  compact = false,
}: AtlasMapProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const eventMarkerRef = useRef<maplibregl.Marker | null>(null);
  const tileErrorCountRef = useRef(0);

  const onSelectTalukaRef = useRef(onSelectTaluka);
  const onSelectVillageRef = useRef(onSelectVillage);
  const onSelectFacilityRef = useRef(onSelectFacility);
  const selectedCodeRef = useRef<string | null>(null);
  const selectedVillageRef = useRef<string | null>(null);
  const selectedFacilityRef = useRef<string | null>(null);
  const villageDataRef = useRef<BoundaryFeatureCollection<VillageFeatureProperties> | null>(null);
  const anganwadiDataRef = useRef<GeoJSON.FeatureCollection<GeoJSON.Point, AnganwadiPointProps> | null>(null);
  const showAnganwadisRef = useRef(false);
  const showSupportRef = useRef(false);
  const viewRef = useRef<View>(view);
  const activeGroupsRef = useRef<Record<FacilityFilterGroup, boolean>>(DEFAULT_ACTIVE_GROUPS);
  const choroplethRef = useRef<ChoroplethMode>("none");
  const themeRef = useRef<"light" | "dark">(theme);
  const layersRef = useRef<LayerVisibility>({
    basemap: true,
    districtOutline: true,
    talukaBoundaries: true,
    talukaLabels: true,
    villages: true,
    facilities: true,
  });

  const [status, setStatus] = useState<MapStatus>("loading");
  const [basemapMode, setBasemapMode] = useState<BasemapMode>("light");
  const [choropleth, setChoropleth] = useState<ChoroplethMode>("none");
  const [layersOpen, setLayersOpen] = useState(false);
  const [keyOpen, setKeyOpen] = useState(false);
  const [layers, setLayers] = useState<LayerVisibility>(layersRef.current);
  const [activeGroups, setActiveGroups] =
    useState<Record<FacilityFilterGroup, boolean>>(DEFAULT_ACTIVE_GROUPS);
  const [loadingVillages, setLoadingVillages] = useState(false);
  const [showAnganwadis, setShowAnganwadis] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [loadingAwc, setLoadingAwc] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(8);
  const [hovered, setHovered] = useState<HoverState | null>(null);
  const [styleRevision, setStyleRevision] = useState(0);

  const t = mapText[lang];
  const selectedFeature = findTalukaByName(selectedTaluka);
  const selectedCode = selectedFeature?.properties.subdistrict_lgd_code ?? null;
  const selectedVillageEntry = getVillageByLgd(selectedVillageLgd);
  const selectedFacilityEntry = getFacilityById(selectedFacilityId);

  const subBadge = useMemo(() => {
    if (!layers.basemap || basemapMode === "none") return t.subBadgeNone;
    if (basemapMode === "streets") return t.subBadgeStreets;
    if (basemapMode === "esri") return t.subBadgeEsri;
    return t.subBadge;
  }, [basemapMode, layers.basemap, t]);

  useEffect(() => {
    onSelectTalukaRef.current = onSelectTaluka;
    onSelectVillageRef.current = onSelectVillage;
    onSelectFacilityRef.current = onSelectFacility;
    selectedCodeRef.current = selectedCode;
    selectedVillageRef.current = selectedVillageLgd;
    selectedFacilityRef.current = selectedFacilityId;
    viewRef.current = view;
    activeGroupsRef.current = activeGroups;
    choroplethRef.current = choropleth;
    themeRef.current = theme;
    layersRef.current = layers;
    showAnganwadisRef.current = showAnganwadis;
    showSupportRef.current = showSupport;
  }, [
    onSelectTaluka,
    onSelectVillage,
    onSelectFacility,
    selectedCode,
    selectedVillageLgd,
    selectedFacilityId,
    view,
    activeGroups,
    choropleth,
    theme,
    layers,
    showAnganwadis,
    showSupport,
  ]);

  // Initialize MapLibre once with keyless OpenFreeMap vector tiles + smooth transitions
  useEffect(() => {
    const container = mapElRef.current;
    if (!container || mapRef.current) return;

    let map: MapLibreMap;
    try {
      map = new maplibregl.Map({
        container,
        style: resolveMapStyle("light", true, themeRef.current),
        bounds: computeBboxBounds(NANDED_DISTRICT_FEATURE.properties.bbox),
        fitBoundsOptions: { padding: { top: 64, bottom: 84, left: 32, right: 56 } },
        minZoom: 6.5,
        maxZoom: 17.5,
        fadeDuration: 220,
        attributionControl: { compact: true },
      });
    } catch {
      setStatus("webgl_error");
      return;
    }

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 100, unit: "metric" }), "bottom-left");

    map.on("zoom", () => setZoomLevel(map.getZoom()));

    const interactiveFacLayers = ["facilities-tier1", "facilities-major", "facilities-subcentres"];
    const bindInteractions = () => {
      const handleFacMove = (e: MapLayerMouseEvent) => {
        const feature = e.features?.[0];
        if (!feature?.properties) return;
        const rec = getFacilityById(String(feature.properties.id));
        if (!rec) return;
        map.getCanvas().style.cursor = "pointer";
        setHovered({ kind: "facility", record: rec, x: e.point.x, y: e.point.y });
      };
      const handleFacClick = (e: MapLayerMouseEvent) => {
        const feature = e.features?.[0];
        if (!feature?.properties) return;
        onSelectFacilityRef.current(String(feature.properties.id));
      };
      for (const layerId of interactiveFacLayers) {
        map.on("mousemove", layerId, handleFacMove);
        map.on("mouseleave", layerId, () => {
          map.getCanvas().style.cursor = "";
          setHovered(null);
        });
        map.on("click", layerId, handleFacClick);
      }

      // Anganwadi cluster expansion + individual Anganwadi hover/click
      map.on("mouseenter", "anganwadi-clusters", () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "anganwadi-clusters", () => {
        map.getCanvas().style.cursor = "";
      });
      map.on("click", "anganwadi-clusters", (e: MapLayerMouseEvent) => {
        const feat = e.features?.[0];
        if (!feat || feat.geometry.type !== "Point") return;
        const clusterId = feat.properties?.cluster_id;
        const coords = feat.geometry.coordinates as [number, number];
        const src = map.getSource(ANGANWADI_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
        if (!src || clusterId === undefined) return;
        src.getClusterExpansionZoom(Number(clusterId)).then((zoom) => {
          map.easeTo({
            center: coords,
            zoom: zoom + 0.4,
            duration: 650,
            easing: smoothEase,
          });
        }).catch(() => {});
      });

      map.on("mousemove", "anganwadi-points", (e: MapLayerMouseEvent) => {
        const feat = e.features?.[0];
        if (!feat?.properties) return;
        map.getCanvas().style.cursor = "pointer";
        setHovered({
          kind: "anganwadi",
          props: feat.properties as unknown as AnganwadiPointProps,
          x: e.point.x,
          y: e.point.y,
        });
      });
      map.on("mouseleave", "anganwadi-points", () => {
        map.getCanvas().style.cursor = "";
        setHovered(null);
      });
      map.on("click", "anganwadi-points", (e: MapLayerMouseEvent) => {
        const feat = e.features?.[0];
        if (!feat?.properties) return;
        const vCode = String(feat.properties.v ?? "");
        if (vCode) onSelectVillageRef.current(vCode);
      });

      map.on("mousemove", "support-wash-points", (e: MapLayerMouseEvent) => {
        const feat = e.features?.[0];
        if (!feat?.properties) return;
        map.getCanvas().style.cursor = "pointer";
        setHovered({
          kind: "support",
          props: {
            layer: String(feat.properties.layer ?? ""),
            name: String(feat.properties.name ?? "Context site"),
            subtype: String(feat.properties.subtype ?? ""),
            taluka: String(feat.properties.taluka ?? ""),
            source_id: String(feat.properties.source_id ?? ""),
          },
          x: e.point.x,
          y: e.point.y,
        });
      });
      map.on("mouseleave", "support-wash-points", () => {
        map.getCanvas().style.cursor = "";
        setHovered(null);
      });

      map.on("mousemove", "villages-fill", (e: MapLayerMouseEvent) => {
        const facHits = interactiveFacLayers.filter((id) => Boolean(map.getLayer(id)));
        if (facHits.length && map.queryRenderedFeatures(e.point, { layers: facHits }).length > 0) {
          return;
        }
        const feature = e.features?.[0];
        if (!feature?.properties) return;
        const p = feature.properties as unknown as VillageFeatureProperties;
        map.getCanvas().style.cursor = "pointer";
        if (map.getLayer("villages-hover-fill")) {
          map.setFilter("villages-hover-fill", ["==", ["get", "vil_lgd"], String(p.vil_lgd)]);
        }
        if (map.getLayer("talukas-hover-fill")) {
          map.setFilter("talukas-hover-fill", ["==", ["get", "subdistrict_lgd_code"], ""]);
        }
        setHovered({
          kind: "village",
          props: {
            ...p,
            vil_lgd: String(p.vil_lgd),
            has_event: Boolean(p.has_event),
            invalidated: Boolean(p.invalidated),
          },
          x: e.point.x,
          y: e.point.y,
        });
      });

      map.on("mouseleave", "villages-fill", () => {
        if (map.getLayer("villages-hover-fill")) {
          map.setFilter("villages-hover-fill", ["==", ["get", "vil_lgd"], ""]);
        }
        setHovered(null);
      });

      map.on("click", "villages-fill", (e: MapLayerMouseEvent) => {
        const facHits = interactiveFacLayers.filter((id) => Boolean(map.getLayer(id)));
        if (facHits.length && map.queryRenderedFeatures(e.point, { layers: facHits }).length > 0) {
          return;
        }
        const feature = e.features?.[0];
        if (!feature?.properties) return;
        onSelectVillageRef.current(String(feature.properties.vil_lgd));
      });

      map.on("mousemove", "talukas-fill", (e: MapLayerMouseEvent) => {
        const upper = [...interactiveFacLayers, "villages-fill"].filter((id) =>
          Boolean(map.getLayer(id))
        );
        if (upper.length && map.queryRenderedFeatures(e.point, { layers: upper }).length > 0) {
          return;
        }
        const feature = e.features?.[0];
        if (!feature?.properties) return;
        const code = String(feature.properties.subdistrict_lgd_code);
        map.getCanvas().style.cursor = "pointer";
        if (map.getLayer("talukas-hover-fill")) {
          map.setFilter("talukas-hover-fill", ["==", ["get", "subdistrict_lgd_code"], code]);
        }
        const raw = NANDED_TALUKA_FEATURES.find(
          (f) => f.properties.subdistrict_lgd_code === code
        );
        if (raw) {
          setHovered({ kind: "taluka", props: raw.properties, x: e.point.x, y: e.point.y });
        }
      });

      map.on("mouseleave", "talukas-fill", () => {
        map.getCanvas().style.cursor = "";
        if (map.getLayer("talukas-hover-fill")) {
          map.setFilter("talukas-hover-fill", ["==", ["get", "subdistrict_lgd_code"], ""]);
        }
        setHovered(null);
      });

      map.on("click", "talukas-fill", (e: MapLayerMouseEvent) => {
        const upper = [...interactiveFacLayers, "villages-fill"].filter((id) =>
          Boolean(map.getLayer(id))
        );
        if (upper.length && map.queryRenderedFeatures(e.point, { layers: upper }).length > 0) {
          return;
        }
        const feature = e.features?.[0];
        if (!feature?.properties) return;
        const code = String(feature.properties.subdistrict_lgd_code);
        const match = NANDED_TALUKA_FEATURES.find(
          (f) => f.properties.subdistrict_lgd_code === code
        );
        if (match) onSelectTalukaRef.current(match.properties.name_en);
      });
    };

    const hydrateStyle = () => {
      registerFacilityMapIcons(map).finally(() => {
        addAtlasLayers(
          map,
          layersRef.current,
          selectedCodeRef.current,
          selectedVillageRef.current,
          selectedFacilityRef.current,
          villageDataRef.current,
          anganwadiDataRef.current,
          showAnganwadisRef.current,
          showSupportRef.current,
          activeGroupsRef.current,
          viewRef.current === "disease",
          choroplethRef.current,
          themeRef.current
        );
      });
    };

    map.on("style.load", hydrateStyle);
    map.on("styleimagemissing", () => {
      registerFacilityMapIcons(map);
    });

    map.on("load", () => {
      setStatus((prev) => (prev === "tile_warning" ? prev : "ready"));
      map.resize();
      setZoomLevel(map.getZoom());
    });

    map.on("error", (ev) => {
      const msg = ev.error?.message ?? "";
      const sourceId = (ev as unknown as { sourceId?: string }).sourceId;
      if (
        msg.includes("Failed to fetch") ||
        msg.includes("tile") ||
        msg.includes("403") ||
        sourceId === "basemap" ||
        sourceId === "openmaptiles"
      ) {
        tileErrorCountRef.current += 1;
        if (tileErrorCountRef.current >= 2) {
          setStatus("tile_warning");
        }
      }
    });

    bindInteractions();

    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => map.resize()) : null;
    if (observer && stageRef.current) observer.observe(stageRef.current);

    return () => {
      observer?.disconnect();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      eventMarkerRef.current?.remove();
      eventMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Swap basemap/theme smoothly
  const firstStyleEffect = useRef(true);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (firstStyleEffect.current) {
      firstStyleEffect.current = false;
      return;
    }
    tileErrorCountRef.current = 0;
    setStatus("loading");
    map.setStyle(resolveMapStyle(basemapMode, layers.basemap, theme));
    const onIdle = () => setStatus((prev) => (prev === "tile_warning" ? prev : "ready"));
    map.once("idle", onIdle);
    return () => {
      map.off("idle", onIdle);
    };
  }, [basemapMode, layers.basemap, theme, styleRevision]);

  // Update choropleth fill without reloading basemap
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getLayer("talukas-fill")) return;
    map.setPaintProperty("talukas-fill", "fill-color", buildChoroplethMatchExpr(choropleth, theme) as never);
    map.setPaintProperty(
      "talukas-fill",
      "fill-opacity",
      choropleth === "none" ? (theme === "dark" ? 0.14 : 0.05) : theme === "dark" ? 0.6 : 0.64
    );
  }, [choropleth, theme]);

  // Layer visibility & disease emphasis
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    const talukaVis = layers.talukaBoundaries ? "visible" : "none";
    for (const id of ["talukas-fill", "talukas-hover-fill", "talukas-line", "talukas-selected-line"]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", talukaVis);
    }

    const villageVis = layers.villages ? "visible" : "none";
    for (const id of [
      "villages-fill",
      "villages-hover-fill",
      "villages-line",
      "villages-selected-fill",
      "villages-selected-line",
    ]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", villageVis);
    }
    if (map.getLayer("villages-fill")) {
      map.setPaintProperty("villages-fill", "fill-opacity", [
        "case",
        ["==", ["get", "has_event"], true],
        view === "disease" ? 0.44 : 0.26,
        ["==", ["get", "invalidated"], true],
        0.16,
        0.07,
      ]);
    }

    const districtVis = layers.districtOutline ? "visible" : "none";
    for (const id of ["district-outline-casing", "district-outline", "outside-mask"]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", districtVis);
    }

    const facVis = layers.facilities ? "visible" : "none";
    for (const id of [
      "facilities-tier1",
      "facilities-major",
      "facilities-subcentres",
      "facilities-selected-ring",
    ]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", facVis);
    }

    const awcVis = showAnganwadis ? "visible" : "none";
    for (const id of ["anganwadi-clusters", "anganwadi-cluster-count", "anganwadi-points"]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", awcVis);
    }

    if (map.getLayer("support-wash-points")) {
      map.setLayoutProperty("support-wash-points", "visibility", showSupport ? "visible" : "none");
    }
  }, [
    layers.districtOutline,
    layers.talukaBoundaries,
    layers.villages,
    layers.facilities,
    showAnganwadis,
    showSupport,
    view,
    styleRevision,
  ]);

  // Turn on Anganwadis lazily when toggled or triggered by quick-jump chip
  useEffect(() => {
    if (showAnganwadisSignal > 0) setShowAnganwadis(true);
  }, [showAnganwadisSignal]);

  useEffect(() => {
    if (!showAnganwadis) return;
    if (anganwadiDataRef.current) {
      const src = mapRef.current?.getSource(ANGANWADI_SOURCE_ID) as
        | maplibregl.GeoJSONSource
        | undefined;
      src?.setData(anganwadiDataRef.current as unknown as GeoJSON.FeatureCollection);
      return;
    }
    let cancelled = false;
    setLoadingAwc(true);
    loadAnganwadiGeoJson()
      .then((fc) => {
        if (cancelled) return;
        anganwadiDataRef.current = fc;
        const src = mapRef.current?.getSource(ANGANWADI_SOURCE_ID) as
          | maplibregl.GeoJSONSource
          | undefined;
        src?.setData(fc as unknown as GeoJSON.FeatureCollection);
        setLoadingAwc(false);
      })
      .catch(() => {
        if (!cancelled) setLoadingAwc(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showAnganwadis]);

  // Update facility source when category filter chips change
  useEffect(() => {
    const src = mapRef.current?.getSource(FACILITY_SOURCE_ID) as
      | maplibregl.GeoJSONSource
      | undefined;
    src?.setData(buildFacilitiesGeoJson(activeGroups));
  }, [activeGroups]);

  // Progressively load village GeoJSON ONLY for selected taluka
  useEffect(() => {
    const map = mapRef.current;
    let cancelled = false;
    if (!selectedCode) {
      villageDataRef.current = null;
      const src = map?.getSource(VILLAGE_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
      src?.setData(EMPTY_FC);
      setLoadingVillages(false);
      return;
    }
    setLoadingVillages(true);
    loadTalukaVillagesGeoJson(selectedCode)
      .then((fc) => {
        if (cancelled) return;
        villageDataRef.current = fc;
        const src = mapRef.current?.getSource(VILLAGE_SOURCE_ID) as
          | maplibregl.GeoJSONSource
          | undefined;
        if (src && fc) src.setData(fc as unknown as GeoJSON.FeatureCollection);
        setLoadingVillages(false);
      })
      .catch(() => {
        if (!cancelled) setLoadingVillages(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedCode]);

  // Smooth camera transitions between district → taluka → village → facility
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (map.getLayer("talukas-selected-line")) {
      map.setFilter("talukas-selected-line", [
        "==",
        ["get", "subdistrict_lgd_code"],
        selectedCode ?? "",
      ]);
    }
    if (selectedFeature && !selectedVillageLgd && !selectedFacilityId) {
      map.fitBounds(computeBboxBounds(selectedFeature.properties.bbox), {
        padding: { top: 72, bottom: 96, left: 44, right: 64 },
        maxZoom: 11.6,
        duration: 850,
        easing: smoothEase,
      });
    }
  }, [selectedCode, selectedFeature, selectedVillageLgd, selectedFacilityId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (map.getLayer("villages-selected-fill")) {
      map.setFilter("villages-selected-fill", ["==", ["get", "vil_lgd"], selectedVillageLgd ?? ""]);
    }
    if (map.getLayer("villages-selected-line")) {
      map.setFilter("villages-selected-line", ["==", ["get", "vil_lgd"], selectedVillageLgd ?? ""]);
    }
    if (selectedVillageEntry && !selectedFacilityId) {
      map.fitBounds(computeBboxBounds(selectedVillageEntry.bbox), {
        padding: { top: 88, bottom: 100, left: 64, right: 76 },
        maxZoom: 13.8,
        duration: 820,
        easing: smoothEase,
      });
    }
  }, [selectedVillageLgd, selectedVillageEntry, selectedFacilityId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (map.getLayer("facilities-selected-ring")) {
      map.setFilter("facilities-selected-ring", ["==", ["get", "id"], selectedFacilityId ?? ""]);
    }
    const arcSrc = map.getSource(REPAIR_ARC_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
    arcSrc?.setData(buildRepairArcGeoJson(selectedFacilityEntry));

    if (selectedFacilityEntry) {
      if (selectedFacilityEntry.repaired && selectedFacilityEntry.nin_orig_coord_flagged) {
        const [ox, oy] = selectedFacilityEntry.nin_orig_coord_flagged;
        const bounds = new maplibregl.LngLatBounds(
          [Math.min(ox, selectedFacilityEntry.lon), Math.min(oy, selectedFacilityEntry.lat)],
          [Math.max(ox, selectedFacilityEntry.lon), Math.max(oy, selectedFacilityEntry.lat)]
        );
        map.fitBounds(bounds, {
          padding: { top: 96, bottom: 112, left: 84, right: 84 },
          maxZoom: 13.5,
          duration: 950,
          easing: smoothEase,
        });
      } else {
        map.flyTo({
          center: [selectedFacilityEntry.lon, selectedFacilityEntry.lat],
          zoom: Math.max(map.getZoom(), 14.0),
          duration: 900,
          essential: true,
          easing: smoothEase,
        });
      }
    }
  }, [selectedFacilityId, selectedFacilityEntry]);

  // Reset view back to district smoothly
  const firstResetRef = useRef(true);
  useEffect(() => {
    if (firstResetRef.current) {
      firstResetRef.current = false;
      return;
    }
    mapRef.current?.fitBounds(computeBboxBounds(NANDED_DISTRICT_FEATURE.properties.bbox), {
      padding: { top: 64, bottom: 84, left: 32, right: 56 },
      duration: 800,
      easing: smoothEase,
    });
  }, [resetSignal]);

  // Pulsing focal marker for Elegaon IDSP Week 33 event
  useEffect(() => {
    const map = mapRef.current;
    eventMarkerRef.current?.remove();
    eventMarkerRef.current = null;
    const showEventPin =
      view === "disease" || selectedCode === "4102" || selectedVillageLgd === "544884";
    if (!map || !showEventPin) return;

    const el = document.createElement("button");
    el.type = "button";
    el.className = "event-pulse-marker";
    el.innerHTML = `<span class="pulse-ring"></span><span class="pulse-dot"></span><span class="pulse-label">${t.elegaonPin}</span>`;
    el.setAttribute("aria-label", "IDSP Week 33 2025 Chikungunya event: Elegaon, Bhokar");
    el.addEventListener("click", (ev) => {
      ev.stopPropagation();
      onSelectVillageRef.current("544884");
    });

    eventMarkerRef.current = new maplibregl.Marker({ element: el, anchor: "center" })
      .setLngLat(ELEGAON_COORD)
      .addTo(map);

    return () => {
      eventMarkerRef.current?.remove();
      eventMarkerRef.current = null;
    };
  }, [view, selectedCode, selectedVillageLgd, t.elegaonPin]);

  // Devanagari-capable HTML taluka labels
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    if (!layers.talukaLabels) return;

    const nextMarkers = NANDED_TALUKA_FEATURES.filter((feature) => {
      const isSelected = feature.properties.subdistrict_lgd_code === selectedCode;
      return !(isSelected && zoomLevel >= 9.6);
    }).map((feature) => {
      const p = feature.properties;
      const isSelected = p.subdistrict_lgd_code === selectedCode;
      const metricRow = METRIC_BY_CODE.get(p.subdistrict_lgd_code);
      const val =
        choropleth !== "none" && metricRow ? getMetricValue(metricRow, choropleth) : null;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = isSelected
        ? "map-taluka-label selected"
        : selectedCode
          ? "map-taluka-label dimmed"
          : "map-taluka-label";

      if (val !== null) {
        const displayVal =
          choropleth === "census_pop_2011" ? `${Math.round(val / 1000)}k` : String(val);
        btn.innerHTML = `<span>${lang === "en" ? p.name_en : p.name_mr}</span><em>${displayVal}</em>`;
      } else {
        btn.textContent = lang === "en" ? p.name_en : p.name_mr;
      }

      btn.setAttribute(
        "aria-label",
        `${p.name_en} (${p.name_mr}) — LGD ${p.subdistrict_lgd_code}`
      );
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        onSelectTalukaRef.current(p.name_en);
      });
      return new maplibregl.Marker({ element: btn, anchor: "center" })
        .setLngLat([p.label_lon, p.label_lat])
        .addTo(map);
    });
    markersRef.current = nextMarkers;
    return () => {
      nextMarkers.forEach((m) => m.remove());
    };
  }, [lang, layers.talukaLabels, selectedCode, zoomLevel, choropleth]);

  const handleResetView = () => {
    onSelectTaluka(null);
    mapRef.current?.fitBounds(computeBboxBounds(NANDED_DISTRICT_FEATURE.properties.bbox), {
      padding: { top: 64, bottom: 84, left: 32, right: 56 },
      duration: 800,
      easing: smoothEase,
    });
  };

  const handleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  const toggleLayer = (key: keyof LayerVisibility) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleGroup = (id: FacilityFilterGroup) => {
    setActiveGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      ref={stageRef}
      className="map-stage"
      aria-label={
        lang === "en"
          ? "Interactive map of Nanded district healthcare facilities"
          : "नांदेड जिल्ह्याचा आरोग्य सुविधा नकाशा"
      }
    >
      <div ref={mapElRef} className="map" />

      {status === "webgl_error" && (
        <div className="map-error-overlay" role="alert">
          <AlertTriangle size={22} />
          <h3>{t.webglErrorTitle}</h3>
          <p>{t.webglErrorBody}</p>
        </div>
      )}

      <div className="map-top">
        <div className="map-badges">
          <b>{t.badge}</b>
          <span>{compact ? `${MAPPED_FAC_COUNT} health facilities · 16 talukas` : subBadge}</span>
          {loadingVillages || loadingAwc ? (
            <span className="map-loading-pill">
              <Loader2 size={11} className="spin" />
              {loadingAwc ? t.loadingAwc : t.loadingVillages}
            </span>
          ) : null}
        </div>
        {!compact && (
          <div className="map-toolbar">
          <div className="shade-pills" role="group" aria-label={t.shading}>
            {(
              [
                ["none", t.shadeNone],
                ["facilities", t.shadeFac],
                ["facilities_per_100k", t.shadeRate],
                ["census_pop_2011", t.shadePop],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={choropleth === id ? "active" : ""}
                aria-pressed={choropleth === id}
                onClick={() => setChoropleth(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`map-tool-btn map-key-btn ${keyOpen ? "active" : ""}`}
            onClick={() => {
              setKeyOpen((o) => !o);
              setLayersOpen(false);
            }}
            aria-expanded={keyOpen}
            title={t.mapKeyTitle}
          >
            <HelpCircle size={13} />
            <span>{t.mapKey}</span>
          </button>
          <button
            type="button"
            className="map-tool-btn"
            onClick={handleResetView}
            title={t.reset}
            aria-label={t.reset}
          >
            <RotateCcw size={14} />
          </button>
          <button
            type="button"
            className={`map-tool-btn ${layersOpen ? "active" : ""}`}
            onClick={() => {
              setLayersOpen((o) => !o);
              setKeyOpen(false);
            }}
            title={t.layers}
            aria-label={t.layers}
            aria-expanded={layersOpen}
          >
            <Layers size={14} />
          </button>
          <button
            type="button"
            className="map-tool-btn"
            onClick={handleFullscreen}
            title={t.fullscreen}
            aria-label={t.fullscreen}
          >
            <Maximize2 size={14} />
          </button>
          </div>
        )}
      </div>

      {keyOpen && (
        <div className="layer-popover icon-key-popover" role="region" aria-label={t.mapKeyTitle}>
          <div className="layer-section-title">{t.mapKeyTitle}</div>
          <div className="icon-key-grid">
            {LEGEND_CATEGORIES.map((cat) => (
              <div key={cat} className="icon-key-item">
                <FacilityIcon category={cat} size={20} />
                <span>{CATEGORY_LABELS[cat][lang]}</span>
              </div>
            ))}
            <div className="icon-key-item">
              <img src={AWC_ICON_SRC} alt="" width={20} height={20} className="fac-svg-icon" />
              <span>{t.anganwadis} ({formatInteger(ANGANWADI_DOC.verified_in_nanded_talukas, lang)})</span>
            </div>
          </div>
        </div>
      )}

      {layersOpen && (
        <div className="layer-popover" role="region" aria-label={t.layers}>
          <div className="layer-section-title">{t.basemap}</div>
          <div className="basemap-options basemap-grid">
            {(["light", "streets", "esri", "none"] as BasemapMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                className={basemapMode === mode ? "active" : ""}
                onClick={() => {
                  setBasemapMode(mode);
                  setLayers((prev) => ({ ...prev, basemap: mode !== "none" }));
                }}
              >
                {t[mode]}
              </button>
            ))}
          </div>
          <div className="layer-section-title">{t.layers}</div>
          <label className="layer-check">
            <input
              type="checkbox"
              checked={layers.facilities}
              onChange={() => toggleLayer("facilities")}
            />
            {t.facilityLayer}
          </label>
          <label className="layer-check">
            <input
              type="checkbox"
              checked={layers.districtOutline}
              onChange={() => toggleLayer("districtOutline")}
            />
            {t.districtLayer}
          </label>
          <label className="layer-check">
            <input
              type="checkbox"
              checked={layers.talukaBoundaries}
              onChange={() => toggleLayer("talukaBoundaries")}
            />
            {t.talukaLayer}
          </label>
          <label className="layer-check">
            <input
              type="checkbox"
              checked={layers.villages}
              onChange={() => toggleLayer("villages")}
            />
            {t.villageLayer}
          </label>
          <label className="layer-check">
            <input
              type="checkbox"
              checked={layers.talukaLabels}
              onChange={() => toggleLayer("talukaLabels")}
            />
            {t.labelLayer}
          </label>
        </div>
      )}

      {choropleth !== "none" && (
        <div className="choropleth-legend" aria-live="polite">
          <strong>
            {lang === "en"
              ? CHOROPLETH_BREAKS[choropleth].titleEn
              : CHOROPLETH_BREAKS[choropleth].titleMr}
          </strong>
          <div className="ramp-bar">
            {CHOROPLETH_RAMPS[theme].map((c, idx) => (
              <span key={idx} style={{ background: c }} />
            ))}
          </div>
          <div className="ramp-labels">
            <span>Low</span>
            <span>
              {choropleth === "census_pop_2011"
                ? `≤${Math.round(CHOROPLETH_BREAKS[choropleth].stops[1] / 1000)}k`
                : `≤${CHOROPLETH_BREAKS[choropleth].stops[1]}`}
            </span>
            <span>
              {choropleth === "census_pop_2011"
                ? `>${Math.round(CHOROPLETH_BREAKS[choropleth].stops[3] / 1000)}k`
                : `>${CHOROPLETH_BREAKS[choropleth].stops[3]}`}
            </span>
          </div>
        </div>
      )}

      {status === "tile_warning" && basemapMode !== "none" && (
        <div className="tile-warning" role="status">
          <AlertTriangle size={14} />
          <span>{t.tileWarning}</span>
          <div className="tile-warning-actions">
            {basemapMode !== "esri" && (
              <button
                type="button"
                onClick={() => {
                  setBasemapMode("esri");
                  setLayers((prev) => ({ ...prev, basemap: true }));
                }}
              >
                {t.useEsri}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setBasemapMode("none");
                setLayers((prev) => ({ ...prev, basemap: false }));
              }}
            >
              {t.useOffline}
            </button>
            <button type="button" onClick={() => setStyleRevision((r) => r + 1)}>
              <RefreshCw size={12} />
              {t.retry}
            </button>
          </div>
        </div>
      )}

      {hovered && (
        <div
          className="map-tooltip"
          style={{
            left: Math.min(hovered.x + 16, (stageRef.current?.clientWidth ?? 400) - 255),
            top: Math.max(hovered.y - 12, 54),
          }}
        >
          {hovered.kind === "facility" ? (
            <>
              <div className="tooltip-head-row">
                <FacilityIcon category={hovered.record.category} size={20} />
                <div>
                  <strong>{hovered.record.name}</strong>
                  <span>{CATEGORY_LABELS[hovered.record.category][lang]}</span>
                </div>
              </div>
              <small>
                {hovered.record.spatial_taluka ?? hovered.record.reported_taluka ?? "Nanded"}
                {hovered.record.village_name ? ` · ${hovered.record.village_name}` : ""}
              </small>
              <small
                className={
                  hovered.record.repaired
                    ? "tooltip-repair"
                    : hovered.record.coord_status === "shared_coordinate_in_taluka"
                      ? "tooltip-warn"
                      : ""
                }
              >
                {COORD_STATUS_LABELS[hovered.record.coord_status]?.[lang] ??
                  hovered.record.coord_status}
                {hovered.record.repaired ? " ★" : ""}
              </small>
            </>
          ) : hovered.kind === "anganwadi" ? (
            <>
              <div className="tooltip-head-row">
                <img src={AWC_ICON_SRC} alt="" width={20} height={20} className="fac-svg-icon" />
                <div>
                  <strong>{hovered.props.n || "Anganwadi Centre"}</strong>
                  <span>{hovered.props.m ? t.awcMiniTag : t.anganwadis}</span>
                </div>
              </div>
              <small>
                {t.awcSector}: {hovered.props.sec || "—"} · {hovered.props.p || "—"}
              </small>
              <small>AWC ID {hovered.props.id} · {t.clickHint}</small>
            </>
          ) : hovered.kind === "support" ? (
            <>
              <strong>{hovered.props.name}</strong>
              <span>{SUPPORT_LABELS[hovered.props.layer] ?? hovered.props.layer}</span>
              <small>{hovered.props.taluka} · {hovered.props.source_id}</small>
              <small>Separate from 508 core human-health facilities</small>
            </>
          ) : hovered.kind === "taluka" ? (
            <>
              <strong>{lang === "en" ? hovered.props.name_en : hovered.props.name_mr}</strong>
              <span>{lang === "en" ? hovered.props.name_mr : hovered.props.name_en}</span>
              <small>
                {formatInteger(
                  METRIC_BY_CODE.get(hovered.props.subdistrict_lgd_code)?.total_pop_2011 ?? 0,
                  lang
                )}{" "}
                people (2011) ·{" "}
                {METRIC_BY_CODE.get(hovered.props.subdistrict_lgd_code)?.facilities_total ?? 0}{" "}
                facilities
              </small>
              <small>
                ~{formatAreaSqKm(hovered.props.area_sqkm_derived_from_geometry, lang)} {t.areaUnit}{" "}
                · {t.clickHint}
              </small>
            </>
          ) : (
            <>
              <strong>{hovered.props.name}</strong>
              {hovered.props.name_soi && hovered.props.name_soi !== hovered.props.name && (
                <span>SOI: {hovered.props.name_soi}</span>
              )}
              <small>
                {t.lgdLabel} {hovered.props.vil_lgd}
                {hovered.props.gp_name ? ` · ${t.gpLabel}: ${hovered.props.gp_name}` : ""}
              </small>
              <small>
                {t.popLabel}:{" "}
                {hovered.props.pop_2011 !== null
                  ? formatInteger(hovered.props.pop_2011, lang)
                  : t.popMissing}{" "}
                · ~{formatAreaSqKm(hovered.props.area_sqkm, lang)} {t.areaUnit}
              </small>
              {hovered.props.has_event && <small className="tooltip-event">{t.eventBadge}</small>}
              {hovered.props.invalidated && (
                <small className="tooltip-warn">{t.invalidatedBadge}</small>
              )}
            </>
          )}
        </div>
      )}

      {/* Floating facility icon filter bar — hidden on compact Home preview */}
      {!compact ? (
        <>
          <div className="zoom-context-pill" aria-live="polite">
            {zoomLevel >= 12.2
              ? lang === "en" ? "Village detail" : "गाव पातळी"
              : zoomLevel >= 9.6
                ? lang === "en" ? "Taluka view" : "तालुका पातळी"
                : lang === "en" ? "District view" : "जिल्हा पातळी"}
          </div>
          <div className="facility-filter-bar" role="group" aria-label="Filter healthcare facility layers">
        {FILTER_GROUP_META.map((g) => (
          <button
            key={g.id}
            type="button"
            aria-pressed={activeGroups[g.id] && layers.facilities}
            className={activeGroups[g.id] && layers.facilities ? "chip active" : "chip"}
            onClick={() => toggleGroup(g.id)}
          >
            <FacilityIcon category={GROUP_ICON_CATEGORY[g.id]} size={15} />
            <span>{lang === "en" ? g.en : g.mr}</span>
            <b>{GROUP_COUNTS[g.id]}</b>
          </button>
        ))}
        <button
          type="button"
          aria-pressed={showAnganwadis}
          className={showAnganwadis ? "chip chip-awc active" : "chip chip-awc"}
          onClick={() => setShowAnganwadis((v) => !v)}
        >
          <img src={AWC_ICON_SRC} alt="" width={15} height={15} className="fac-svg-icon" />
          <span>{t.anganwadis}</span>
          <b>{formatInteger(ANGANWADI_DOC.verified_in_nanded_talukas, lang)}</b>
        </button>
        <button
          type="button"
          aria-pressed={showSupport}
          className={showSupport ? "chip active" : "chip"}
          onClick={() => setShowSupport((v) => !v)}
          title="SBM waste plants, toilets, dumpsites, landfills, veterinary hospitals, tribal welfare schools & CCI"
        >
          <span
            aria-hidden="true"
            style={{
              width: 10,
              height: 10,
              borderRadius: "999px",
              background: showSupport ? "#ffffff" : "#8c6239",
              border: "1.5px solid #2d5f78",
              display: "inline-block",
            }}
          />
          <span>{lang === "en" ? "WASH & Context" : "स्वच्छता व पूरक"}</span>
          <b>{supportRaw.total_count}</b>
        </button>
      </div>
        </>
      ) : (
        <div className="map-preview-hint">
          {lang === "en" ? "Click any taluka or facility icon to open the full map →" : "संपूर्ण नकाशासाठी कोणत्याही तालुक्यावर किंवा चिन्हावर क्लिक करा →"}
        </div>
      )}
    </section>
  );
}
