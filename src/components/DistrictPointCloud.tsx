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
  const polys = getRings(geom);
  for (const poly of polys) {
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

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function facRadius(cat: FacilityRecord["category"], isStory: boolean): number {
  const base =
    cat === "medical_college" || cat === "district_hospital" || cat === "women_hospital"
      ? 5.6
      : cat === "sdh" || cat === "chc_rh" || cat === "blood_bank"
        ? 4.4
        : cat === "phc" || cat === "urban_centre"
          ? 3.2
          : cat === "subcentre"
            ? 2.0
            : 2.3;
  return isStory ? base * 1.1 : base;
}

function facDotColor(cat: FacilityRecord["category"], dark: boolean): string {
  if (cat === "medical_college" || cat === "district_hospital" || cat === "women_hospital") {
    return dark ? "#f07c64" : "#a83226";
  }
  if (cat === "sdh" || cat === "chc_rh") {
    return dark ? "#5fc1be" : "#186464";
  }
  if (cat === "blood_bank") {
    return dark ? "#e589b1" : "#7a1f47";
  }
  if (cat === "phc" || cat === "urban_centre") {
    return dark ? "#76c99c" : "#1b593c";
  }
  if (cat === "subcentre") {
    return dark ? "#4d8a6c" : "#447a5c";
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
  const [size, setSize] = useState({ w: 620, h: 520 });
  const [reveal, setReveal] = useState(() => (prefersReducedMotion() ? 1 : 0));
  const [hover, setHover] = useState<HoverTip | null>(null);
  const [hoveredTalukaCode, setHoveredTalukaCode] = useState<string | null>(null);

  const dark = theme === "dark";

  // Exact WGS84 bounding box for district vs repair arcs (captures Hingoli/border broken pins cleanly!)
  const districtBbox = useMemo(() => {
    const b = NANDED_DISTRICT_FEATURE.properties.bbox;
    return { minLon: b[0], minLat: b[1], maxLon: b[2], maxLat: b[3] };
  }, []);

  const repairedFacilities = useMemo(
    () => NANDED_FACILITIES.filter((f) => f.repaired && f.nin_orig_coord_flagged),
    []
  );

  // Use a slightly expanded bbox in Story Step 2 so real repair arcs are legible without shrinking Nanded to a speck
  const repairBbox = useMemo(() => {
    let minLon = districtBbox.minLon;
    let minLat = districtBbox.minLat;
    let maxLon = districtBbox.maxLon;
    let maxLat = districtBbox.maxLat;
    for (const f of repairedFacilities) {
      const [ox, oy] = f.nin_orig_coord_flagged!;
      // Clamp outliers only for viewport framing while preserving true arrow direction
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

  // Compute village-joined IDSP outbreak centroids (all 8 real LGD-joined villages!)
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

  // Track container dimensions responsively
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

  // One-shot progressive paint-in on mount (never loops!)
  useEffect(() => {
    if (prefersReducedMotion()) {
      setReveal(1);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = mode === "hero" ? 1350 : 650;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setReveal(eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, step]);

  // Helper projection function (equirectangular corrected for Nanded latitude ~19.15°)
  const makeProjector = (w: number, h: number, bbox: typeof districtBbox) => {
    const pad = mode === "hero" ? 24 : 52;
    const cosLat = Math.cos((19.15 * Math.PI) / 180);
    const spanX = (bbox.maxLon - bbox.minLon) * cosLat;
    const spanY = bbox.maxLat - bbox.minLat;
    const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
    const offsetX = (w - spanX * scale) / 2;
    const offsetY = (h - spanY * scale) / 2;
    const project = (lon: number, lat: number): [number, number] => [
      offsetX + (lon - bbox.minLon) * cosLat * scale,
      offsetY + (bbox.maxLat - lat) * scale,
    ];
    const unproject = (x: number, y: number): [number, number] => [
      bbox.minLon + (x - offsetX) / (cosLat * scale),
      bbox.maxLat - (y - offsetY) / scale,
    ];
    return { project, unproject, scale };
  };

  // Main HiDPI Canvas Draw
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

    const { project } = makeProjector(w, h, activeBbox);

    const strokePoly = (geom: BoundaryGeometry) => {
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

    // 1. Subtle Taluka Polygons
    for (const feat of NANDED_TALUKA_FEATURES) {
      const code = feat.properties.subdistrict_lgd_code;
      const isHovered = hoveredTalukaCode === code;
      const isNandedHub = code === "4100";
      strokePoly(feat.geometry);

      if (mode === "story" && step === 0) {
        ctx.fillStyle = isNandedHub
          ? dark
            ? "rgba(214, 118, 86, 0.36)"
            : "rgba(180, 69, 39, 0.24)"
          : dark
            ? "rgba(77, 138, 108, 0.16)"
            : "rgba(27, 77, 56, 0.08)";
        ctx.fill("evenodd");
      } else if (isHovered) {
        ctx.fillStyle = dark ? "rgba(118, 201, 156, 0.18)" : "rgba(27, 77, 56, 0.1)";
        ctx.fill("evenodd");
      } else if (mode === "hero") {
        ctx.fillStyle = dark ? "rgba(28, 42, 35, 0.45)" : "rgba(255, 255, 255, 0.45)";
        ctx.fill("evenodd");
      } else {
        ctx.fillStyle = dark ? "rgba(26, 37, 31, 0.55)" : "rgba(251, 250, 246, 0.72)";
        ctx.fill("evenodd");
      }

      ctx.strokeStyle =
        isHovered
          ? dark
            ? "rgba(139, 210, 174, 0.85)"
            : "rgba(27, 77, 56, 0.72)"
          : dark
            ? "rgba(130, 150, 138, 0.24)"
            : "rgba(20, 30, 24, 0.14)";
      ctx.lineWidth = isHovered ? 1.5 : 0.85;
      ctx.stroke();
    }

    // 2. Crisp Outer District Boundary
    strokePoly(NANDED_DISTRICT_FEATURE.geometry);
    ctx.strokeStyle = dark ? "rgba(220, 232, 224, 0.45)" : "rgba(20, 29, 24, 0.42)";
    ctx.lineWidth = mode === "hero" ? 1.25 : 1.4;
    ctx.stroke();

    // 3. Anganwadi Point Cloud (4,121 real verified ICDS points)
    const showAwc = mode === "hero" || (mode === "story" && step === 1);
    if (showAwc && anganwadis) {
      const feats = anganwadis.features;
      const limit = Math.floor(feats.length * Math.min(reveal * 1.15, 1));
      ctx.fillStyle = dark ? "rgba(230, 165, 86, 0.48)" : "rgba(196, 122, 31, 0.42)";
      const r = mode === "hero" ? 1.18 : 1.35;
      for (let i = 0; i < limit; i++) {
        const coords = feats[i].geometry.coordinates;
        const [x, y] = project(coords[0], coords[1]);
        ctx.fillRect(x - r * 0.5, y - r * 0.5, r, r);
      }
    }

    // 4. Healthcare Facilities (505 real verified markers)
    const showFacs = mode === "hero" || (mode === "story" && (step === 1 || step === 3));
    if (showFacs) {
      const sorted = [...NANDED_FACILITIES].sort((a, b) => {
        const rank = (c: FacilityRecord["category"]) =>
          c === "subcentre" ? 0 : c === "directory_hospital" ? 1 : c === "phc" || c === "urban_centre" ? 2 : 3;
        return rank(a.category) - rank(b.category);
      });
      const limit = Math.floor(sorted.length * Math.min(reveal * 1.25, 1));
      const dim = mode === "story" && step === 3;
      ctx.globalAlpha = dim ? 0.25 : 1;
      for (let i = 0; i < limit; i++) {
        const f = sorted[i];
        const [x, y] = project(f.lon, f.lat);
        const r = facRadius(f.category, mode === "story");
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = facDotColor(f.category, dark);
        ctx.fill();
        if (r >= 3.2 && !dim) {
          ctx.strokeStyle = dark ? "#101713" : "#fbfaf6";
          ctx.lineWidth = 0.95;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    // 5. Story Step 2: 112 Real Coordinate-Repair Vector Arcs
    if (mode === "story" && step === 2) {
      ctx.save();
      ctx.setLineDash([4, 3]);
      for (const f of repairedFacilities) {
        const [ox, oy] = f.nin_orig_coord_flagged!;
        const [sx, sy] = project(ox, oy);
        const [ex, ey] = project(f.lon, f.lat);
        const px = sx + (ex - sx) * reveal;
        const py = sy + (ey - sy) * reveal;

        // Draw subtle dashed vector from raw faulty point to verified location
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(px, py);
        const isMajor = f.category !== "subcentre";
        ctx.strokeStyle = isMajor
          ? dark
            ? "rgba(240, 124, 100, 0.85)"
            : "rgba(180, 69, 39, 0.72)"
          : dark
            ? "rgba(240, 124, 100, 0.34)"
            : "rgba(180, 69, 39, 0.28)";
        ctx.lineWidth = isMajor ? 1.55 : 0.8;
        ctx.stroke();

        // Origin raw broken dot
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(sx, sy, isMajor ? 3.2 : 1.7, 0, Math.PI * 2);
        ctx.fillStyle = dark ? "#f07c64" : "#b44527";
        ctx.fill();

        // Verified destination dot
        ctx.beginPath();
        ctx.arc(ex, ey, isMajor ? 4.1 : 2.1, 0, Math.PI * 2);
        ctx.fillStyle = dark ? "#76c99c" : "#1b4d38";
        ctx.fill();
        ctx.setLineDash([4, 3]);
      }
      ctx.restore();

      // Callout labels for the two textbook repairs
      const callouts = ["NIN-41860", "NIN-20673"];
      ctx.font = '600 10.5px "IBM Plex Mono", ui-monospace, monospace';
      for (const id of callouts) {
        const f = repairedFacilities.find((r) => r.id === id);
        if (!f) continue;
        const [ex, ey] = project(f.lon, f.lat);
        const tag = id === "NIN-41860" ? "PHC Moghali (repaired)" : "RH Umari (OSM)";
        ctx.fillStyle = dark ? "rgba(15, 22, 18, 0.88)" : "rgba(251, 250, 246, 0.94)";
        const tw = ctx.measureText(tag).width + 10;
        ctx.fillRect(ex + 8, ey - 10, tw, 18);
        ctx.strokeStyle = dark ? "rgba(139, 210, 174, 0.5)" : "rgba(27, 77, 56, 0.45)";
        ctx.lineWidth = 1;
        ctx.strokeRect(ex + 8, ey - 10, tw, 18);
        ctx.fillStyle = dark ? "#eef2ee" : "#141d18";
        ctx.fillText(tag, ex + 13, ey + 2.5);
      }
    }

    // 6. Story Step 3: 8 Village-Joined IDSP Outbreak Bulletins
    if (mode === "story" && step === 3) {
      ctx.font = '600 10px "IBM Plex Mono", ui-monospace, monospace';
      const labelOffsets: Record<string, [number, number]> = {
        "544745": [-86, 18],
        "544731": [10, 12],
        "544884": [10, -4],
        "544338": [-56, -12],
        "544324": [10, -4],
        "544954": [10, 12],
        "544560": [10, -4],
        "545418": [-66, 16],
      };
      for (const { ev, v } of joinedEvents) {
        const [x, y] = project(v.lon, v.lat);
        const r = Math.max(6, Math.sqrt(ev.counts.reported_cases) * 2.2) * reveal;

        // Translucent proportional ring
        ctx.beginPath();
        ctx.arc(x, y, r + 4, 0, Math.PI * 2);
        ctx.fillStyle = dark ? "rgba(229, 111, 82, 0.28)" : "rgba(180, 69, 39, 0.2)";
        ctx.fill();
        ctx.strokeStyle = dark ? "#f07c64" : "#a83226";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Crisp center dot
        ctx.beginPath();
        ctx.arc(x, y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = dark ? "#ffd8cc" : "#8c2323";
        ctx.fill();

        const [ox, oy] = labelOffsets[v.vil_lgd] ?? [10, 4];
        const tag = `${ev.locality.village_as_reported} (${ev.counts.reported_cases})`;
        ctx.fillStyle = dark ? "#f3f4ef" : "#141d18";
        ctx.fillText(tag, x + ox, y + oy);
      }
    }

    // 7. Taluka Labels in Story Step 0
    if (mode === "story" && step === 0) {
      ctx.font = '600 10px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = "center";
      for (const feat of NANDED_TALUKA_FEATURES) {
        const p = feat.properties;
        const [lx, ly] = project(p.label_lon, p.label_lat);
        const txt = (lang === "en" ? p.name_en.replace(" (Khairgaon)", "") : p.name_mr).toUpperCase();
        ctx.fillStyle =
          p.subdistrict_lgd_code === "4100"
            ? dark
              ? "#ffcab4"
              : "#8d2f18"
            : dark
              ? "rgba(226, 234, 229, 0.78)"
              : "rgba(20, 34, 26, 0.74)";
        ctx.fillText(txt, lx, ly + 3);
      }
      ctx.textAlign = "left";
    }
  }, [size, anganwadis, reveal, dark, mode, step, hoveredTalukaCode, activeBbox, repairedFacilities, joinedEvents, lang]);

  // Pointer hit-test (only in hero mode for crisp hover tooltips & click-to-open map)
  const handlePointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (mode !== "hero") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const { project, unproject } = makeProjector(size.w, size.h, activeBbox);

    // 1. Check nearby major/PHC facility dot first
    let nearest: { f: FacilityRecord; d: number } | null = null;
    for (const f of NANDED_FACILITIES) {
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

    // 2. Otherwise check taluka polygon containment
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
          accent: dark ? "#76c99c" : "#1b4d38",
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

    for (const f of NANDED_FACILITIES) {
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
            left: Math.min(Math.max(hover.x + 14, 12), size.w - 230),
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
