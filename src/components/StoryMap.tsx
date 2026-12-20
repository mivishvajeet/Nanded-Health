import { useEffect, useRef } from "react";
import maplibregl, { type Map as MapLibreMap } from "maplibre-gl";
import { nandedDistrictGeoJson, nandedTalukasGeoJson } from "../lib/curatedData";

export interface StoryPin {
  id: string;
  label: string;
  lon: number;
  lat: number;
  color: string;
  muted?: boolean;
}

export interface StoryArc {
  id: string;
  from: [number, number];
  to: [number, number];
  color?: string;
}

interface StoryMapProps {
  theme: "light" | "dark";
  pins: StoryPin[];
  arcs?: StoryArc[];
  selectedPinId?: string | null;
  onSelectPin?: (id: string) => void;
  focusCenter?: [number, number] | null;
  focusZoom?: number;
  highlightTalukaCode?: string | null;
  badgeText?: string;
}

function buildArcCollection(arcs: StoryArc[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: arcs.map((a) => {
      const [ox, oy] = a.from;
      const [tx, ty] = a.to;
      const mx = (ox + tx) / 2;
      const my = (oy + ty) / 2 + Math.hypot(tx - ox, ty - oy) * 0.2;
      const coords: [number, number][] = [];
      for (let i = 0; i <= 24; i += 1) {
        const t = i / 24;
        const inv = 1 - t;
        coords.push([
          inv * inv * ox + 2 * inv * t * mx + t * t * tx,
          inv * inv * oy + 2 * inv * t * my + t * t * ty,
        ]);
      }
      return {
        type: "Feature",
        properties: { color: a.color ?? "#b84a2d" },
        geometry: { type: "LineString", coordinates: coords },
      };
    }),
  };
}

export function StoryMap({
  theme,
  pins,
  arcs = [],
  selectedPinId,
  onSelectPin,
  focusCenter,
  focusZoom = 10.6,
  highlightTalukaCode,
  badgeText,
}: StoryMapProps) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const onSelectRef = useRef(onSelectPin);
  onSelectRef.current = onSelectPin;

  const styleUrl =
    theme === "dark"
      ? "https://tiles.openfreemap.org/styles/fiord"
      : "https://tiles.openfreemap.org/styles/positron";

  useEffect(() => {
    const el = elRef.current;
    if (!el || mapRef.current) return;

    let map: MapLibreMap;
    try {
      map = new maplibregl.Map({
        container: el,
        style: styleUrl,
        center: [77.52, 19.08],
        zoom: 8.3,
        minZoom: 7,
        maxZoom: 15.5,
        attributionControl: { compact: true },
      });
    } catch {
      return;
    }

    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    const addOverlays = () => {
      if (!map.getSource("story-talukas")) {
        map.addSource("story-talukas", {
          type: "geojson",
          data: nandedTalukasGeoJson as unknown as GeoJSON.FeatureCollection,
        });
      }
      if (!map.getSource("story-district")) {
        map.addSource("story-district", {
          type: "geojson",
          data: nandedDistrictGeoJson as unknown as GeoJSON.FeatureCollection,
        });
      }
      if (!map.getSource("story-arcs")) {
        map.addSource("story-arcs", {
          type: "geojson",
          data: buildArcCollection(arcs),
        });
      }

      if (!map.getLayer("story-talukas-fill")) {
        map.addLayer({
          id: "story-talukas-fill",
          type: "fill",
          source: "story-talukas",
          paint: {
            "fill-color": [
              "case",
              ["==", ["get", "subdistrict_lgd_code"], highlightTalukaCode ?? ""],
              "#1d4d3a",
              "#54856e",
            ],
            "fill-opacity": [
              "case",
              ["==", ["get", "subdistrict_lgd_code"], highlightTalukaCode ?? ""],
              0.2,
              0.04,
            ],
          },
        });
      }
      if (!map.getLayer("story-talukas-line")) {
        map.addLayer({
          id: "story-talukas-line",
          type: "line",
          source: "story-talukas",
          paint: {
            "line-color": theme === "dark" ? "#7aa68d" : "#2f5946",
            "line-width": 1.1,
            "line-opacity": 0.55,
          },
        });
      }
      if (!map.getLayer("story-district-line")) {
        map.addLayer({
          id: "story-district-line",
          type: "line",
          source: "story-district",
          paint: {
            "line-color": theme === "dark" ? "#a6d6b8" : "#153326",
            "line-width": 2.2,
          },
        });
      }
      if (!map.getLayer("story-arcs-line")) {
        map.addLayer({
          id: "story-arcs-line",
          type: "line",
          source: "story-arcs",
          paint: {
            "line-color": ["get", "color"],
            "line-width": 2.6,
            "line-dasharray": [2.2, 1.8],
            "line-opacity": 0.9,
          },
        });
      }
    };

    map.on("style.load", addOverlays);
    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Keep StoryMap theme synced when user toggles light/dark mode
  const firstThemeRef = useRef(true);
  useEffect(() => {
    if (firstThemeRef.current) {
      firstThemeRef.current = false;
      return;
    }
    mapRef.current?.setStyle(styleUrl);
  }, [styleUrl]);

  // Update arcs and taluka highlight
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const src = map.getSource("story-arcs") as maplibregl.GeoJSONSource | undefined;
    src?.setData(buildArcCollection(arcs));
    if (map.getLayer("story-talukas-fill")) {
      map.setPaintProperty("story-talukas-fill", "fill-color", [
        "case",
        ["==", ["get", "subdistrict_lgd_code"], highlightTalukaCode ?? ""],
        "#1d4d3a",
        "#54856e",
      ]);
      map.setPaintProperty("story-talukas-fill", "fill-opacity", [
        "case",
        ["==", ["get", "subdistrict_lgd_code"], highlightTalukaCode ?? ""],
        0.22,
        0.04,
      ]);
    }
  }, [arcs, highlightTalukaCode]);

  // Update clickable HTML pins
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = pins.map((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isActive = p.id === selectedPinId;
      btn.className = `story-map-pin ${isActive ? "active" : ""} ${p.muted ? "muted" : ""}`;
      btn.innerHTML = `<span class="pin-dot" style="background:${p.color}"></span><span class="pin-lbl">${p.label}</span>`;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        onSelectRef.current?.(p.id);
      });
      return new maplibregl.Marker({ element: btn, anchor: "left" })
        .setLngLat([p.lon, p.lat])
        .addTo(map);
    });
  }, [pins, selectedPinId]);

  // Smooth camera focus when user clicks a pin or switches study
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (focusCenter) {
      map.flyTo({
        center: focusCenter,
        zoom: focusZoom,
        duration: 850,
        easing: (t) => 1 - Math.pow(1 - t, 3),
      });
    } else if (pins.length >= 2) {
      const bounds = new maplibregl.LngLatBounds();
      pins.forEach((p) => bounds.extend([p.lon, p.lat]));
      arcs.forEach((a) => {
        bounds.extend(a.from);
        bounds.extend(a.to);
      });
      map.fitBounds(bounds, {
        padding: { top: 64, bottom: 64, left: 64, right: 130 },
        maxZoom: 11.2,
        duration: 800,
      });
    }
  }, [focusCenter, focusZoom, pins, arcs]);

  return (
    <div className="story-map-wrap">
      {badgeText && <div className="story-map-label">{badgeText}</div>}
      <div ref={elRef} className="story-map-canvas" />
    </div>
  );
}
