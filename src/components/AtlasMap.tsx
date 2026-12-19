import { useEffect, useRef, useState } from "react";
import maplibregl, {
  type Map as MapLibreMap,
  type MapLayerMouseEvent,
  type StyleSpecification,
} from "maplibre-gl";
import { Layers, Maximize2, RotateCcw, AlertTriangle, RefreshCw } from "lucide-react";
import { nandedDistrictGeoJson, nandedTalukasGeoJson } from "../lib/curatedData";
import {
  computeBboxBounds,
  findTalukaByName,
  formatAreaSqKm,
  NANDED_DISTRICT_FEATURE,
  NANDED_TALUKA_FEATURES,
} from "../lib/geography";
import type {
  BasemapMode,
  Lang,
  LayerVisibility,
  MapStatus,
  TalukaProperties,
} from "../types/atlas";

interface AtlasMapProps {
  lang: Lang;
  selectedTaluka: string | null;
  onSelectTaluka: (talukaNameEn: string | null) => void;
  resetSignal: number;
}

const DISTRICT_SOURCE_ID = "nanded-district";
const TALUKA_SOURCE_ID = "nanded-talukas";

const BASEMAP_TILES: Record<Exclude<BasemapMode, "none">, { tiles: string[]; attribution: string }> = {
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
        "raster-opacity": basemapMode === "osm" ? 0.82 : 0.95,
        "raster-saturation": basemapMode === "osm" ? -0.18 : 0,
      },
    });
  }

  return {
    version: 8,
    sources,
    layers,
  };
}

function addBoundaryLayers(
  map: MapLibreMap,
  visibility: LayerVisibility,
  selectedCode: string | null
) {
  if (!map.getSource(TALUKA_SOURCE_ID)) {
    map.addSource(TALUKA_SOURCE_ID, {
      type: "geojson",
      data: nandedTalukasGeoJson as unknown as GeoJSON.FeatureCollection,
    });
  }

  if (!map.getSource(DISTRICT_SOURCE_ID)) {
    map.addSource(DISTRICT_SOURCE_ID, {
      type: "geojson",
      data: nandedDistrictGeoJson as unknown as GeoJSON.FeatureCollection,
    });
  }

  const talukaVis = visibility.talukaBoundaries ? "visible" : "none";
  const districtVis = visibility.districtOutline ? "visible" : "none";

  if (!map.getLayer("talukas-fill")) {
    map.addLayer({
      id: "talukas-fill",
      type: "fill",
      source: TALUKA_SOURCE_ID,
      layout: { visibility: talukaVis },
      paint: {
        "fill-color": "#315b48",
        "fill-opacity": 0.09,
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
        "fill-opacity": 0.2,
      },
    });
  }

  if (!map.getLayer("talukas-selected-fill")) {
    map.addLayer({
      id: "talukas-selected-fill",
      type: "fill",
      source: TALUKA_SOURCE_ID,
      layout: { visibility: talukaVis },
      filter: ["==", ["get", "subdistrict_lgd_code"], selectedCode ?? ""],
      paint: {
        "fill-color": "#b65b3d",
        "fill-opacity": 0.2,
      },
    });
  }

  if (!map.getLayer("talukas-line")) {
    map.addLayer({
      id: "talukas-line",
      type: "line",
      source: TALUKA_SOURCE_ID,
      layout: { visibility: talukaVis, "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": "#315b48",
        "line-width": 1.4,
        "line-opacity": 0.78,
      },
    });
  }

  if (!map.getLayer("talukas-selected-line")) {
    map.addLayer({
      id: "talukas-selected-line",
      type: "line",
      source: TALUKA_SOURCE_ID,
      layout: { visibility: talukaVis, "line-join": "round", "line-cap": "round" },
      filter: ["==", ["get", "subdistrict_lgd_code"], selectedCode ?? ""],
      paint: {
        "line-color": "#8e3e24",
        "line-width": 2.6,
      },
    });
  }

  if (!map.getLayer("district-outline-casing")) {
    map.addLayer({
      id: "district-outline-casing",
      type: "line",
      source: DISTRICT_SOURCE_ID,
      layout: { visibility: districtVis, "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": "#f8f6ef",
        "line-width": 4.5,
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
        "line-color": "#204032",
        "line-width": 2.4,
      },
    });
  }
}

const mapText = {
  en: {
    badge: "MAP",
    subBadge: "LGD reference boundaries · not cadastral",
    reset: "Reset to district view",
    layers: "Layers",
    basemap: "Basemap",
    osm: "OpenStreetMap",
    light: "Light",
    none: "Boundaries only",
    districtLayer: "District outline",
    talukaLayer: "16 taluka boundaries",
    labelLayer: "Taluka labels",
    legendTitle: "MAP KEY",
    legendDistrict: "District outline (LGD 485)",
    legendTaluka: "Taluka boundary (16)",
    legendSelected: "Selected taluka",
    legendFacility: "Facilities pending verification",
    tileWarning: "Some map tiles could not be loaded. Boundary overlays remain usable offline.",
    useLight: "Try Light tiles",
    useOffline: "Boundaries only",
    retry: "Retry",
    webglErrorTitle: "Interactive map canvas could not start",
    webglErrorBody: "Your browser or device blocked WebGL rendering. Use the taluka index to inspect every verified record.",
    clickHint: "Click to inspect",
    lgdLabel: "LGD",
    censusLabel: "Census 2011",
    areaUnit: "km²",
    fullscreen: "Toggle fullscreen",
  },
  mr: {
    badge: "नकाशा",
    subBadge: "LGD संदर्भ सीमा · भूमापन नाही",
    reset: "जिल्हा दृश्य पूर्ववत करा",
    layers: "थर",
    basemap: "मूळ नकाशा",
    osm: "OpenStreetMap",
    light: "हलका नकाशा",
    none: "फक्त सीमा",
    districtLayer: "जिल्हा सीमा",
    talukaLayer: "१६ तालुका सीमा",
    labelLayer: "तालुका नावे",
    legendTitle: "नकाशा सूची",
    legendDistrict: "जिल्हा सीमा (LGD 485)",
    legendTaluka: "तालुका सीमा (१६)",
    legendSelected: "निवडलेला तालुका",
    legendFacility: "आरोग्य केंद्रे पडताळणी बाकी",
    tileWarning: "काही नकाशा टाइल्स लोड झाल्या नाहीत. सीमा थर ऑफलाइनही वापरता येतात.",
    useLight: "हलका नकाशा वापरा",
    useOffline: "फक्त सीमा",
    retry: "पुन्हा प्रयत्न",
    webglErrorTitle: "इंटरअ‍ॅक्टिव्ह नकाशा सुरू होऊ शकला नाही",
    webglErrorBody: "तुमच्या ब्राउझरमध्ये WebGL उपलब्ध नाही. नोंदी पाहण्यासाठी तालुका सूची वापरा.",
    clickHint: "तपशिलासाठी क्लिक करा",
    lgdLabel: "LGD",
    censusLabel: "जनगणना २०११",
    areaUnit: "चौ. किमी",
    fullscreen: "पूर्ण स्क्रीन",
  },
} as const;

export function AtlasMap({
  lang,
  selectedTaluka,
  onSelectTaluka,
  resetSignal,
}: AtlasMapProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const tileErrorCountRef = useRef(0);
  const onSelectTalukaRef = useRef(onSelectTaluka);
  const selectedCodeRef = useRef<string | null>(null);
  const layersRef = useRef<LayerVisibility>({
    basemap: true,
    districtOutline: true,
    talukaBoundaries: true,
    talukaLabels: true,
  });

  const [status, setStatus] = useState<MapStatus>("loading");
  const [basemapMode, setBasemapMode] = useState<BasemapMode>("osm");
  const [layersOpen, setLayersOpen] = useState(false);
  const [layers, setLayers] = useState<LayerVisibility>(layersRef.current);
  const [hovered, setHovered] = useState<{
    props: TalukaProperties;
    x: number;
    y: number;
  } | null>(null);
  const [styleRevision, setStyleRevision] = useState(0);

  const t = mapText[lang];
  const selectedFeature = findTalukaByName(selectedTaluka);
  const selectedCode = selectedFeature?.properties.subdistrict_lgd_code ?? null;

  useEffect(() => {
    onSelectTalukaRef.current = onSelectTaluka;
  }, [onSelectTaluka]);

  useEffect(() => {
    selectedCodeRef.current = selectedCode;
  }, [selectedCode]);

  useEffect(() => {
    layersRef.current = layers;
  }, [layers]);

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
      map.on("mousemove", "talukas-fill", (e: MapLayerMouseEvent) => {
        const feature = e.features?.[0];
        if (!feature?.properties) return;
        const props = feature.properties as unknown as TalukaProperties;
        map.getCanvas().style.cursor = "pointer";
        if (map.getLayer("talukas-hover-fill")) {
          map.setFilter("talukas-hover-fill", [
            "==",
            ["get", "subdistrict_lgd_code"],
            String(props.subdistrict_lgd_code),
          ]);
        }
        const raw = NANDED_TALUKA_FEATURES.find(
          (f) => f.properties.subdistrict_lgd_code === String(props.subdistrict_lgd_code)
        );
        if (raw) {
          setHovered({ props: raw.properties, x: e.point.x, y: e.point.y });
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
      addBoundaryLayers(map, layersRef.current, selectedCodeRef.current);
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

  // Swap basemap style safely while keeping boundaries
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

  // Keep boundary layer visibility synchronized
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const talukaVis = layers.talukaBoundaries ? "visible" : "none";
    for (const id of [
      "talukas-fill",
      "talukas-hover-fill",
      "talukas-selected-fill",
      "talukas-line",
      "talukas-selected-line",
    ]) {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, "visibility", talukaVis);
      }
    }
    const districtVis = layers.districtOutline ? "visible" : "none";
    for (const id of ["district-outline-casing", "district-outline"]) {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, "visibility", districtVis);
      }
    }
  }, [layers.districtOutline, layers.talukaBoundaries, styleRevision]);

  // Highlight selected taluka and smoothly zoom to its verified bbox
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const code = selectedCode ?? "";
    if (map.getLayer("talukas-selected-fill")) {
      map.setFilter("talukas-selected-fill", ["==", ["get", "subdistrict_lgd_code"], code]);
    }
    if (map.getLayer("talukas-selected-line")) {
      map.setFilter("talukas-selected-line", ["==", ["get", "subdistrict_lgd_code"], code]);
    }
    if (selectedFeature) {
      map.fitBounds(computeBboxBounds(selectedFeature.properties.bbox), {
        padding: { top: 72, bottom: 84, left: 48, right: 64 },
        maxZoom: 11.2,
        duration: 600,
      });
    }
  }, [selectedCode, selectedFeature]);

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

  // Render crisp HTML Devanagari-capable taluka labels (no external glyph server needed)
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
      btn.className = isSelected ? "map-taluka-label selected" : "map-taluka-label";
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
      aria-label={lang === "en" ? "Interactive map of Nanded district" : "नांदेड जिल्ह्याचा परस्परसंवादी नकाशा"}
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
                  if (mode === "none") {
                    setLayers((prev) => ({ ...prev, basemap: false }));
                  } else {
                    setLayers((prev) => ({ ...prev, basemap: true }));
                  }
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
              <button type="button" onClick={() => setBasemapMode("light")}>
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
            left: Math.min(hovered.x + 14, (stageRef.current?.clientWidth ?? 400) - 210),
            top: Math.max(hovered.y - 12, 54),
          }}
        >
          <strong>{lang === "en" ? hovered.props.name_en : hovered.props.name_mr}</strong>
          <span>{lang === "en" ? hovered.props.name_mr : hovered.props.name_en}</span>
          <small>
            {t.lgdLabel} {hovered.props.subdistrict_lgd_code} · {t.censusLabel}{" "}
            {hovered.props.subdistrict_census_2011_code}
          </small>
          <small>
            ~{formatAreaSqKm(hovered.props.area_sqkm_derived_from_geometry, lang)} {t.areaUnit} ·{" "}
            {t.clickHint}
          </small>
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
