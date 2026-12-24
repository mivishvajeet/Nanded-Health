import { useMemo } from "react";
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

// Equirectangular projection centered on Nanded district (~19.08° N)
const VIEW_W = 860;
const VIEW_H = 560;
const LON_MIN = 76.82;
const LON_MAX = 78.42;
const LAT_MIN = 18.24;
const LAT_MAX = 19.96;
const COS_LAT = Math.cos((19.08 * Math.PI) / 180);
const DATA_W = (LON_MAX - LON_MIN) * COS_LAT;
const DATA_H = LAT_MAX - LAT_MIN;
const SCALE = Math.min((VIEW_W - 64) / DATA_W, (VIEW_H - 64) / DATA_H);
const PAD_X = (VIEW_W - DATA_W * SCALE) / 2;
const PAD_Y = (VIEW_H - DATA_H * SCALE) / 2;

function proj(lon: number, lat: number): [number, number] {
  const x = PAD_X + (lon - LON_MIN) * COS_LAT * SCALE;
  const y = PAD_Y + (LAT_MAX - lat) * SCALE;
  return [x, y];
}

function geomToPath(geom: GeoJSON.Polygon | GeoJSON.MultiPolygon): string {
  const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  const parts: string[] = [];
  for (const poly of polys) {
    for (const ring of poly) {
      if (!ring.length) continue;
      ring.forEach((pt, idx) => {
        const [x, y] = proj(pt[0], pt[1]);
        parts.push(`${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
      });
      parts.push("Z");
    }
  }
  return parts.join(" ");
}

function arcPath(from: [number, number], to: [number, number]): string {
  const [x1, y1] = proj(from[0], from[1]);
  const [x2, y2] = proj(to[0], to[1]);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  const bend = Math.min(dist * 0.28, 70);
  const cx = (x1 + x2) / 2 - (dy / dist) * bend;
  const cy = (y1 + y2) / 2 + (dx / dist) * bend;
  return `M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
}

// Compute 20 km scale bar length in SVG units (1 deg lon ≈ 111.32 * cos(lat) km)
const KM_20_PX = (20 / (111.32 * COS_LAT)) * COS_LAT * SCALE;

export function StoryMap({
  theme,
  pins,
  arcs = [],
  selectedPinId,
  onSelectPin,
  highlightTalukaCode,
  badgeText,
}: StoryMapProps) {
  const dark = theme === "dark";

  const palette = dark
    ? {
        bg: "#131c18",
        grid: "rgba(182, 214, 196, 0.08)",
        gridText: "#7f998c",
        talukaFill: "#1b2822",
        talukaHi: "#284b3c",
        talukaStroke: "rgba(154, 194, 173, 0.28)",
        districtStroke: "#8ec5a8",
        talukaLabel: "rgba(211, 228, 219, 0.48)",
        pillBg: "#17231e",
        pillStroke: "rgba(190, 220, 202, 0.3)",
        pillText: "#ecf3ef",
        pillActiveBg: "#f2efe7",
        pillActiveText: "#16241d",
        badgeBg: "rgba(19, 28, 24, 0.9)",
        badgeText: "#d7e6dd",
        badgeBorder: "rgba(154, 194, 173, 0.25)",
      }
    : {
        bg: "#f4f1e8",
        grid: "rgba(29, 77, 58, 0.09)",
        gridText: "#6a756f",
        talukaFill: "#ece8dc",
        talukaHi: "#cde0d5",
        talukaStroke: "rgba(29, 77, 58, 0.28)",
        districtStroke: "#153326",
        talukaLabel: "rgba(29, 53, 42, 0.52)",
        pillBg: "#fdfcf8",
        pillStroke: "rgba(21, 51, 38, 0.24)",
        pillText: "#182820",
        pillActiveBg: "#153326",
        pillActiveText: "#ffffff",
        badgeBg: "rgba(253, 252, 248, 0.94)",
        badgeText: "#1a3328",
        badgeBorder: "rgba(21, 51, 38, 0.16)",
      };

  const districtPath = useMemo(() => {
    const feat = nandedDistrictGeoJson.features[0];
    return feat ? geomToPath(feat.geometry) : "";
  }, []);

  const talukaPaths = useMemo(
    () =>
      nandedTalukasGeoJson.features.map((f) => ({
        code: f.properties.subdistrict_lgd_code,
        name: f.properties.name_en.replace(" (Khairgaon)", ""),
        path: geomToPath(f.geometry),
        labelPt: proj(f.properties.label_lon, f.properties.label_lat),
      })),
    []
  );

  // Stagger label offsets gently to prevent overlapping labels inside Nanded city
  const positionedPins = useMemo(() => {
    const placed: { x: number; y: number }[] = [];
    return pins.map((p) => {
      const [px, py] = proj(p.lon, p.lat);
      let ox = 10;
      let oy = -6;
      const closeCount = placed.filter((q) => Math.hypot(q.x - px, q.y - py) < 26).length;
      if (closeCount === 1) {
        ox = 10;
        oy = 16;
      } else if (closeCount === 2) {
        ox = -10;
        oy = -18;
      } else if (closeCount >= 3) {
        ox = -10;
        oy = 20 + (closeCount - 3) * 14;
      }
      // Keep labels inside horizontal bounds
      const flipLeft = px > VIEW_W - 190 || ox < 0;
      placed.push({ x: px, y: py });
      return { ...p, px, py, ox: flipLeft ? -10 : 10, oy, anchor: flipLeft ? "end" : "start" as const };
    });
  }, [pins]);

  return (
    <div
      className="story-map-wrap"
      style={{
        background: palette.bg,
        border: `1px solid ${palette.badgeBorder}`,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {badgeText && (
        <div
          className="story-map-label"
          style={{
            background: palette.badgeBg,
            color: palette.badgeText,
            border: `1px solid ${palette.badgeBorder}`,
            zIndex: 2,
          }}
        >
          {badgeText}
        </div>
      )}

      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        role="img"
        aria-label={badgeText ?? "Nanded district interactive vector map"}
        style={{ width: "100%", height: "100%", display: "block", minHeight: 380 }}
      >
        {/* Subtle Lat/Lon Graticule */}
        {[18.5, 19.0, 19.5].map((lat) => {
          const [, y] = proj(LON_MIN, lat);
          return (
            <g key={`lat-${lat}`}>
              <line x1={0} y1={y} x2={VIEW_W} y2={y} stroke={palette.grid} strokeDasharray="3 5" />
              <text x={10} y={y - 4} fontSize="9.5" fill={palette.gridText} fontFamily="IBM Plex Mono, monospace">
                {lat.toFixed(1)}°N
              </text>
            </g>
          );
        })}
        {[77.0, 77.5, 78.0].map((lon) => {
          const [x] = proj(lon, LAT_MIN);
          return (
            <g key={`lon-${lon}`}>
              <line x1={x} y1={0} x2={x} y2={VIEW_H} stroke={palette.grid} strokeDasharray="3 5" />
              <text x={x + 4} y={VIEW_H - 10} fontSize="9.5" fill={palette.gridText} fontFamily="IBM Plex Mono, monospace">
                {lon.toFixed(1)}°E
              </text>
            </g>
          );
        })}

        {/* 16 LGD Taluka Polygons */}
        {talukaPaths.map((t) => {
          const isHi = highlightTalukaCode === t.code;
          return (
            <g key={t.code}>
              <path
                d={t.path}
                fill={isHi ? palette.talukaHi : palette.talukaFill}
                stroke={palette.talukaStroke}
                strokeWidth={isHi ? 1.6 : 0.9}
              />
              <text
                x={t.labelPt[0]}
                y={t.labelPt[1]}
                textAnchor="middle"
                fontSize={isHi ? 10.5 : 8.8}
                fontWeight={isHi ? 700 : 500}
                fill={isHi ? palette.districtStroke : palette.talukaLabel}
                style={{ pointerEvents: "none", letterSpacing: "0.03em" }}
              >
                {t.name.toUpperCase()}
              </text>
            </g>
          );
        })}

        {/* District Outer Outline */}
        <path d={districtPath} fill="none" stroke={palette.districtStroke} strokeWidth={2} />

        {/* Vector Repair Arcs (broken → verified) */}
        {arcs.map((a) => {
          const isSel = a.id === selectedPinId;
          const [fx, fy] = proj(a.from[0], a.from[1]);
          const [tx, ty] = proj(a.to[0], a.to[1]);
          const stroke = a.color ?? (isSel ? "#b84a2d" : "#6c8578");
          return (
            <g key={`arc-${a.id}`} opacity={isSel ? 1 : 0.55}>
              <path
                d={arcPath(a.from, a.to)}
                fill="none"
                stroke={stroke}
                strokeWidth={isSel ? 2.6 : 1.5}
                strokeDasharray="6 4"
                strokeLinecap="round"
              />
              <circle cx={fx} cy={fy} r={isSel ? 4.5 : 3} fill={palette.bg} stroke={stroke} strokeWidth={2} />
              <circle cx={tx} cy={ty} r={isSel ? 3.5 : 2.2} fill={stroke} />
            </g>
          );
        })}

        {/* Clickable Facility / Village Pins */}
        {positionedPins.map((p) => {
          const isActive = p.id === selectedPinId;
          const labelW = Math.max(66, p.label.length * 6.3 + 18);
          const lx = p.anchor === "end" ? p.px + p.ox - labelW : p.px + p.ox;
          const ly = p.py + p.oy - 10;
          return (
            <g
              key={p.id}
              onClick={() => onSelectPin?.(p.id)}
              style={{ cursor: onSelectPin ? "pointer" : "default", opacity: p.muted && !isActive ? 0.65 : 1 }}
            >
              {isActive && (
                <circle cx={p.px} cy={p.py} r={12} fill={p.color} fillOpacity={0.22} />
              )}
              <circle
                cx={p.px}
                cy={p.py}
                r={isActive ? 6.5 : 5}
                fill={p.color}
                stroke="#ffffff"
                strokeWidth={isActive ? 2.4 : 1.8}
              />
              <line
                x1={p.px}
                y1={p.py}
                x2={p.anchor === "end" ? lx + labelW : lx}
                y2={ly + 10}
                stroke={palette.pillStroke}
                strokeWidth={1}
              />
              <rect
                x={lx}
                y={ly}
                width={labelW}
                height={20}
                rx={10}
                fill={isActive ? palette.pillActiveBg : palette.pillBg}
                stroke={isActive ? p.color : palette.pillStroke}
                strokeWidth={isActive ? 1.5 : 1}
              />
              <text
                x={lx + labelW / 2}
                y={ly + 13.5}
                textAnchor="middle"
                fontSize="10"
                fontWeight={isActive ? 700 : 600}
                fill={isActive ? palette.pillActiveText : palette.pillText}
              >
                {p.label}
              </text>
            </g>
          );
        })}

        {/* Scale Bar + North Arrow */}
        <g transform={`translate(${VIEW_W - 118}, ${VIEW_H - 36})`}>
          <line x1={0} y1={12} x2={KM_20_PX} y2={12} stroke={palette.districtStroke} strokeWidth={2} />
          <line x1={0} y1={7} x2={0} y2={17} stroke={palette.districtStroke} strokeWidth={1.6} />
          <line x1={KM_20_PX} y1={7} x2={KM_20_PX} y2={17} stroke={palette.districtStroke} strokeWidth={1.6} />
          <text x={KM_20_PX / 2} y={5} textAnchor="middle" fontSize="9.5" fill={palette.gridText} fontFamily="IBM Plex Mono, monospace">
            20 km
          </text>
        </g>
        <g transform={`translate(${VIEW_W - 36}, 40)`}>
          <circle cx={0} cy={0} r={14} fill={palette.badgeBg} stroke={palette.badgeBorder} />
          <polygon points="0,-9 4,3 0,0 -4,3" fill={palette.districtStroke} />
          <text x={0} y={10.5} textAnchor="middle" fontSize="7" fontWeight="700" fill={palette.gridText} fontFamily="IBM Plex Mono, monospace">
            N
          </text>
        </g>
      </svg>
    </div>
  );
}
