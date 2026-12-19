import { useEffect, useRef, useState } from "react";
import maplibregl, {
  type Map as MapLibreMap,
  type MapLayerMouseEvent,
  type StyleSpecification,
} from "maplibre-gl";
import { AlertTriangle, Layers, Loader2, Maximize2, RefreshCw, RotateCcw } from "lucide-react";
import { nandedDistrictGeoJson, nandedTalukasGeoJson } from "../lib/curatedData";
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
  Lang,
  LayerVisibility,
  MapStatus,
  TalukaProperties,
  VillageFeatureProperties,
  View,
} from "../types/atlas";

interface AtlasMapProps {
  lang: Lang;
  view: View;
  selectedTaluka: string | null;
  selectedVillageLgd: string | null;
  onSelectTaluka: (talukaNameEn: string | null) => void;
  onSelectVillage: (vilLgd: string | null) => void;
  resetSignal: number;
}

const DISTRICT_SOURCE_ID = "nanded-district";
const TALUKA_SOURCE_ID = "nanded-talukas";
const VILLAGE_SOURCE_ID = "nanded-villages";

const EMPTY_FC: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };

const BASEMAP_TILES: Record<
  Exclude<BasemapMode, "none">,
  { tiles: string[]; attribution: string }
> = {
  osm: {
    tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
    attribution: "© OpenStreetMap contributors",
  },
  light: {
    tiles: ["https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png"],
    attribution: "© OpenStreetMap contributors · © CARTO",
  },
};

function buildBaseStyle(basemapMode: BasemapMode, showBasemap: boolean): StyleSpecification {
  const sources: StyleSpecification["sources"] = {};
  const layers: StyleSpecification["layers"] = [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#e9e7de" },
    },
  ];

  if (showBasemap && basemapMode !== "none") {
    const cfg = BASEMAP_TILES[basemapMode];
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
        "raster-opacity": basemapMode === "osm" ? 0.8 : 0.95,
        "raster-saturation": basemapMode === "osm" ? -0.2 : 0,
      },
    });
  }

  return {
    version: 8,
    sources,
    layers,
  };
}

function addAtlasLayers(
  map: MapLibreMap,
  visibility: LayerVisibility,
  selectedTalukaCode: string | null,
  selectedVillageLgd: string | null,
  villageData: BoundaryFeatureCollection<VillageFeatureProperties> | null,
  highlightDiseaseEvents: boolean
) {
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

  const talukaVis = visibility.talukaBoundaries ? "visible" : "none";
  const villageVis = visibility.villages ? "visible" : "none";
  const districtVis = visibility.districtOutline ? "visible" : "none";

  // Taluka base layers
  if (!map.getLayer("talukas-fill")) {
    map.addLayer({
      id: "talukas-fill",
      type: "fill",
      source: TALUKA_SOURCE_ID,
      layout: { visibility: talukaVis },
      paint: {
        "fill-color": "#315b48",
        "fill-opacity": 0.08,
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
        "fill-color": "#315b48",
        "fill-opacity": 0.16,
      },
    });
  }

  // Progressive revenue-village layers (populated for selected taluka)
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
          "#b65b3d",
          ["==", ["get", "invalidated"], true],
          "#8b8170",
          "#315b48",
        ],
        "fill-opacity": [
          "case",
          ["==", ["get", "has_event"], true],
          highlightDiseaseEvents ? 0.42 : 0.22,
          ["==", ["get", "invalidated"], true],
          0.14,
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
      paint: {
        "fill-color": "#315b48",
        "fill-opacity": 0.26,
      },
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
          "#4b6d5b",
        ],
        "line-width": [
          "case",
          ["==", ["get", "has_event"], true],
          1.8,
          0.75,
        ],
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
      paint: {
        "fill-color": "#b65b3d",
        "fill-opacity": 0.34,
      },
    });
  }

  if (!map.getLayer("villages-selected-line")) {
    map.addLayer({
      id: "villages-selected-line",
      type: "line",
      source: VILLAGE_SOURCE_ID,
      layout: { visibility: villageVis, "line-join": "round", "line-cap": "round" },
      filter: ["==", ["get", "vil_lgd"], selectedVillageLgd ?? ""],
      paint: {
        "line-color": "#7b2f16",
        "line-width": 2.4,
      },
    });
  }

  // Taluka outlines sit above village edges for crisp administrative hierarchy
  if (!map.getLayer("talukas-line")) {
    map.addLayer({
      id: "talukas-line",
      type: "line",
      source: TALUKA_SOURCE_ID,
      layout: { visibility: talukaVis, "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": "#315b48",
        "line-width": 1.35,
        "line-opacity": 0.82,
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
        "line-color": "#204032",
        "line-width": 2.6,
      },
    });
  }

  // District outline sits on top
  if (!map.getLayer("district-outline-casing")) {
    map.addLayer({
      id: "district-outline-casing",
      type: "line",
      source: DISTRICT_SOURCE_ID,
      layout: { visibility: districtVis, "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": "#f8f6ef",
        "line-width": 4.2,
        "line-opacity": 0.85,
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
        "line-color": "#1a3529",
        "line-width": 2.3,
      },
    });
  }
}

const mapText = {
  en: {
    badge: "MAP",
    subBadge: "LGD reference boundaries · not cadastral",
    loadingVillages: "Loading villages…",
    reset: "Reset to district view",
    layers: "Layers",
    basemap: "Basemap",
    osm: "OpenStreetMap",
    light: "Light",
    none: "Boundaries only",
    districtLayer: "District outline",
    talukaLayer: "16 taluka boundaries",
    villageLayer: "Revenue villages (on taluka zoom)",
    labelLayer: "Taluka labels",
    legendTitle: "MAP KEY",
    legendDistrict: "District (LGD 485)",
    legendTaluka: "Taluka (16)",
    legendVillage: "Village polygon",
    legendSelected: "Selected / event locality",
    legendFacility: "Facilities pending M3",
    tileWarning: "Some map tiles could not be loaded. Boundary overlays remain usable offline.",
    useLight: "Try Light tiles",
    useOffline: "Boundaries only",
    retry: "Retry",
    webglErrorTitle: "Interactive map canvas could not start",
    webglErrorBody:
      "Your browser or device blocked WebGL rendering. Use the search and taluka index to inspect every verified record.",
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
  },
  mr: {
    badge: "नकाशा",
    subBadge: "LGD संदर्भ सीमा · भूमापन नाही",
    loadingVillages: "गावे लोड होत आहेत…",
    reset: "जिल्हा दृश्य पूर्ववत करा",
    layers: "थर",
    basemap: "मूळ नकाशा",
    osm: "OpenStreetMap",
    light: "हलका नकाशा",
    none: "फक्त सीमा",
    districtLayer: "जिल्हा सीमा",
    talukaLayer: "१६ तालुका सीमा",
    villageLayer: "महसूल गावे (तालुका निवडल्यावर)",
    labelLayer: "तालुका नावे",
    legendTitle: "नकाशा सूची",
    legendDistrict: "जिल्हा (LGD 485)",
    legendTaluka: "तालुका (१६)",
    legendVillage: "गाव सीमा",
    legendSelected: "निवडलेले / घटना ठिकाण",
    legendFacility: "आरोग्य केंद्रे टप्पा ३ मध्ये",
    tileWarning: "काही नकाशा टाइल्स लोड झाल्या नाहीत. सीमा थर ऑफलाइनही वापरता येतात.",
    useLight: "हलका नकाशा वापरा",
    useOffline: "फक्त सीमा",
    retry: "पुन्हा प्रयत्न",
    webglErrorTitle: "इंटरअ‍ॅक्टिव्ह नकाशा सुरू होऊ शकला नाही",
    webglErrorBody: "तुमच्या ब्राउझरमध्ये WebGL उपलब्ध नाही. नोंदी पाहण्यासाठी शोध व सूची वापरा.",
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
  },
} as const;

type HoverState =
  | { kind: "taluka"; props: TalukaProperties; x: number; y: number }
  | { kind: "village"; props: VillageFeatureProperties; x: number; y: number };

export function AtlasMap({
  lang,
  view,
  selectedTaluka,
  selectedVillageLgd,
  onSelectTaluka,
  onSelectVillage,
  resetSignal,
}: AtlasMapProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const tileErrorCountRef = useRef(0);
  const onSelectTalukaRef = useRef(onSelectTaluka);
  const onSelectVillageRef = useRef(onSelectVillage);
  const selectedCodeRef = useRef<string | null>(null);
  const selectedVillageRef = useRef<string | null>(null);
  const villageDataRef = useRef<BoundaryFeatureCollection<VillageFeatureProperties> | null>(null);
  const viewRef = useRef<View>(view);
  const layersRef = useRef<LayerVisibility>({
    basemap: true,
    districtOutline: true,
    talukaBoundaries: true,
    talukaLabels: true,
    villages: true,
  });

  const [status, setStatus] = useState<MapStatus>("loading");
  const [basemapMode, setBasemapMode] = useState<BasemapMode>("osm");
  const [layersOpen, setLayersOpen] = useState(false);
  const [layers, setLayers] = useState<LayerVisibility>(layersRef.current);
  const [loadingVillages, setLoadingVillages] = useState(false);
  const [hovered, setHovered] = useState<HoverState | null>(null);
  const [styleRevision, setStyleRevision] = useState(0);

  const t = mapText[lang];
  const selectedFeature = findTalukaByName(selectedTaluka);
  const selectedCode = selectedFeature?.properties.subdistrict_lgd_code ?? null;
  const selectedVillageEntry = getVillageByLgd(selectedVillageLgd);

  useEffect(() => {
    onSelectTalukaRef.current = onSelectTaluka;
    onSelectVillageRef.current = onSelectVillage;
    selectedCodeRef.current = selectedCode;
    selectedVillageRef.current = selectedVillageLgd;
    viewRef.current = view;
    layersRef.current = layers;
  }, [onSelectTaluka, onSelectVillage, selectedCode, selectedVillageLgd, view, layers]);

  // Initialize MapLibre once
  useEffect(() => {
    const container = mapElRef.current;
    if (!container || mapRef.current) return;

    let map: MapLibreMap;
    try {
      map = new maplibregl.Map({
        container,
        style: buildBaseStyle("osm", true),
        bounds: computeBboxBounds(NANDED_DISTRICT_FEATURE.properties.bbox),
        fitBoundsOptions: { padding: { top: 64, bottom: 72, left: 32, right: 56 } },
        minZoom: 6.5,
        maxZoom: 16,
        attributionControl: { compact: false },
      });
    } catch {
      setStatus("webgl_error");
      return;
    }

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 100, unit: "metric" }), "bottom-left");

    const bindInteractions = () => {
      // Village interactions (priority over taluka when village polygon visible)
      map.on("mousemove", "villages-fill", (e: MapLayerMouseEvent) => {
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
        const feature = e.features?.[0];
        if (!feature?.properties) return;
        const vilLgd = String(feature.properties.vil_lgd);
        onSelectVillageRef.current(vilLgd);
      });

      // Taluka interactions
      map.on("mousemove", "talukas-fill", (e: MapLayerMouseEvent) => {
        // Skip if cursor is over a village polygon in the currently loaded taluka
        if (map.getLayer("villages-fill")) {
          const vHits = map.queryRenderedFeatures(e.point, { layers: ["villages-fill"] });
          if (vHits.length > 0) return;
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
        if (map.getLayer("villages-fill")) {
          const vHits = map.queryRenderedFeatures(e.point, { layers: ["villages-fill"] });
          if (vHits.length > 0) return;
        }
        const feature = e.features?.[0];
        if (!feature?.properties) return;
        const code = String(feature.properties.subdistrict_lgd_code);
        const match = NANDED_TALUKA_FEATURES.find(
          (f) => f.properties.subdistrict_lgd_code === code
        );
        if (match) {
          onSelectTalukaRef.current(match.properties.name_en);
        }
      });
    };

    map.on("style.load", () => {
      addAtlasLayers(
        map,
        layersRef.current,
        selectedCodeRef.current,
        selectedVillageRef.current,
        villageDataRef.current,
        viewRef.current === "disease"
      );
    });

    map.on("load", () => {
      setStatus((prev) => (prev === "tile_warning" ? prev : "ready"));
      map.resize();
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
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            map.resize();
          })
        : null;
    if (observer && stageRef.current) {
      observer.observe(stageRef.current);
    }

    return () => {
      observer?.disconnect();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Swap basemap style safely while keeping boundaries & loaded villages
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
    map.setStyle(buildBaseStyle(basemapMode, layers.basemap));
    const onIdle = () => {
      setStatus((prev) => (prev === "tile_warning" ? prev : "ready"));
    };
    map.once("idle", onIdle);
    return () => {
      map.off("idle", onIdle);
    };
  }, [basemapMode, layers.basemap, styleRevision]);

  // Synchronize layer visibility & disease-event village emphasis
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
        view === "disease" ? 0.44 : 0.22,
        ["==", ["get", "invalidated"], true],
        0.14,
        0.07,
      ]);
    }

    const districtVis = layers.districtOutline ? "visible" : "none";
    for (const id of ["district-outline-casing", "district-outline"]) {
      if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", districtVis);
    }
  }, [layers.districtOutline, layers.talukaBoundaries, layers.villages, view, styleRevision]);

  // Progressively load village GeoJSON ONLY for the selected taluka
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
        if (src && fc) {
          src.setData(fc as unknown as GeoJSON.FeatureCollection);
        }
        setLoadingVillages(false);
      })
      .catch(() => {
        if (!cancelled) setLoadingVillages(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCode]);

  // Highlight selected taluka and zoom smoothly (unless a specific village is active)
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
    if (selectedFeature && !selectedVillageLgd) {
      map.fitBounds(computeBboxBounds(selectedFeature.properties.bbox), {
        padding: { top: 68, bottom: 82, left: 40, right: 64 },
        maxZoom: 11.4,
        duration: 550,
      });
    }
  }, [selectedCode, selectedFeature, selectedVillageLgd]);

  // Highlight & zoom smoothly to selected revenue village
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const code = selectedVillageLgd ?? "";
    if (map.getLayer("villages-selected-fill")) {
      map.setFilter("villages-selected-fill", ["==", ["get", "vil_lgd"], code]);
    }
    if (map.getLayer("villages-selected-line")) {
      map.setFilter("villages-selected-line", ["==", ["get", "vil_lgd"], code]);
    }
    if (selectedVillageEntry) {
      map.fitBounds(computeBboxBounds(selectedVillageEntry.bbox), {
        padding: { top: 88, bottom: 96, left: 64, right: 76 },
        maxZoom: 13.6,
        duration: 600,
      });
    }
  }, [selectedVillageLgd, selectedVillageEntry]);

  // Reset view back to full Nanded district
  const firstResetRef = useRef(true);
  useEffect(() => {
    if (firstResetRef.current) {
      firstResetRef.current = false;
      return;
    }
    const map = mapRef.current;
    if (!map) return;
    map.fitBounds(computeBboxBounds(NANDED_DISTRICT_FEATURE.properties.bbox), {
      padding: { top: 64, bottom: 72, left: 32, right: 56 },
      duration: 550,
    });
  }, [resetSignal]);

  // Render crisp HTML Devanagari-capable taluka labels
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    if (!layers.talukaLabels) return;

    const nextMarkers = NANDED_TALUKA_FEATURES.map((feature) => {
      const p = feature.properties;
      const isSelected = p.subdistrict_lgd_code === selectedCode;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = isSelected
        ? "map-taluka-label selected"
        : selectedCode
          ? "map-taluka-label dimmed"
          : "map-taluka-label";
      btn.textContent = lang === "en" ? p.name_en : p.name_mr;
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
  }, [lang, layers.talukaLabels, selectedCode]);

  const handleResetView = () => {
    onSelectTaluka(null);
    mapRef.current?.fitBounds(computeBboxBounds(NANDED_DISTRICT_FEATURE.properties.bbox), {
      padding: { top: 64, bottom: 72, left: 32, right: 56 },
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

  return (
    <section
      ref={stageRef}
      className="map-stage"
      aria-label={
        lang === "en"
          ? "Interactive map of Nanded district"
          : "नांदेड जिल्ह्याचा परस्परसंवादी नकाशा"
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
          <span>{t.subBadge}</span>
          {loadingVillages && (
            <span className="map-loading-pill">
              <Loader2 size={11} className="spin" />
              {t.loadingVillages}
            </span>
          )}
        </div>
        <div className="map-toolbar">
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
            onClick={() => setLayersOpen((o) => !o)}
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
      </div>

      {layersOpen && (
        <div className="layer-popover" role="region" aria-label={t.layers}>
          <div className="layer-section-title">{t.basemap}</div>
          <div className="basemap-options">
            {(["osm", "light", "none"] as BasemapMode[]).map((mode) => (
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

      {status === "tile_warning" && basemapMode !== "none" && (
        <div className="tile-warning" role="status">
          <AlertTriangle size={14} />
          <span>{t.tileWarning}</span>
          <div className="tile-warning-actions">
            {basemapMode === "osm" && (
              <button
                type="button"
                onClick={() => {
                  setBasemapMode("light");
                  setLayers((prev) => ({ ...prev, basemap: true }));
                }}
              >
                {t.useLight}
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
            left: Math.min(hovered.x + 14, (stageRef.current?.clientWidth ?? 400) - 220),
            top: Math.max(hovered.y - 12, 54),
          }}
        >
          {hovered.kind === "taluka" ? (
            <>
              <strong>{lang === "en" ? hovered.props.name_en : hovered.props.name_mr}</strong>
              <span>{lang === "en" ? hovered.props.name_mr : hovered.props.name_en}</span>
              <small>
                {t.lgdLabel} {hovered.props.subdistrict_lgd_code} · {t.censusLabel}{" "}
                {hovered.props.subdistrict_census_2011_code}
              </small>
              <small>
                ~{formatAreaSqKm(hovered.props.area_sqkm_derived_from_geometry, lang)}{" "}
                {t.areaUnit} · {t.clickHint}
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

      <div className="legend">
        <b>{t.legendTitle}</b>
        <span>
          <i className="line-district" />
          {t.legendDistrict}
        </span>
        <span>
          <i className="line" />
          {t.legendTaluka}
        </span>
        <span>
          <i className="line-village" />
          {t.legendVillage}
        </span>
        <span>
          <i className="swatch-selected" />
          {t.legendSelected}
        </span>
        <span>
          <i className="dot pending-dot" />
          {t.legendFacility}
        </span>
      </div>
    </section>
  );
}
