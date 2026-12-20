import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, MapPin, Pause, Play } from "lucide-react";
import { CENSUS_2011_DOC, getTalukaCensus2011 } from "../lib/analytics";
import { ANGANWADI_DOC, getAnganwadisForTaluka } from "../lib/anganwadis";
import { FACILITIES_DOC, getFacilityById } from "../lib/facilities";
import { NANDED_TALUKA_FEATURES } from "../lib/geography";
import { NFHS_INDICATORS } from "../lib/indicators";
import type { BoundaryGeometry, Lang } from "../types/atlas";

interface CaseStudySectionProps {
  lang: Lang;
  onJumpTaluka: (nameEn: string) => void;
  onJumpFacility: (id: string) => void;
  onJumpElegaon: () => void;
  onShowAnganwadis: () => void;
}

const VB_W = 520;
const VB_H = 540;
const MIN_LON = 76.92;
const MAX_LON = 78.42;
const MIN_LAT = 18.23;
const MAX_LAT = 19.97;
const COS_LAT = Math.cos((19.1 * Math.PI) / 180);

function project(lon: number, lat: number): [number, number] {
  const spanX = (MAX_LON - MIN_LON) * COS_LAT;
  const spanY = MAX_LAT - MIN_LAT;
  const scale = Math.min((VB_W - 44) / spanX, (VB_H - 44) / spanY);
  const offX = (VB_W - spanX * scale) / 2;
  const offY = (VB_H - spanY * scale) / 2;
  return [
    Math.round((offX + (lon - MIN_LON) * COS_LAT * scale) * 10) / 10,
    Math.round((offY + (MAX_LAT - lat) * scale) * 10) / 10,
  ];
}

function geomToPath(geom: BoundaryGeometry): string {
  const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  const parts: string[] = [];
  for (const poly of polys) {
    for (const ring of poly) {
      ring.forEach(([lon, lat], idx) => {
        const [x, y] = project(lon, lat);
        parts.push(`${idx === 0 ? "M" : "L"}${x},${y}`);
      });
      parts.push("Z");
    }
  }
  return parts.join(" ");
}

function makeArcPath(ox: number, oy: number, tx: number, ty: number): string {
  const mx = (ox + tx) / 2;
  const my = (oy + ty) / 2 - Math.hypot(tx - ox, ty - oy) * 0.25;
  return `M${ox},${oy} Q${mx.toFixed(1)},${my.toFixed(1)} ${tx},${ty}`;
}

// Verified key cross-repaired facilities for Chapter 3 animation
const FEATURED_REPAIRS = ["NIN-41860", "NIN-42443", "NIN-168254", "NIN-94402"] as const;

// Verified Elegaon homonyms for Chapter 5 disambiguation animation (centroids from LGD village register)
const ELEGAON_HOMONYMS = [
  { lgd: "544664", label: "Elegaon · Ardhapur", lon: 77.386, lat: 19.245, keep: false },
  { lgd: "544967", label: "Elegaon · Dharmabad", lon: 77.905, lat: 18.882, keep: false },
  { lgd: "544884", label: "Ilegaon Patti Bhokar (MATCH)", lon: 77.7127, lat: 19.1095, keep: true },
];

const chapters = {
  en: [
    {
      id: "geo",
      num: "01",
      title: "One district, two very different worlds",
      body: `Nanded holds ${CENSUS_2011_DOC.district_total.toLocaleString("en-IN")} residents across 16 talukas and 1,588 revenue villages. Yet 80.9% of Nanded taluka lives in cities — while Mahur, Himayatnagar, Ardhapur, and Naigaon are 100% rural. Health policy cannot treat them as one average.`,
      stat: "80.9% vs 0%",
      statLabel: "urban share (Nanded vs 4 rural talukas)",
      cta: "Open Nanded taluka on map",
    },
    {
      id: "network",
      num: "02",
      title: "The hidden frontline: 503 clinics + 4,121 Anganwadis",
      body: `Beyond hospitals and PHCs, ${ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")} verified ICDS Anganwadi centres carry everyday nutrition and maternal outreach — led by Nanded (522), tribal Kinwat (454), and Mukhed (417). Before this atlas, those two networks lived in separate government silos.`,
      stat: "4,121",
      statLabel: "verified Anganwadis across 1,066 villages",
      cta: "Show Anganwadis on live map",
    },
    {
      id: "repair",
      num: "03",
      title: "How broken government pins hid entire talukas",
      body: `When we checked raw NIN 2025 coordinates against LGD polygons, Hadgaon showed only 2 pins and Bhokar just 1. PHC Moghali was dropped inside Hingoli; NDMC clinics in Nanded city sat on a Loha placeholder. Cross-checking Bharatmaps & LivingAtlas let us repair ${FACILITIES_DOC.cross_repaired_count} pins — while keeping ${FACILITIES_DOC.flagged_unmapped_count} uncertain rows quarantined.`,
      stat: "110 fixed",
      statLabel: "90 still quarantined — never guessed",
      cta: "Watch PHC Moghali fix on map",
    },
    {
      id: "paradox",
      num: "04",
      title: "The mother & child paradox (NFHS-5)",
      body: "Two opposite stories happened at the exact same time between 2015–16 and 2019–21. Full child vaccination jumped +24.6 pts and public hospital births surged +16.0 pts. Yet 4+ pregnancy check-ups fell −17.0 pts, and anaemia among young children climbed +22.5 pts to 76.1% — nearly 8 out of every 10 kids.",
      stat: "76% vs 54%",
      statLabel: "child anaemia (worse) vs 4+ ANC (dropped)",
      cta: "Jump to full report card",
    },
    {
      id: "outbreak",
      num: "05",
      title: "Precision matters: finding the right Elegaon",
      body: "IDSP Week 33 (2025) reported 10 Chikungunya cases in Elegaon, Bhokar — with 6 of 6 serum samples positive. Nanded has three similar village names across Ardhapur, Dharmabad, and Bhokar. Matching Gram Panchayat records locks onto Ilegaon Patti Bhokar (LGD 544884), right beside repaired PHC Moghali — and never counts 6 lab tests as extra cases.",
      stat: "10 cases ≠ +6",
      statLabel: "6 positive samples are lab tests, not extra cases",
      cta: "Inspect Elegaon outbreak",
    },
  ],
  mr: [
    {
      id: "geo",
      num: "01",
      title: "एक जिल्हा, दोन वेगळी जगं",
      body: `नांदेडमध्ये १६ तालुक्यांत आणि १,५८८ गावांत ${CENSUS_2011_DOC.district_total.toLocaleString("en-IN")} लोक राहतात. नांदेड तालुक्यातील ८०.९% लोक शहरी आहेत — तर माहूर, हिमायतनगर, अर्धापूर आणि नायगाव १००% ग्रामीण आहेत.`,
      stat: "80.9% वि. 0%",
      statLabel: "शहरी प्रमाण (नांदेड विरुद्ध ४ ग्रामीण तालुके)",
      cta: "नांदेड तालुका नकाशावर पहा",
    },
    {
      id: "network",
      num: "02",
      title: "गावोगावची फळी: ५०३ केंद्रे + ४,१२१ अंगणवाड्या",
      body: "रुग्णालयांपलीकडे ४,१२१ पडताळलेल्या ICDS अंगणवाड्या पोषण व माता आरोग्याची काळजी घेतात — नांदेड (५२२), किनवट (४५४) व मुखेड (४१७) आघाडीवर आहेत.",
      stat: "4,121",
      statLabel: "१,०६६ गावांत जोडलेल्या अंगणवाड्या",
      cta: "नकाशावर अंगणवाड्या पहा",
    },
    {
      id: "repair",
      num: "03",
      title: "चुकीच्या शासकीय स्थानांचा पर्दाफाश व दुरुस्ती",
      body: "मूळ NIN 2025 नोंदी तपासताना PHC मोगळी हिंगोलीत तर नांदेडच्या NDMC दवाखाने लोह्यात दाखवले गेले होते. Bharatmaps व LivingAtlas मदतीने ११० स्थाने दुरुस्त केली, तर ९० अनिश्चित नोंदी बाजूला ठेवल्या.",
      stat: "110 दुरुस्त",
      statLabel: "९० नोंदी अद्याप वेगळ्या ठेवल्या",
      cta: "PHC मोगळी दुरुस्ती पहा",
    },
    {
      id: "paradox",
      num: "04",
      title: "माता व बाल आरोग्याचा विरोधाभास (NFHS-5)",
      body: "२०१५–१६ ते २०१९–२१ दरम्यान लसीकरण (+२४.६) व शासकीय रुग्णालयातील प्रसूती (+१६.०) वाढल्या; पण ४+ तपासण्या (−१७.०) घटल्या आणि लहान मुलांमधील अ‍ॅनिमिया ७६.१% पर्यंत वाढला.",
      stat: "76% वि. 54%",
      statLabel: "बाल अ‍ॅनिमिया (वाढ) वि. ४+ तपासण्या (घट)",
      cta: "संपूर्ण अहवाल पहा",
    },
    {
      id: "outbreak",
      num: "05",
      title: "अचूक जुळणी: योग्य एलगावचा शोध",
      body: "IDSP आठवडा ३३ मध्ये भोकर तालुक्यातील एलगावमध्ये १० चिकुनगुनिया प्रकरणे नोंदवली. नांदेडमध्ये ३ सारखी नावे आहेत — अचूक ग्रामपंचायत जुळणी करून इलेगाव पट्टी भोकर (LGD 544884) निवडले.",
      stat: "10 ≠ +6",
      statLabel: "६ सकारात्मक नमुने ही तपासणी आहे, अतिरिक्त प्रकरणे नाहीत",
      cta: "एलगाव उद्रेक पहा",
    },
  ],
} as const;

const PARADOX_ROWS = [
  { num: 49, labelEn: "Full vaccination (1–2 yrs)", labelMr: "पूर्ण लसीकरण", delta: 24.6, good: true },
  { num: 43, labelEn: "Public hospital births", labelMr: "शासकीय रुग्णालय प्रसूती", delta: 16.0, good: true },
  { num: 42, labelEn: "All hospital births", labelMr: "एकूण संस्थात्मक प्रसूती", delta: 10.5, good: true },
  { num: 33, labelEn: "4+ pregnancy check-ups", labelMr: "४+ गरोदरपण तपासण्या", delta: -17.0, good: false },
  { num: 84, labelEn: "Women anaemia (change)", labelMr: "महिला अ‍ॅनिमिया (बदल)", delta: 9.8, good: false },
  { num: 81, labelEn: "Child anaemia (change)", labelMr: "बाल अ‍ॅनिमिया (बदल)", delta: 22.5, good: false },
];

export function CaseStudySection({
  lang,
  onJumpTaluka,
  onJumpFacility,
  onJumpElegaon,
  onShowAnganwadis,
}: CaseStudySectionProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const stepRefs = useRef<(HTMLElement | null)[]>([]);
  const list = chapters[lang];

  const projectedTalukas = useMemo(
    () =>
      NANDED_TALUKA_FEATURES.map((f) => {
        const p = f.properties;
        const c11 = getTalukaCensus2011(p.subdistrict_lgd_code);
        const awc = getAnganwadisForTaluka(p.subdistrict_lgd_code)?.anganwadi_count ?? 0;
        const [lx, ly] = project(p.label_lon, p.label_lat);
        return {
          code: p.subdistrict_lgd_code,
          name: p.name_en,
          path: geomToPath(f.geometry),
          urbanPct: c11?.urban_pct_2011 ?? 0,
          awc,
          lx,
          ly,
        };
      }),
    []
  );

  const repairArcs = useMemo(
    () =>
      FEATURED_REPAIRS.map((id) => getFacilityById(id))
        .filter((f): f is NonNullable<typeof f> => Boolean(f && f.nin_orig_coord_flagged))
        .map((f) => {
          const [ox, oy] = project(f.nin_orig_coord_flagged![0], f.nin_orig_coord_flagged![1]);
          const [tx, ty] = project(f.lon, f.lat);
          return { id: f.id, name: f.name, ox, oy, tx, ty, path: makeArcPath(ox, oy, tx, ty) };
        }),
    []
  );

  const nfhsMap = useMemo(() => new Map(NFHS_INDICATORS.map((i) => [i.num, i])), []);

  // Scroll-spy for natural scrollytelling progression
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          const idx = Number(visible[0].target.getAttribute("data-idx"));
          if (!Number.isNaN(idx)) setActiveIdx(idx);
        }
      },
      { threshold: [0.35, 0.6], rootMargin: "-15% 0px -30% 0px" }
    );
    stepRefs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, []);

  // Optional auto-tour playback
  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % list.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [autoPlay, list.length]);

  const handleCta = (idx: number) => {
    if (idx === 0) onJumpTaluka("Nanded");
    if (idx === 1) onShowAnganwadis();
    if (idx === 2) onJumpFacility("NIN-41860");
    if (idx === 3) {
      document.getElementById("health-report-card")?.scrollIntoView({ behavior: "smooth" });
    }
    if (idx === 4) onJumpElegaon();
  };

  const active = list[activeIdx];
  const eleTarget = project(77.7127, 19.1095);

  return (
    <section id="case-study" className="case-study-band" aria-label="Nanded Healthcare Case Study">
      <div className="analytics-head">
        <div>
          <p className="eyebrow">
            {lang === "en" ? "INTERACTIVE DATA CASE STUDY · 5 CHAPTERS" : "डेटा केस स्टडी · ५ प्रकरणे"}
          </p>
          <h2>
            {lang === "en"
              ? "What 10,000+ records reveal about healthcare in Nanded"
              : "१०,०००+ नोंदींमधून नांदेडच्या आरोग्याचे वास्तव"}
          </h2>
        </div>
        <button
          type="button"
          className="auto-tour-btn"
          onClick={() => setAutoPlay((p) => !p)}
        >
          {autoPlay ? <Pause size={13} /> : <Play size={13} />}
          {autoPlay
            ? lang === "en"
              ? "Pause tour"
              : "थांबवा"
            : lang === "en"
              ? "Auto-play story"
              : "ऑटो-प्ले करा"}
        </button>
      </div>

      {/* Quick Chapter Pills */}
      <div className="story-nav-pills" role="tablist" aria-label="Case study chapters">
        {list.map((ch, idx) => (
          <button
            key={ch.id}
            type="button"
            role="tab"
            aria-selected={activeIdx === idx}
            className={activeIdx === idx ? "active" : ""}
            onClick={() => {
              setAutoPlay(false);
              setActiveIdx(idx);
            }}
          >
            <b>{ch.num}</b> {ch.id === "geo" ? (lang === "en" ? "Two worlds" : "दोन जगं") : ch.id === "network" ? (lang === "en" ? "4,121 AWCs" : "अंगणवाड्या") : ch.id === "repair" ? (lang === "en" ? "Data repair" : "दुरुस्ती") : ch.id === "paradox" ? (lang === "en" ? "NFHS-5 paradox" : "विरोधाभास") : (lang === "en" ? "Elegaon" : "एलगाव")}
          </button>
        ))}
      </div>

      <div className="scrolly-layout">
        {/* Scrollable Narrative Steps */}
        <div className="scrolly-steps">
          {list.map((ch, idx) => (
            <article
              key={ch.id}
              data-idx={idx}
              ref={(el) => {
                stepRefs.current[idx] = el;
              }}
              className={activeIdx === idx ? "scrolly-step is-active" : "scrolly-step"}
              onClick={() => {
                setAutoPlay(false);
                setActiveIdx(idx);
              }}
            >
              <span className="step-num">CHAPTER {ch.num}</span>
              <h3>{ch.title}</h3>
              <p>{ch.body}</p>
              <div className="step-foot">
                <div className="step-stat">
                  <strong>{ch.stat}</strong>
                  <small>{ch.statLabel}</small>
                </div>
                <button
                  type="button"
                  className="mini-cta"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCta(idx);
                  }}
                >
                  <MapPin size={12} /> {ch.cta} <ArrowRight size={12} />
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Sticky Animated Stage (Real Nanded Geometry + Data Choreography!) */}
        <div className="scrolly-stage">
          <div className="stage-card">
            <div className="stage-head">
              <span>{active.num} / 05</span>
              <b>{active.title}</b>
            </div>

            {activeIdx === 3 ? (
              /* Chapter 4: Animated NFHS-5 Paradox Race */
              <div className="paradox-stage" key="paradox-anim">
                <p className="stage-caption">
                  {lang === "en"
                    ? "Change from 2015–16 to 2019–21 (percentage points)"
                    : "२०१५–१६ ते २०१९–२१ मधील बदल (टक्केवारी गुण)"}
                </p>
                {PARADOX_ROWS.map((r, i) => {
                  const widthPct = Math.min((Math.abs(r.delta) / 28) * 100, 100);
                  const n5 = nfhsMap.get(r.num)?.nanded_nfhs5;
                  return (
                    <div
                      key={r.num}
                      className="paradox-row"
                      style={{ animationDelay: `${i * 90}ms` }}
                    >
                      <div className="paradox-label">
                        <span>{lang === "en" ? r.labelEn : r.labelMr}</span>
                        <small>{n5 !== null && n5 !== undefined ? `Now ${n5}%` : ""}</small>
                      </div>
                      <div className="paradox-track">
                        <div className="paradox-zero" />
                        <div
                          className={r.good ? "paradox-bar good" : "paradox-bar bad"}
                          style={{
                            width: `${widthPct * 0.48}%`,
                            left: r.delta >= 0 ? "50%" : `${50 - widthPct * 0.48}%`,
                          }}
                        />
                      </div>
                      <strong className={r.good ? "txt-good" : "txt-bad"}>
                        {r.delta > 0 ? `+${r.delta}` : r.delta}
                      </strong>
                    </div>
                  );
                })}
                <div className="stage-note">
                  {lang === "en"
                    ? "Green = better outcome · Red = worse outcome (even when anaemia goes UP!)"
                    : "हिरवा = सुधारणा · लाल = चिंतेची बाब (अ‍ॅनिमिया वाढणे म्हणजे वाईट!)"}
                </div>
              </div>
            ) : (
              /* Chapters 1, 2, 3, 5: Real Projected Nanded SVG Map Choreography! */
              <svg
                viewBox={
                  activeIdx === 4
                    ? `${Math.max(0, eleTarget[0] - 135)} ${Math.max(0, eleTarget[1] - 135)} 270 270`
                    : `0 0 ${VB_W} ${VB_H}`
                }
                className="cs-map-svg"
                role="img"
                aria-label={active.title}
              >
                <g>
                  {projectedTalukas.map((tk, i) => {
                    let fill = "var(--cs-base)";
                    let opacity = 0.9;
                    if (activeIdx === 0) {
                      fill =
                        tk.urbanPct > 50
                          ? "#c05737"
                          : tk.urbanPct > 0
                            ? "#d89c6f"
                            : "#2f6b4b";
                    } else if (activeIdx === 1) {
                      const t = Math.min(tk.awc / 522, 1);
                      fill = t > 0.72 ? "#b04b12" : t > 0.45 ? "#d4721f" : t > 0.28 ? "#e6a45e" : "#f2d6b0";
                    } else if (activeIdx === 2) {
                      fill = "var(--cs-muted)";
                      opacity = 0.72;
                    } else if (activeIdx === 4) {
                      fill = tk.code === "4102" ? "#cfe1d6" : "var(--cs-muted)";
                      opacity = tk.code === "4102" ? 0.95 : 0.45;
                    }

                    return (
                      <path
                        key={tk.code}
                        d={tk.path}
                        fill={fill}
                        fillOpacity={opacity}
                        stroke="var(--cs-stroke)"
                        strokeWidth={activeIdx === 4 ? 0.8 : 1.15}
                        className="cs-taluka-path"
                        style={{ transitionDelay: `${i * 22}ms` }}
                      />
                    );
                  })}
                </g>

                {/* Chapter 1: Urban/Rural callout badges */}
                {activeIdx === 0 &&
                  projectedTalukas
                    .filter((t) => t.urbanPct === 0 || t.urbanPct > 50)
                    .map((t) => (
                      <g key={`lbl-${t.code}`} className="cs-pop">
                        <circle
                          cx={t.lx}
                          cy={t.ly}
                          r={t.urbanPct > 50 ? 7 : 4.5}
                          fill={t.urbanPct > 50 ? "#fff" : "#d8efe0"}
                          stroke={t.urbanPct > 50 ? "#8a2f18" : "#18422b"}
                          strokeWidth="1.8"
                        />
                        <text
                          x={t.lx}
                          y={t.ly - 10}
                          textAnchor="middle"
                          className="cs-map-label"
                        >
                          {t.name.split(" ")[0]} ({t.urbanPct > 0 ? `${Math.round(t.urbanPct)}%` : "0%"})
                        </text>
                      </g>
                    ))}

                {/* Chapter 2: Animated proportional Anganwadi pulse rings */}
                {activeIdx === 1 &&
                  projectedTalukas.map((t, i) => (
                    <g key={`awc-${t.code}`}>
                      <circle
                        cx={t.lx}
                        cy={t.ly}
                        r={Math.max(4, Math.sqrt(t.awc) * 0.72)}
                        fill="#fff"
                        fillOpacity="0.88"
                        stroke="#9e3d0a"
                        strokeWidth="1.6"
                        className="cs-bubble"
                        style={{ animationDelay: `${i * 55}ms` }}
                      />
                      <text x={t.lx} y={t.ly + 3.2} textAnchor="middle" className="cs-bubble-txt">
                        {t.awc}
                      </text>
                    </g>
                  ))}

                {/* Chapter 3: Animated Repair Flight Arcs (BROKEN -> REPAIRED!) */}
                {activeIdx === 2 &&
                  repairArcs.map((arc, i) => (
                    <g key={arc.id}>
                      <path
                        d={arc.path}
                        fill="none"
                        stroke="#b63426"
                        strokeWidth="2.5"
                        strokeDasharray="6 5"
                        className="cs-repair-arc"
                        style={{ animationDelay: `${i * 180}ms` }}
                      />
                      <circle cx={arc.ox} cy={arc.oy} r="5.5" fill="#b63426" stroke="#fff" strokeWidth="1.6" />
                      <circle cx={arc.tx} cy={arc.ty} r="6.5" fill="#2e6f40" stroke="#fff" strokeWidth="2" />
                      <circle
                        cx={arc.tx}
                        cy={arc.ty}
                        r="12"
                        fill="none"
                        stroke="#2e6f40"
                        strokeWidth="1.5"
                        className="cs-ring-pulse"
                      />
                      <text x={arc.tx + 9} y={arc.ty + 4} className="cs-map-label strong">
                        {arc.name.replace("NDMC ", "").replace(" Municipal Hospital", "")}
                      </text>
                    </g>
                  ))}

                {/* Chapter 5: Elegaon 3-way Homonym Disambiguation */}
                {activeIdx === 4 && (
                  <g>
                    {ELEGAON_HOMONYMS.map((h) => {
                      const [x, y] = project(h.lon, h.lat);
                      return (
                        <g key={h.lgd} opacity={h.keep ? 1 : 0.42}>
                          {h.keep && (
                            <circle
                              cx={x}
                              cy={y}
                              r="18"
                              fill="rgba(182,71,40,0.22)"
                              className="cs-ring-pulse"
                            />
                          )}
                          <circle
                            cx={x}
                            cy={y}
                            r={h.keep ? 6.5 : 4.5}
                            fill={h.keep ? "#b64728" : "#6c7068"}
                            stroke="#fff"
                            strokeWidth="1.8"
                          />
                          <text
                            x={x}
                            y={y - 10}
                            textAnchor="middle"
                            className={h.keep ? "cs-map-label strong" : "cs-map-label"}
                            style={{ fontSize: h.keep ? "9.5px" : "8px" }}
                          >
                            {h.label}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                )}
              </svg>
            )}

            <div className="stage-legend">
              {activeIdx === 0 && (
                <>
                  <span><i style={{ background: "#c05737" }} />80.9% urban (Nanded)</span>
                  <span><i style={{ background: "#d89c6f" }} />Mixed (10–35%)</span>
                  <span><i style={{ background: "#2f6b4b" }} />100% rural (4 talukas)</span>
                </>
              )}
              {activeIdx === 1 && (
                <>
                  <span><i style={{ background: "#b04b12" }} />400+ AWCs</span>
                  <span><i style={{ background: "#d4721f" }} />200–399</span>
                  <span><i style={{ background: "#f2d6b0" }} />Under 150</span>
                </>
              )}
              {activeIdx === 2 && (
                <>
                  <span><i style={{ background: "#b63426" }} />Old broken NIN pin</span>
                  <span><i style={{ background: "#2e6f40" }} />Repaired verified pin</span>
                </>
              )}
              {activeIdx === 4 && (
                <>
                  <span><i style={{ background: "#b64728" }} />Verified match (544884)</span>
                  <span><i style={{ background: "#6c7068" }} />Excluded homonyms</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
