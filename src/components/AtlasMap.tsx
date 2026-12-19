import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl, {
  type Map as MapLibreMap,
  type MapLayerMouseEvent,
  type StyleSpecification,
} from "maplibre-gl";
import { AlertTriangle, Layers, Loader2, Maximize2, RefreshCw, RotateCcw } from "lucide-react";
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
  formatInteger,
  getVillageByLgd,
  loadTalukaVillagesGeoJson,
} from "../lib/villages";
import type {
  BasemapMode,
  BoundaryFeatureCollection,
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
}

const DISTRICT_SOURCE_ID = "nanded-district";
const MASK_SOURCE_ID = "nanded-outside-mask";
const TALUKA_SOURCE_ID = "nanded-talukas";
const VILLAGE_SOURCE_ID = "nanded-villages";
const FACILITY_SOURCE_ID = "nanded-facilities";

const EMPTY_FC: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
const GROUP_COUNTS = getGroupCounts();
const TALUKA_METRICS = buildTalukaMetrics();
const METRIC_BY_CODE = new Map(TALUKA_METRICS.map((m) => [m.subdt_lgd, m]));
const DISTRICT_MASK_FEATURE = buildInverseDistrictMask(
  NANDED_DISTRICT_FEATURE.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon
);

function getBasemapTiles(
  basemapMode: Exclude<BasemapMode, "none">,
  theme: "light" | "dark"
): { tiles: string[]; attribution: string } {
  if (basemapMode === "osm") {
    return {
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      attribution: "© OpenStreetMap contributors",
    };
  }
  return theme === "dark"
    ? {
        tiles: ["https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png"],
        attribution: "© OpenStreetMap contributors · © CARTO",
      }
    : {
        tiles: ["https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png"],
        attribution: "© OpenStreetMap contributors · © CARTO",
      };
}

function buildBaseStyle(
  basemapMode: BasemapMode,
  showBasemap: boolean,
  theme: "light" | "dark"
): StyleSpecification {
  const sources: StyleSpecification["sources"] = {};
  const layers: StyleSpecification["layers"] = [
    {
      id: "background",
      type: "background",
      paint: { "background-color": theme === "dark" ? "#151a17" : "#ebe8df" },
    },
  ];

  if (showBasemap && basemapMode !== "none") {
    const cfg = getBasemapTiles(basemapMode, theme);
    sources.basemap = {
      type: "raster",
      tiles: cfg.tiles,
      tileSize: 256,
      attribution: cfg.attribution,
    };
    layers.push({
      id: "basemap-raster",
      type: "raster",
      source: "basemap",
      paint: {
        "raster-opacity":
          basemapMode === "osm" ? (theme === "dark" ? 0.45 : 0.72) : theme === "dark" ? 0.88 : 0.94,
        "raster-saturation": basemapMode === "osm" ? -0.3 : 0,
      },
    });
  }

  return { version: 8, sources, layers };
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

  const talukaVis = visibility.talukaBoundaries ? "visible" : "none";
  const villageVis = visibility.villages ? "visible" : "none";
  const districtVis = visibility.districtOutline ? "visible" : "none";
  const facVis = visibility.facilities ? "visible" : "none";
  const isDark = theme === "dark";

  // Soft outside-district focus mask so Nanded pops instantaneously as hero subject
  if (!map.getLayer("outside-mask")) {
    map.addLayer({
      id: "outside-mask",
      type: "fill",
      source: MASK_SOURCE_ID,
      layout: { visibility: districtVis },
      paint: {
        "fill-color": isDark ? "#0d120f" : "#efeae0",
        "fill-opacity": isDark ? 0.56 : 0.48,
      },
    });
  }

  // Taluka base fill (supports thematic choropleth!)
  if (!map.getLayer("talukas-fill")) {
    map.addLayer({
      id: "talukas-fill",
      type: "fill",
      source: TALUKA_SOURCE_ID,
      layout: { visibility: talukaVis },
      paint: {
        "fill-color": buildChoroplethMatchExpr(choropleth, theme) as never,
        "fill-opacity": choropleth === "none" ? (isDark ? 0.14 : 0.06) : isDark ? 0.62 : 0.66,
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
          highlightDiseaseEvents ? 0.46 : 0.28,
          ["==", ["get", "invalidated"], true],
          0.16,
          0.08,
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
        "line-opacity": 0.72,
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
        "line-width": 1.25,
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

  // Sub-Centre dots (subtle at district zoom so major facilities breathe; crisp when zoomed in)
  if (!map.getLayer("facilities-subcentres")) {
    map.addLayer({
      id: "facilities-subcentres",
      type: "circle",
      source: FACILITY_SOURCE_ID,
      layout: { visibility: facVis },
      filter: ["==", ["get", "group"], "subcentres"],
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 7.5, 2.0, 9.8, 3.6, 12.5, 5.8],
        "circle-color": isDark ? "#7bc28c" : "#64966c",
        "circle-stroke-color": isDark ? "#131815" : "#ffffff",
        "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 8, 0.4, 11, 1.1],
        "circle-opacity": ["interpolate", ["linear"], ["zoom"], 7.5, 0.44, 9.8, 0.85],
      },
    });
  }

  // Major facilities (PHC, Urban, NHP dir, Blood Banks, CHC/RH)
  if (!map.getLayer("facilities-major")) {
    map.addLayer({
      id: "facilities-major",
      type: "circle",
      source: FACILITY_SOURCE_ID,
      layout: { visibility: facVis },
      filter: ["all", ["!=", ["get", "group"], "subcentres"], [">", ["get", "tier"], 4]],
      paint: {
        "circle-radius": [
          "interpolate",
          ["linear"],
          ["zoom"],
          7.5,
          ["case", ["<=", ["get", "tier"], 6], 5.0, 3.9],
          11,
          ["case", ["<=", ["get", "tier"], 6], 6.8, 5.4],
          14,
          ["case", ["<=", ["get", "tier"], 6], 9.0, 7.2],
        ],
        "circle-color": ["get", "color"],
        "circle-stroke-color": isDark ? "#151a17" : "#fdfbf5",
        "circle-stroke-width": 1.35,
        "circle-opacity": 0.94,
      },
    });
  }

  // Top-tier hospitals (GMC, DH, Women's Hospital, SDHs) with double halo ring
  if (!map.getLayer("facilities-tier1-halo")) {
    map.addLayer({
      id: "facilities-tier1-halo",
      type: "circle",
      source: FACILITY_SOURCE_ID,
      layout: { visibility: facVis },
      filter: ["<=", ["get", "tier"], 4],
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 7.5, 9.5, 11, 12.2, 14, 15],
        "circle-color": isDark ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.75)",
        "circle-stroke-color": ["get", "color"],
        "circle-stroke-width": 1.2,
        "circle-opacity": 0.9,
      },
    });
  }

  if (!map.getLayer("facilities-tier1")) {
    map.addLayer({
      id: "facilities-tier1",
      type: "circle",
      source: FACILITY_SOURCE_ID,
      layout: { visibility: facVis },
      filter: ["<=", ["get", "tier"], 4],
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 7.5, 5.8, 11, 7.5, 14, 9.2],
        "circle-color": ["get", "color"],
        "circle-stroke-color": "#fdfbf5",
        "circle-stroke-width": 1.8,
        "circle-opacity": 1,
      },
    });
  }

  // Selected facility ring
  if (!map.getLayer("facilities-selected-ring")) {
    map.addLayer({
      id: "facilities-selected-ring",
      type: "circle",
      source: FACILITY_SOURCE_ID,
      layout: { visibility: facVis },
      filter: ["==", ["get", "id"], selectedFacilityId ?? ""],
      paint: {
        "circle-radius": 16,
        "circle-color": "rgba(182,91,61,0.16)",
        "circle-stroke-color": "#c05737",
        "circle-stroke-width": 2.6,
      },
    });
  }
}

const mapText = {
  en: {
    badge: "MAP",
    subBadge: "CARTO Light · LGD boundaries · 335 audited points",
    subBadgeOsm: "OpenStreetMap · LGD boundaries · 335 audited points",
    subBadgeNone: "Boundaries only · 335 audited points",
    loadingVillages: "Loading villages…",
    reset: "Reset to district view",
    layers: "Layers & shading",
    basemap: "Basemap",
    light: "Archival Light",
    osm: "OpenStreetMap",
    none: "Minimal",
    shading: "Taluka shading",
    shadeNone: "Outlines",
    shadeFac: "Facilities",
    shadeRate: "Per 100k*",
    shadePop: "2011 Pop*",
    districtLayer: "District outline & mask",
    talukaLayer: "16 taluka boundaries",
    villageLayer: "Revenue villages (on taluka zoom)",
    facilityLayer: "Healthcare facilities (335)",
    labelLayer: "Taluka labels",
    tileWarning: "Some map tiles could not be loaded. Switch basemap or continue with boundaries.",
    useOsm: "Try OSM tiles",
    useOffline: "Minimal mode",
    retry: "Retry",
    webglErrorTitle: "Interactive map canvas could not start",
    webglErrorBody:
      "Your browser or device blocked WebGL rendering. Use search and the charts below to inspect every facility, village, and record.",
    clickHint: "Click to inspect",
    lgdLabel: "LGD",
    censusLabel: "Census 2011",
    areaUnit: "km²",
    popLabel: "Pop (2011)",
    popMissing: "not in Census file",
    gpLabel: "GP",
    eventBadge: "IDSP event locality",
    invalidatedBadge: "Invalidated in LGD",
    fullscreen: "Toggle fullscreen",
    sharedCoordNote: "shared/approx. coords",
    elegaonPin: "Elegaon · 10 cases",
  },
  mr: {
    badge: "नकाशा",
    subBadge: "स्वच्छ नकाशा · LGD सीमा · ३३५ आरोग्य केंद्रे",
    subBadgeOsm: "OpenStreetMap · LGD सीमा · ३३५ आरोग्य केंद्रे",
    subBadgeNone: "फक्त सीमा · ३३५ आरोग्य केंद्रे",
    loadingVillages: "गावे लोड होत आहेत…",
    reset: "जिल्हा दृश्य पूर्ववत करा",
    layers: "थर व रंगछटा",
    basemap: "मूळ नकाशा",
    light: "स्वच्छ नकाशा",
    osm: "OpenStreetMap",
    none: "किमान",
    shading: "तालुका रंगछटा",
    shadeNone: "सीमारेषा",
    shadeFac: "एकूण केंद्रे",
    shadeRate: "प्रति १ लाख*",
    shadePop: "२०११ लोकसंख्या*",
    districtLayer: "जिल्हा सीमा",
    talukaLayer: "१६ तालुका सीमा",
    villageLayer: "महसूल गावे (तालुका निवडल्यावर)",
    facilityLayer: "आरोग्य केंद्रे (३३५)",
    labelLayer: "तालुका नावे",
    tileWarning: "काही नकाशा टाइल्स लोड झाल्या नाहीत. इतर नकाशा किंवा किमान मोड निवडा.",
    useOsm: "OSM वापरा",
    useOffline: "किमान मोड",
    retry: "पुन्हा प्रयत्न",
    webglErrorTitle: "इंटरअ‍ॅक्टिव्ह नकाशा सुरू होऊ शकला नाही",
    webglErrorBody: "ब्राउझरमध्ये WebGL उपलब्ध नाही. खालील सूची व आलेख वापरा.",
    clickHint: "तपशिलासाठी क्लिक करा",
    lgdLabel: "LGD",
    censusLabel: "जनगणना २०११",
    areaUnit: "चौ. किमी",
    popLabel: "लोकसंख्या (२०११)",
    popMissing: "नोंद उपलब्ध नाही",
    gpLabel: "ग्रामपंचायत",
    eventBadge: "IDSP घटना ठिकाण",
    invalidatedBadge: "LGD मध्ये रद्द नोंद",
    fullscreen: "पूर्ण स्क्रीन",
    sharedCoordNote: "सामायिक/अंदाजे स्थान",
    elegaonPin: "एलगाव · १० प्रकरणे",
  },
} as const;

type HoverState =
  | { kind: "taluka"; props: TalukaProperties; x: number; y: number }
  | { kind: "village"; props: VillageFeatureProperties; x: number; y: number }
  | { kind: "facility"; record: FacilityRecord; x: number; y: number };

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
  const [layers, setLayers] = useState<LayerVisibility>(layersRef.current);
  const [activeGroups, setActiveGroups] =
    useState<Record<FacilityFilterGroup, boolean>>(DEFAULT_ACTIVE_GROUPS);
  const [loadingVillages, setLoadingVillages] = useState(false);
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
    return basemapMode === "osm" ? t.subBadgeOsm : t.subBadge;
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
  ]);

  // Initialize MapLibre once
  useEffect(() => {
    const container = mapElRef.current;
    if (!container || mapRef.current) return;

    let map: MapLibreMap;
    try {
      map = new maplibregl.Map({
        container,
        style: buildBaseStyle("light", true, themeRef.current),
        bounds: computeBboxBounds(NANDED_DISTRICT_FEATURE.properties.bbox),
        fitBoundsOptions: { padding: { top: 64, bottom: 84, left: 32, right: 56 } },
        minZoom: 6.5,
        maxZoom: 17,
        attributionControl: { compact: false },
      });
    } catch {
      setStatus("webgl_error");
      return;
    }

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 100, unit: "metric" }), "bottom-left");

    map.on("zoomend", () => setZoomLevel(map.getZoom()));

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

    map.on("style.load", () => {
      addAtlasLayers(
        map,
        layersRef.current,
        selectedCodeRef.current,
        selectedVillageRef.current,
        selectedFacilityRef.current,
        villageDataRef.current,
        activeGroupsRef.current,
        viewRef.current === "disease",
        choroplethRef.current,
        themeRef.current
      );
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
        sourceId === "basemap"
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

  // Swap basemap/theme style cleanly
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
    map.setStyle(buildBaseStyle(basemapMode, layers.basemap, theme));
    const onIdle = () => setStatus((prev) => (prev === "tile_warning" ? prev : "ready"));
    map.once("idle", onIdle);
    return () => {
      map.off("idle", onIdle);
    };
  }, [basemapMode, layers.basemap, theme, styleRevision]);

  // Synchronize choropleth shading smoothly without full style reload
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getLayer("talukas-fill")) return;
    map.setPaintProperty("talukas-fill", "fill-color", buildChoroplethMatchExpr(choropleth, theme) as never);
    map.setPaintProperty(
      "talukas-fill",
      "fill-opacity",
      choropleth === "none" ? (theme === "dark" ? 0.14 : 0.06) : theme === "dark" ? 0.62 : 0.66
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
        view === "disease" ? 0.46 : 0.28,
        ["==", ["get", "invalidated"], true],
        0.16,
        0.08,
      ]);
    }

    const districtVis = layers.districtOutline ? "visible" : "none";
    for (const id of ["district-outline-casing", "district-outline", "outside-mask"]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", districtVis);
    }

    const facVis = layers.facilities ? "visible" : "none";
    for (const id of [
      "facilities-tier1-halo",
      "facilities-tier1",
      "facilities-major",
      "facilities-subcentres",
      "facilities-selected-ring",
    ]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", facVis);
    }
  }, [
    layers.districtOutline,
    layers.talukaBoundaries,
    layers.villages,
    layers.facilities,
    view,
    styleRevision,
  ]);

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

  // Selection highlight + smooth camera framing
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
        padding: { top: 68, bottom: 92, left: 40, right: 64 },
        maxZoom: 11.4,
        duration: 550,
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
        maxZoom: 13.6,
        duration: 600,
      });
    }
  }, [selectedVillageLgd, selectedVillageEntry, selectedFacilityId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (map.getLayer("facilities-selected-ring")) {
      map.setFilter("facilities-selected-ring", ["==", ["get", "id"], selectedFacilityId ?? ""]);
    }
    if (selectedFacilityEntry) {
      map.flyTo({
        center: [selectedFacilityEntry.lon, selectedFacilityEntry.lat],
        zoom: Math.max(map.getZoom(), 13.2),
        duration: 600,
      });
    }
  }, [selectedFacilityId, selectedFacilityEntry]);

  // Reset view back to district
  const firstResetRef = useRef(true);
  useEffect(() => {
    if (firstResetRef.current) {
      firstResetRef.current = false;
      return;
    }
    mapRef.current?.fitBounds(computeBboxBounds(NANDED_DISTRICT_FEATURE.properties.bbox), {
      padding: { top: 64, bottom: 84, left: 32, right: 56 },
      duration: 550,
    });
  }, [resetSignal]);

  // Pulsing focal marker for Elegaon IDSP Week 33 event (distinct from facility dots!)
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

  // Devanagari-capable HTML taluka labels (hide selected label when zoomed inside!)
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
          choropleth === "census_pop_2011"
            ? `${Math.round(val / 1000)}k`
            : String(val);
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
      duration: 550,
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
          <span>{subBadge}</span>
          {loadingVillages && (
            <span className="map-loading-pill">
              <Loader2 size={11} className="spin" />
              {t.loadingVillages}
            </span>
          )}
        </div>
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
          <button type="button" className="map-tool-btn" onClick={handleResetView} title={t.reset} aria-label={t.reset}>
            <RotateCcw size={14} />
          </button>
          <button
            type="button"
            className={`map-tool-btn ${layersOpen ? "active" : ""}`}
            onClick={() => setLayersOpen((o) => !o)}
            title={t.layers}
            aria-label={t.layers}
            aria-expanded={layersOpen}
          >
            <Layers size={14} />
          </button>
          <button type="button" className="map-tool-btn" onClick={handleFullscreen} title={t.fullscreen} aria-label={t.fullscreen}>
            <Maximize2 size={14} />
          </button>
        </div>
      </div>

      {layersOpen && (
        <div className="layer-popover" role="region" aria-label={t.layers}>
          <div className="layer-section-title">{t.basemap}</div>
          <div className="basemap-options">
            {(["light", "osm", "none"] as BasemapMode[]).map((mode) => (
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
            <input type="checkbox" checked={layers.facilities} onChange={() => toggleLayer("facilities")} />
            {t.facilityLayer}
          </label>
          <label className="layer-check">
            <input type="checkbox" checked={layers.districtOutline} onChange={() => toggleLayer("districtOutline")} />
            {t.districtLayer}
          </label>
          <label className="layer-check">
            <input type="checkbox" checked={layers.talukaBoundaries} onChange={() => toggleLayer("talukaBoundaries")} />
            {t.talukaLayer}
          </label>
          <label className="layer-check">
            <input type="checkbox" checked={layers.villages} onChange={() => toggleLayer("villages")} />
            {t.villageLayer}
          </label>
          <label className="layer-check">
            <input type="checkbox" checked={layers.talukaLabels} onChange={() => toggleLayer("talukaLabels")} />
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
            {basemapMode === "light" && (
              <button
                type="button"
                onClick={() => {
                  setBasemapMode("osm");
                  setLayers((prev) => ({ ...prev, basemap: true }));
                }}
              >
                {t.useOsm}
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
            left: Math.min(hovered.x + 14, (stageRef.current?.clientWidth ?? 400) - 245),
            top: Math.max(hovered.y - 12, 54),
          }}
        >
          {hovered.kind === "facility" ? (
            <>
              <strong>{hovered.record.name}</strong>
              <span>{CATEGORY_LABELS[hovered.record.category][lang]}</span>
              <small>
                {hovered.record.spatial_taluka ?? hovered.record.reported_taluka ?? "Nanded"}
                {hovered.record.village_name ? ` · ${hovered.record.village_name}` : ""}
              </small>
              <small>{hovered.record.source_label}</small>
              <small className={hovered.record.shared_coord_count > 1 ? "tooltip-warn" : ""}>
                {COORD_STATUS_LABELS[hovered.record.coord_status]?.[lang] ?? hovered.record.coord_status}
                {hovered.record.shared_coord_count > 1
                  ? ` (${hovered.record.shared_coord_count}× ${t.sharedCoordNote})`
                  : ""}
              </small>
            </>
          ) : hovered.kind === "taluka" ? (
            <>
              <strong>{lang === "en" ? hovered.props.name_en : hovered.props.name_mr}</strong>
              <span>{lang === "en" ? hovered.props.name_mr : hovered.props.name_en}</span>
              <small>
                {t.lgdLabel} {hovered.props.subdistrict_lgd_code} · {t.censusLabel}{" "}
                {hovered.props.subdistrict_census_2011_code}
              </small>
              <small>
                ~{formatAreaSqKm(hovered.props.area_sqkm_derived_from_geometry, lang)}{" "}
                {t.areaUnit} · {METRIC_BY_CODE.get(hovered.props.subdistrict_lgd_code)?.facilities_total ?? 0}{" "}
                mapped · {t.clickHint}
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

      {/* Floating facility category filter strip */}
      <div className="facility-filter-bar" role="group" aria-label="Filter healthcare facility layers">
        {FILTER_GROUP_META.map((g) => (
          <button
            key={g.id}
            type="button"
            aria-pressed={activeGroups[g.id] && layers.facilities}
            className={activeGroups[g.id] && layers.facilities ? "chip active" : "chip"}
            onClick={() => toggleGroup(g.id)}
          >
            <i className="chip-dot" style={{ background: g.color }} />
            <span>{lang === "en" ? g.en : g.mr}</span>
            <b>{GROUP_COUNTS[g.id]}</b>
          </button>
        ))}
      </div>
    </section>
  );
}
