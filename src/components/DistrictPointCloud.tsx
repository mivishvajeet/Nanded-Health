import { useEffect, useMemo, useRef, useState } from "react";
import { ANGANWADI_DOC, type AnganwadiPointProps } from "../lib/anganwadis";
import { curatedDiseaseEvents } from "../lib/curatedData";
import { CATEGORY_COLORS, CATEGORY_LABELS, NANDED_FACILITIES } from "../lib/facilities";
import { NANDED_DISTRICT_FEATURE, NANDED_TALUKA_FEATURES } from "../lib/geography";
import { getVillageByLgd } from "../lib/villages";
import type { BoundaryGeometry, FacilityRecord, Lang } from "../types/atlas";

export interface DistrictPointCloudProps {
  mode: "hero" | "story";
  step?: 0 | 1 | 2 | 3;
  theme: "light" | "dark";
  lang: Lang;
  anganwadis: GeoJSON.FeatureCollection<GeoJSON.Point, AnganwadiPointProps> | null;
  onSelectTaluka?: (talukaNameEn: string) => void;
  onSelectFacility?: (facilityId: string) => void;
}

interface HoverTip {
  x: number;
  y: number;
  title: string;
  subtitle: string;
  accent: string;
}

const HERO_REF_TALUKAS = new Set([
  "4095", // Mahur
  "4096", // Kinwat
  "4098", // Hadgaon
  "4100", // Nanded
  "4102", // Bhokar
  "4108", // Kandhar
  "4109", // Mukhed
  "4110", // Deglur
]);

function getRings(geom: BoundaryGeometry): number[][][][] {
  if (geom.type === "Polygon") return [geom.coordinates];
  return geom.coordinates;
}

function pointInRing(lon: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInGeometry(lon: number, lat: number, geom: BoundaryGeometry): boolean {
  for (const poly of getRings(geom)) {
    if (!poly.length || !pointInRing(lon, lat, poly[0])) continue;
    let inHole = false;
    for (let h = 1; h < poly.length; h++) {
      if (pointInRing(lon, lat, poly[h])) {
        inHole = true;
        break;
      }
    }
    if (!inHole) return true;
  }
  return false;
}

function facRadius(cat: FacilityRecord["category"], isStory: boolean): number {
  const base =
    cat === "medical_college" || cat === "district_hospital" || cat === "women_hospital"
      ? 6.2
      : cat === "sdh" || cat === "chc_rh"
        ? 4.9
        : cat === "blood_bank"
          ? 4.6
          : cat === "phc" || cat === "urban_centre"
            ? 3.7
            : cat === "subcentre"
              ? 2.25
              : 2.6;
  return isStory ? base * 1.08 : base;
}

function facDotColor(cat: FacilityRecord["category"], dark: boolean): string {
  if (cat === "medical_college" || cat === "district_hospital" || cat === "women_hospital") {
    return dark ? "#f27e66" : "#a82a1e";
  }
  if (cat === "sdh" || cat === "chc_rh") {
    return dark ? "#5bc7c4" : "#135f62";
  }
  if (cat === "blood_bank") {
    return dark ? "#e589b1" : "#7a1f47";
  }
  if (cat === "phc" || cat === "urban_centre") {
    return dark ? "#72cc9b" : "#16593a";
  }
  if (cat === "subcentre") {
    return dark ? "#4f9673" : "#2f6e50";
  }
  return dark ? "#93a7ba" : "#526378";
}

export function DistrictPointCloud({
  mode,
  step = 0,
  theme,
  lang,
  anganwadis,
  onSelectTaluka,
  onSelectFacility,
}: DistrictPointCloudProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 620, h: 540 });
  const [hover, setHover] = useState<HoverTip | null>(null);
  const [hoveredTalukaCode, setHoveredTalukaCode] = useState<string | null>(null);

  const dark = theme === "dark";

  const districtBbox = useMemo(() => {
    const b = NANDED_DISTRICT_FEATURE.properties.bbox;
    return { minLon: b[0], minLat: b[1], maxLon: b[2], maxLat: b[3] };
  }, []);

  const repairedFacilities = useMemo(
    () => NANDED_FACILITIES.filter((f) => f.repaired && f.nin_orig_coord_flagged),
    []
  );

  // Expanded bbox in Story Step 2 to capture true broken-pin origins (Hingoli, Hadgaon, borders)
  const repairBbox = useMemo(() => {
    let { minLon, minLat, maxLon, maxLat } = districtBbox;
    for (const f of repairedFacilities) {
      const [ox, oy] = f.nin_orig_coord_flagged!;
      if (ox >= 76.75 && ox <= 78.6 && oy >= 18.2 && oy <= 19.95) {
        minLon = Math.min(minLon, ox);
        minLat = Math.min(minLat, oy);
        maxLon = Math.max(maxLon, ox);
        maxLat = Math.max(maxLat, oy);
      }
    }
    return { minLon, minLat, maxLon, maxLat };
  }, [districtBbox, repairedFacilities]);

  const activeBbox = mode === "story" && step === 2 ? repairBbox : districtBbox;

  const joinedEvents = useMemo(
    () =>
      curatedDiseaseEvents
        .map((ev) => {
          const lgd = ev.locality.matched_village_lgd_code;
          if (!lgd) return null;
          const v = getVillageByLgd(lgd);
          if (!v) return null;
          return { ev, v };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    []
  );

  // Draw order: Sub-Centres first -> NHP Directory -> PHC/Urban -> Blood Banks -> CHC/RH/SDH -> GMC/DH/WH on top
  const sortedFacilities = useMemo(
    () =>
      [...NANDED_FACILITIES].sort((a, b) => {
        const rank = (c: FacilityRecord["category"]) =>
          c === "subcentre"
            ? 0
            : c === "directory_hospital"
              ? 1
              : c === "phc" || c === "urban_centre"
                ? 2
                : c === "blood_bank"
                  ? 3
                  : c === "chc_rh" || c === "sdh"
                    ? 4
                    : 5;
        return rank(a.category) - rank(b.category);
      }),
    []
  );

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const makeProjector = (w: number, h: number, bbox: typeof districtBbox) => {
    const padX = mode === "hero" ? 38 : 56;
    const padTop = mode === "hero" ? 34 : 56;
    const padBottom = mode === "hero" ? 48 : 56;
    const cosLat = Math.cos((19.15 * Math.PI) / 180);
    const spanX = (bbox.maxLon - bbox.minLon) * cosLat;
    const spanY = bbox.maxLat - bbox.minLat;
    const scale = Math.min((w - padX * 2) / spanX, (h - padTop - padBottom) / spanY);
    const offsetX = (w - spanX * scale) / 2;
    const offsetY = padTop + (h - padTop - padBottom - spanY * scale) / 2;
    const project = (lon: number, lat: number): [number, number] => [
      offsetX + (lon - bbox.minLon) * cosLat * scale,
      offsetY + (bbox.maxLat - lat) * scale,
    ];
    const unproject = (x: number, y: number): [number, number] => [
      bbox.minLon + (x - offsetX) / (cosLat * scale),
      bbox.maxLat - (y - offsetY) / scale,
    ];
    // Pixels per km at 19.15 deg N (1 deg lat ~= 110.7 km)
    const pxPerKm = scale / 110.7;
    return { project, unproject, pxPerKm };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { w, h } = size;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const { project, pxPerKm } = makeProjector(w, h, activeBbox);

    const traceGeometry = (geom: BoundaryGeometry) => {
      ctx.beginPath();
      for (const poly of getRings(geom)) {
        for (const ring of poly) {
          for (let i = 0; i < ring.length; i++) {
            const [x, y] = project(ring[i][0], ring[i][1]);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
        }
      }
    };

    // 1. Subtle Archival Lat/Lon Graticule
    const latTicks = [18.5, 19.0, 19.5];
    const lonTicks = [77.0, 77.5, 78.0];
    ctx.save();
    ctx.strokeStyle = dark ? "rgba(170, 195, 180, 0.08)" : "rgba(20, 35, 28, 0.075)";
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);
    ctx.font = '500 9px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillStyle = dark ? "rgba(170, 190, 178, 0.42)" : "rgba(70, 82, 75, 0.48)";

    for (const lat of latTicks) {
      const [, y] = project(activeBbox.minLon, lat);
      if (y > 24 && y < h - 34) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
        ctx.fillText(`${lat.toFixed(1)}°N`, 10, y - 4);
      }
    }
    for (const lon of lonTicks) {
      const [x] = project(lon, activeBbox.minLat);
      if (x > 36 && x < w - 36) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
        ctx.fillText(`${lon.toFixed(1)}°E`, x + 4, 15);
      }
    }
    ctx.restore();

    // 2. Soft Tactile Relief Silhouette Behind District
    ctx.save();
    ctx.shadowColor = dark ? "rgba(0, 0, 0, 0.45)" : "rgba(20, 35, 28, 0.14)";
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 6;
    traceGeometry(NANDED_DISTRICT_FEATURE.geometry);
    ctx.fillStyle = dark ? "#18221c" : "#faf8f2";
    ctx.fill("evenodd");
    ctx.restore();

    // 3. Individual Taluka Fills & Hairline Borders (All 16!)
    for (const feat of NANDED_TALUKA_FEATURES) {
      const code = feat.properties.subdistrict_lgd_code;
      const isHovered = hoveredTalukaCode === code;
      const isNandedHub = code === "4100";
      traceGeometry(feat.geometry);

      if (mode === "story" && step === 0) {
        ctx.fillStyle = isNandedHub
          ? dark
            ? "rgba(229, 124, 94, 0.4)"
            : "rgba(180, 69, 39, 0.25)"
          : dark
            ? "rgba(85, 148, 116, 0.16)"
            : "rgba(27, 77, 56, 0.085)";
        ctx.fill("evenodd");
      } else if (isHovered) {
        ctx.fillStyle = dark ? "rgba(114, 204, 155, 0.18)" : "rgba(27, 77, 56, 0.11)";
        ctx.fill("evenodd");
      }

      ctx.strokeStyle = isHovered
        ? dark
          ? "rgba(139, 210, 174, 0.9)"
          : "rgba(27, 77, 56, 0.78)"
        : dark
          ? "rgba(160, 185, 170, 0.24)"
          : "rgba(20, 34, 26, 0.19)";
      ctx.lineWidth = isHovered ? 1.5 : 0.85;
      ctx.stroke();
    }

    // 4. Crisp Outer District Boundary
    traceGeometry(NANDED_DISTRICT_FEATURE.geometry);
    ctx.strokeStyle = dark ? "rgba(228, 236, 230, 0.56)" : "rgba(20, 34, 26, 0.58)";
    ctx.lineWidth = 1.35;
    ctx.stroke();

    // 5. FULL 4,121 Anganwadi Point Cloud — ALL points rendered simultaneously across all 16 talukas!
    const showAwc = mode === "hero" || (mode === "story" && step === 1);
    if (showAwc && anganwadis) {
      const feats = anganwadis.features;
      ctx.fillStyle = dark ? "rgba(235, 168, 86, 0.62)" : "rgba(196, 114, 24, 0.66)";
      const r = mode === "hero" ? 1.55 : 1.75;
      ctx.beginPath();
      for (let i = 0; i < feats.length; i++) {
        const coords = feats[i].geometry.coordinates;
        const [x, y] = project(coords[0], coords[1]);
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    // 6. FULL 505 Healthcare Facility Dots — Crisp Tiered Hierarchy With Halos
    const showFacs = mode === "hero" || (mode === "story" && (step === 1 || step === 3));
    if (showFacs) {
      const dim = mode === "story" && step === 3;
      ctx.globalAlpha = dim ? 0.24 : 1;
      for (const f of sortedFacilities) {
        const [x, y] = project(f.lon, f.lat);
        const r = facRadius(f.category, mode === "story");
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = facDotColor(f.category, dark);
        ctx.fill();
        if (r >= 3.2 && !dim) {
          ctx.strokeStyle = dark ? "#121a16" : "#fbfaf6";
          ctx.lineWidth = r >= 5 ? 1.5 : 1.05;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    // 7. Story Step 2: ALL 112 Real Repair Vector Arcs
    if (mode === "story" && step === 2) {
      ctx.save();
      for (const f of repairedFacilities) {
        const [ox, oy] = f.nin_orig_coord_flagged!;
        const [sx, sy] = project(ox, oy);
        const [ex, ey] = project(f.lon, f.lat);
        const isMajor = f.category !== "subcentre";

        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = isMajor
          ? dark
            ? "rgba(242, 126, 102, 0.9)"
            : "rgba(180, 69, 39, 0.8)"
          : dark
            ? "rgba(242, 126, 102, 0.34)"
            : "rgba(180, 69, 39, 0.32)";
        ctx.lineWidth = isMajor ? 1.7 : 0.9;
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(sx, sy, isMajor ? 3.5 : 1.8, 0, Math.PI * 2);
        ctx.fillStyle = dark ? "#f27e66" : "#b44527";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(ex, ey, isMajor ? 4.4 : 2.3, 0, Math.PI * 2);
        ctx.fillStyle = dark ? "#72cc9b" : "#16593a";
        ctx.fill();
      }
      ctx.restore();

      ctx.font = '600 10.5px "IBM Plex Mono", ui-monospace, monospace';
      for (const id of ["NIN-41860", "NIN-20673"]) {
        const f = repairedFacilities.find((r) => r.id === id);
        if (!f) continue;
        const [ex, ey] = project(f.lon, f.lat);
        const tag = id === "NIN-41860" ? "PHC Moghali (repaired)" : "RH Umari (OSM)";
        const tw = ctx.measureText(tag).width + 12;
        ctx.fillStyle = dark ? "rgba(16, 22, 19, 0.92)" : "rgba(251, 250, 246, 0.96)";
        ctx.fillRect(ex + 9, ey - 10, tw, 19);
        ctx.strokeStyle = dark ? "rgba(114, 204, 155, 0.65)" : "rgba(22, 89, 58, 0.55)";
        ctx.lineWidth = 1;
        ctx.strokeRect(ex + 9, ey - 10, tw, 19);
        ctx.fillStyle = dark ? "#eef2ee" : "#141d18";
        ctx.fillText(tag, ex + 15, ey + 3);
      }
    }

    // 8. Story Step 3: ALL 8 Village-Joined IDSP Outbreak Bulletins
    if (mode === "story" && step === 3) {
      ctx.font = '600 10px "IBM Plex Mono", ui-monospace, monospace';
      const offsets: Record<string, [number, number]> = {
        "544745": [-106, 20],
        "544731": [12, 12],
        "544884": [12, -4],
        "544338": [-66, -13],
        "544324": [12, -4],
        "544954": [12, 12],
        "544560": [12, -4],
        "545418": [-78, 17],
      };
      for (const { ev, v } of joinedEvents) {
        const [x, y] = project(v.lon, v.lat);
        const r = Math.max(7, Math.sqrt(ev.counts.reported_cases) * 2.45);
        ctx.beginPath();
        ctx.arc(x, y, r + 4, 0, Math.PI * 2);
        ctx.fillStyle = dark ? "rgba(229, 111, 82, 0.3)" : "rgba(180, 69, 39, 0.22)";
        ctx.fill();
        ctx.strokeStyle = dark ? "#f27e66" : "#a82a1e";
        ctx.lineWidth = 1.7;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x, y, 3.4, 0, Math.PI * 2);
        ctx.fillStyle = dark ? "#ffd8cc" : "#8c2323";
        ctx.fill();

        const [ox, oy] = offsets[v.vil_lgd] ?? [10, 4];
        const tag = `${ev.locality.village_as_reported} (${ev.counts.reported_cases})`;
        const tw = ctx.measureText(tag).width + 6;
        ctx.fillStyle = dark ? "rgba(16, 22, 19, 0.8)" : "rgba(251, 250, 246, 0.88)";
        ctx.fillRect(x + ox - 3, y + oy - 10, tw, 13);
        ctx.fillStyle = dark ? "#f5f4ef" : "#141d18";
        ctx.fillText(tag, x + ox, y + oy);
      }
    }

    // 9. Crisp Reference Taluka Labels (all 16 in Story Step 0; 8 key anchors in Hero!)
    if (mode === "hero" || (mode === "story" && step === 0)) {
      ctx.font =
        mode === "hero"
          ? '600 9px "IBM Plex Mono", ui-monospace, monospace'
          : '600 8.5px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = "center";
      for (const feat of NANDED_TALUKA_FEATURES) {
        const p = feat.properties;
        if (mode === "hero" && !HERO_REF_TALUKAS.has(p.subdistrict_lgd_code)) continue;
        const [lx, ly] = project(p.label_lon, p.label_lat);
        const dx = mode === "hero" && p.subdistrict_lgd_code === "4096" ? -10 : 0;
        const label = (lang === "en" ? p.name_en.replace(" (Khairgaon)", "") : p.name_mr).toUpperCase();
        // Faint paper halo so labels stay effortlessly readable over dense Anganwadi clouds
        ctx.lineWidth = 3;
        ctx.strokeStyle = dark ? "rgba(18, 26, 22, 0.85)" : "rgba(250, 248, 242, 0.88)";
        ctx.strokeText(label, lx + dx, ly + 3);
        ctx.fillStyle =
          mode === "story" && p.subdistrict_lgd_code === "4100"
            ? dark
              ? "#ffcab4"
              : "#8d2f18"
            : dark
              ? "rgba(232, 238, 234, 0.88)"
              : "rgba(20, 34, 26, 0.82)";
        ctx.fillText(label, lx + dx, ly + 3);
      }
      ctx.textAlign = "left";
    }

    // 10. Hero Cartographic Scale Bar (20 km) & North Tick
    if (mode === "hero" && w > 260) {
      const barPx = Math.round(pxPerKm * 20);
      const bx = 14;
      const by = h - 18;
      ctx.strokeStyle = dark ? "rgba(220, 230, 224, 0.65)" : "rgba(20, 34, 26, 0.62)";
      ctx.fillStyle = dark ? "rgba(220, 230, 224, 0.72)" : "rgba(20, 34, 26, 0.68)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx, by - 4);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + barPx, by);
      ctx.lineTo(bx + barPx, by - 4);
      ctx.stroke();
      ctx.font = '600 9px "IBM Plex Mono", ui-monospace, monospace';
      ctx.fillText("0", bx - 1, by - 7);
      ctx.fillText("20 km", bx + barPx - 14, by - 7);

      // North arrow top-right
      const nx = w - 24;
      const ny = 24;
      ctx.beginPath();
      ctx.moveTo(nx, ny - 10);
      ctx.lineTo(nx, ny + 10);
      ctx.moveTo(nx - 4, ny - 4);
      ctx.lineTo(nx, ny - 10);
      ctx.lineTo(nx + 4, ny - 4);
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillText("N", nx, ny + 20);
      ctx.textAlign = "left";
    }
  }, [size, anganwadis, dark, mode, step, hoveredTalukaCode, activeBbox, repairedFacilities, joinedEvents, sortedFacilities, lang]);

  const handlePointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (mode !== "hero") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const { project, unproject } = makeProjector(size.w, size.h, activeBbox);

    let nearest: { f: FacilityRecord; d: number } | null = null;
    for (const f of sortedFacilities) {
      const [x, y] = project(f.lon, f.lat);
      const d = Math.hypot(x - mx, y - my);
      const thresh = f.category === "subcentre" ? 6 : 9;
      if (d <= thresh && (!nearest || d < nearest.d)) {
        nearest = { f, d };
      }
    }
    if (nearest) {
      setHoveredTalukaCode(nearest.f.subdt_lgd);
      setHover({
        x: mx,
        y: my,
        title: nearest.f.name,
        subtitle: `${CATEGORY_LABELS[nearest.f.category][lang]} · ${nearest.f.spatial_taluka ?? "Nanded"}`,
        accent: CATEGORY_COLORS[nearest.f.category],
      });
      return;
    }

    const [lon, lat] = unproject(mx, my);
    for (const feat of NANDED_TALUKA_FEATURES) {
      if (pointInGeometry(lon, lat, feat.geometry)) {
        const code = feat.properties.subdistrict_lgd_code;
        setHoveredTalukaCode(code);
        const facCount = NANDED_FACILITIES.filter((f) => f.subdt_lgd === code).length;
        const awcCount =
          ANGANWADI_DOC.talukas.find((t) => t.subdt_lgd === code)?.anganwadi_count ?? 0;
        setHover({
          x: mx,
          y: my,
          title: lang === "en" ? `${feat.properties.name_en} taluka` : `${feat.properties.name_mr} तालुका`,
          subtitle: `${facCount} facilities · ${awcCount.toLocaleString("en-IN")} Anganwadis · click to open`,
          accent: dark ? "#72cc9b" : "#16593a",
        });
        return;
      }
    }

    setHoveredTalukaCode(null);
    setHover(null);
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (mode !== "hero") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const { project, unproject } = makeProjector(size.w, size.h, activeBbox);

    for (const f of sortedFacilities) {
      const [x, y] = project(f.lon, f.lat);
      if (Math.hypot(x - mx, y - my) <= (f.category === "subcentre" ? 6 : 9)) {
        onSelectFacility?.(f.id);
        return;
      }
    }
    const [lon, lat] = unproject(mx, my);
    for (const feat of NANDED_TALUKA_FEATURES) {
      if (pointInGeometry(lon, lat, feat.geometry)) {
        onSelectTaluka?.(feat.properties.name_en);
        return;
      }
    }
  };

  return (
    <div ref={wrapRef} className={mode === "hero" ? "dpc-wrap dpc-hero" : "dpc-wrap dpc-story"}>
      <canvas
        ref={canvasRef}
        className="dpc-canvas"
        onMouseMove={handlePointerMove}
        onMouseLeave={() => {
          setHover(null);
          setHoveredTalukaCode(null);
        }}
        onClick={handleClick}
        role="img"
        aria-label="Nanded district map drawn strictly from verified healthcare facility and Anganwadi coordinates"
      />
      {mode === "hero" && hover && (
        <div
          className="dpc-tip"
          style={{
            left: Math.min(Math.max(hover.x + 14, 12), size.w - 235),
            top: Math.max(hover.y - 54, 10),
          }}
        >
          <i style={{ background: hover.accent }} />
          <div>
            <strong>{hover.title}</strong>
            <span>{hover.subtitle}</span>
          </div>
        </div>
      )}
    </div>
  );
}
