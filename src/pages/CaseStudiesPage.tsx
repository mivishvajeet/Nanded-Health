import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Database,
  Filter,
  MapPin,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { StoryMap, type StoryArc, type StoryPin } from "../components/StoryMap";
import {
  buildBaselineComparison,
  CENSUS_2011_DOC,
  getTalukaCensus2011,
} from "../lib/analytics";
import { ANGANWADI_DOC, COLLEGES_DOC, getAnganwadisForTaluka } from "../lib/anganwadis";
import { curatedDiseaseEvents } from "../lib/curatedData";
import {
  FACILITIES_DOC,
  getFacilitiesForTaluka,
  getFacilityById,
} from "../lib/facilities";
import { NANDED_TALUKA_FEATURES } from "../lib/geography";
import { NFHS_DOC, NFHS_INDICATORS } from "../lib/indicators";
import { navigateTo } from "../lib/router";
import sourcesRaw from "../../data/catalog/sources.json";
import datasetsRaw from "../../data/catalog/datasets.json";
import rhsCapacity from "../../data/curated/indicators/rhs-2022-23-capacity.json";
import type { Lang } from "../types/atlas";

interface CaseStudiesPageProps {
  lang: Lang;
  theme: "light" | "dark";
}

const SOURCE_COUNT = (sourcesRaw as { sources: unknown[] }).sources.length;
const DATASET_COUNT = (datasetsRaw as { datasets: unknown[] }).datasets.length;

const CHAPTERS = [
  { id: "ch-purpose", num: "01", label: "Purpose & Scale" },
  { id: "ch-district", num: "02", label: "Two Worlds (Census)" },
  { id: "ch-pipeline", num: "03", label: "How We Crunch Data" },
  { id: "ch-forensics", num: "04", label: `Repairing ${FACILITIES_DOC.cross_repaired_count ?? 116} Pins` },
  { id: "ch-network", num: "05", label: "Care Network & Beds" },
  { id: "ch-outcomes", num: "06", label: "Health Outcomes" },
  { id: "ch-gaps", num: "07", label: "17-Yr Outbreak Log" },
] as const;

const REPAIR_IDS = [
  "NIN-105162", // PHC Umaribazar (~85 km SE -> Kinwat / Umri via OSM)
  "NIN-41860",  // PHC Moghali (Hingoli -> Bhokar via Bharatmaps)
  "NIN-166627", // Chikhali bk SC (~27 km S -> Chikhli Bk via LA+BM)
  "NIN-20673",  // RH Umari (OSM node 7225067235)
  "NIN-42443",  // NDMC Hyderbagh (LivingAtlas)
  "NIN-168254", // NDMC Jangamwadi (LivingAtlas)
] as const;

const HOMONYMS = [
  { id: "544664", label: "Elegaon · Ardhapur", code: "4099", lon: 77.386, lat: 19.245, status: "excluded" as const, note: "Wrong taluka (~36 km west); actually had its own 2023 Dengue event (MH/NAN/2023/42/1484)." },
  { id: "544967", label: "Elegaon · Dharmabad", code: "4104", lon: 77.905, lat: 18.882, status: "excluded" as const, note: "Wrong taluka in eastern Nanded; excluded during Gram Panchayat check." },
  { id: "544884", label: "Ilegaon Patti Bhokar", code: "4102", lon: 77.7127, lat: 19.1095, status: "match" as const, note: "Exact match: SOI alias 'Elegaon', GP ELEGAON (P.B.), right beside repaired PHC Moghali." },
];

const OUTCOME_NUMS = [
  { num: 49, short: "Vaccines", full: "Fully vaccinated toddlers (12–23 mo)", why: "Big +24.6 pt jump since 2015–16 — nearly matches India (76.4%)." },
  { num: 42, short: "Hosp. births", full: "All institutional deliveries", why: "95 out of 100 births happen in a facility, ahead of India (88.6%)." },
  { num: 43, short: "Govt births", full: "Deliveries in public hospitals", why: "Strong shift (+16.0 pts) toward affordable government maternity care." },
  { num: 33, short: "4+ ANC", full: "Mothers with 4+ pregnancy check-ups", why: "Dropped sharply from 70.5% to 53.5% (−17.0 pts) — well behind Maharashtra (70.3%)." },
  { num: 73, short: "Stunting", full: "Children under 5 too short for age", why: "Improved slowly (−4.4 pts to 36.0%), still affecting over 1 in 3 children." },
  { num: 81, short: "Child anaemia", full: "Children 6–59 mo anaemic", why: "Surged +22.5 pts to 76.1% — about 3 out of every 4 young kids." },
  { num: 84, short: "Women anaemia", full: "Women 15–49 yr anaemic", why: "Rose +9.8 pts to 57.3%, worse than Maharashtra (54.2%)." },
  { num: 12, short: "Insurance", full: "Homes with health insurance", why: "Only 16 out of 100 homes covered — 25 points behind India (41.0%)." },
];

function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const p1 = (a[1] * Math.PI) / 180;
  const p2 = (b[1] * Math.PI) / 180;
  const dp = ((b[1] - a[1]) * Math.PI) / 180;
  const dl = ((b[0] - a[0]) * Math.PI) / 180;
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function shortRepairLabel(name: string): string {
  return name
    .replace("NDMC ", "")
    .replace(" Municipal Hospital", "")
    .replace("PHC ", "")
    .replace(" bk", " Bk");
}

function TipBox({
  active,
  payload,
  label,
  hint,
}: {
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string }[];
  label?: string;
  hint?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="recharts-custom-tip">
      <strong>{label}</strong>
      {payload.map((p, i) => (
        <div key={i} className="tip-row">
          <span>
            <i style={{ background: p.color ?? "#1d4d3a" }} />
            {p.name}
          </span>
          <b>{typeof p.value === "number" ? p.value.toLocaleString("en-IN") : p.value}</b>
        </div>
      ))}
      {hint && <div className="tip-hint">{hint}</div>}
    </div>
  );
}

export function CaseStudiesPage({ theme }: CaseStudiesPageProps) {
  const [activeCh, setActiveCh] = useState<string>(CHAPTERS[0].id);
  const [selectedTalukaCode, setSelectedTalukaCode] = useState<string>("4100");
  const [selectedStageIdx, setSelectedStageIdx] = useState<number>(2);
  const [selectedAuditSlice, setSelectedAuditSlice] = useState<number>(0);
  const [coordMode, setCoordMode] = useState<"before" | "after">("after");
  const [selectedRepairId, setSelectedRepairId] = useState<string>("NIN-105162");
  const [networkView, setNetworkView] = useState<"facilities" | "anganwadis">("facilities");
  const [outcomeMode, setOutcomeMode] = useState<"compare" | "delta">("compare");
  const [selectedOutcomeNum, setSelectedOutcomeNum] = useState<number>(81);
  const [selectedHomonymId, setSelectedHomonymId] = useState<string>("544884");
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  // Exact live record counts — zero fabricated estimates
  const rawVillageRows = 1660 + 1609 + 1723;
  const rawFacilityRows =
    FACILITIES_DOC.mapped_count +
    FACILITIES_DOC.flagged_unmapped_count +
    (FACILITIES_DOC.bharatmaps_duplicates_removed ?? 0) +
    (FACILITIES_DOC.nin_duplicates_removed ?? 0);
  const totalRawCrunched =
    rawVillageRows +
    rawFacilityRows +
    ANGANWADI_DOC.raw_matched_nanded +
    NFHS_DOC.indicator_count +
    COLLEGES_DOC.colleges.length +
    16 +
    curatedDiseaseEvents.length;

  const totalPublishedRecords =
    1588 +
    FACILITIES_DOC.mapped_count +
    ANGANWADI_DOC.verified_in_nanded_talukas +
    NFHS_DOC.indicator_count +
    COLLEGES_DOC.colleges.filter((c) => c.map_allowed).length +
    curatedDiseaseEvents.length;

  // Scroll-spy for sticky reading rail
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (hit) setActiveCh(hit.target.id);
      },
      { threshold: [0.25, 0.55], rootMargin: "-15% 0px -45% 0px" }
    );
    CHAPTERS.forEach((c) => {
      const el = sectionRefs.current[c.id];
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  const jumpChapter = (id: string) => {
    setActiveCh(id);
    sectionRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Chapter 2: All 16 talukas Rural vs Urban (exact Census 2011)
  const talukaPopData = useMemo(
    () =>
      NANDED_TALUKA_FEATURES.map((f) => {
        const code = f.properties.subdistrict_lgd_code;
        const c11 = getTalukaCensus2011(code);
        const facs = getFacilitiesForTaluka(code);
        return {
          code,
          name: f.properties.name_en.replace(" (Khairgaon)", ""),
          fullName: f.properties.name_en,
          Rural: c11?.rural_pop_2011 ?? 0,
          Urban: c11?.urban_pop_2011 ?? 0,
          total: c11?.total_pop_2011 ?? 0,
          urbanPct: c11?.urban_pct_2011 ?? 0,
          towns: c11?.towns_2011 ?? [],
          facCount: facs.length,
          majorCount: facs.filter((r) => r.category !== "subcentre").length,
          scCount: facs.filter((r) => r.category === "subcentre").length,
          repairedCount: facs.filter((r) => r.repaired).length,
          awcCount: getAnganwadisForTaluka(code)?.anganwadi_count ?? 0,
        };
      }).sort((a, b) => b.total - a.total),
    []
  );

  const selectedTaluka =
    talukaPopData.find((t) => t.code === selectedTalukaCode) ?? talukaPopData[0];

  // Chapter 3: Live Data-Crunch Funnel Stages
  const crunchStages = useMemo(
    () => [
      {
        stage: "1. Raw Collected",
        count: totalRawCrunched,
        color: "#4f647a",
        rule: "Pull official GeoParquet, CSV, PDF & Census tables",
        detail: `${rawVillageRows.toLocaleString("en-US")} village boundary rows (LGD + Census + DataMeet) + ${rawFacilityRows} facility rows (NIN, Bharatmaps, NHP, Blood Banks) + ${ANGANWADI_DOC.raw_matched_nanded.toLocaleString("en-US")} Anganwadi rows + ${NFHS_DOC.indicator_count} NFHS-5 rows + ${COLLEGES_DOC.colleges.length} colleges + 16 taluka PCA rows + ${curatedDiseaseEvents.length} IDSP bulletins.`,
        sources: `${SOURCE_COUNT} catalogued sources`,
      },
      {
        stage: "2. Deduplicated",
        count: totalRawCrunched - 51 - 18,
        color: "#2d5f78",
        rule: "Dissolve split polygon fragments & remove exact duplicates",
        detail: "51 split LGD village polygon fragments were merged via ST_Union_Agg. 17 exact 0.00 km Bharatmaps duplicate Sub-Centres and 1 NIN spelling duplicate were removed before fusion.",
        sources: "69 duplicate/fragment rows collapsed",
      },
      {
        stage: "3. Spatially Audited",
        count: totalPublishedRecords + FACILITIES_DOC.flagged_unmapped_count + ANGANWADI_DOC.quarantined_outside_talukas,
        color: "#c96f21",
        rule: "Check every coordinate inside LGD district & reported taluka",
        detail: `Every hospital, PHC, Sub-Centre, Anganwadi, and college was tested with exact ST_Within polygon containment against all 16 LGD talukas — catching Hingoli, Telangana, Andhra, Loha, and Ardhapur misplacements.`,
        sources: `${FACILITIES_DOC.cross_repaired_count} broken pins repaired via cross-check`,
      },
      {
        stage: "4. Quarantined Out",
        count: FACILITIES_DOC.flagged_unmapped_count + ANGANWADI_DOC.quarantined_outside_talukas,
        color: "#b84a2d",
        rule: "Hold back uncertain pins — NEVER guess locations",
        detail: `${FACILITIES_DOC.flagged_unmapped_count} ambiguous facility rows (incl. RH Naigaon duplicate, Kalambar/Rahati homonyms, 28 non-Nanded border points) + ${ANGANWADI_DOC.quarantined_outside_talukas} out-of-district Anganwadis stay quarantined in audit logs.`,
        sources: `${FACILITIES_DOC.flagged_unmapped_count + ANGANWADI_DOC.quarantined_outside_talukas} rows quarantined transparently`,
      },
      {
        stage: "5. Published Atlas",
        count: totalPublishedRecords,
        color: "#1d4d3a",
        rule: "Ship verified, searchable, attributed public layers",
        detail: `1,588 revenue villages + ${FACILITIES_DOC.mapped_count} health facility icons + ${ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-US")} clustered Anganwadis + ${NFHS_DOC.indicator_count} NFHS-5 indicators + ${COLLEGES_DOC.colleges.filter((c) => c.map_allowed).length} mapped colleges + ${curatedDiseaseEvents.length} verified IDSP bulletins (2010–2026).`,
        sources: `${DATASET_COUNT} curated datasets · 30/30 automated tests`,
      },
    ],
    [totalRawCrunched, rawVillageRows, rawFacilityRows, totalPublishedRecords]
  );

  const activeStage = crunchStages[selectedStageIdx];

  // Chapter 4: Repair Arcs + Mutually Exclusive Audit Donut
  const repairRecords = useMemo(
    () =>
      REPAIR_IDS.map((id) => getFacilityById(id)).filter(
        (r): r is NonNullable<typeof r> => Boolean(r && r.nin_orig_coord_flagged)
      ),
    []
  );
  const activeRepair = repairRecords.find((r) => r.id === selectedRepairId) ?? repairRecords[0];
  const activeRepairKm = activeRepair?.nin_orig_coord_flagged
    ? haversineKm(activeRepair.nin_orig_coord_flagged, [activeRepair.lon, activeRepair.lat])
    : 0;

  const repairPins: StoryPin[] = useMemo(
    () =>
      repairRecords.map((r) => ({
        id: r.id,
        label: shortRepairLabel(r.name),
        lon: coordMode === "before" ? r.nin_orig_coord_flagged![0] : r.lon,
        lat: coordMode === "before" ? r.nin_orig_coord_flagged![1] : r.lat,
        color: coordMode === "before" ? "#b8362a" : "#1d4d3a",
      })),
    [repairRecords, coordMode]
  );

  const repairArcs: StoryArc[] = useMemo(
    () =>
      coordMode === "after"
        ? repairRecords.map((r) => ({
            id: r.id,
            from: r.nin_orig_coord_flagged!,
            to: [r.lon, r.lat],
            color: r.id === selectedRepairId ? "#b84a2d" : "#6c8578",
          }))
        : [],
    [repairRecords, coordMode, selectedRepairId]
  );

  const auditPieData = useMemo(() => {
    const multi = FACILITIES_DOC.cross_verified_count ?? 0;
    const single = Math.max(FACILITIES_DOC.mapped_count - multi, 0);
    const quar = FACILITIES_DOC.flagged_unmapped_count;
    return [
      {
        name: "Multi-source verified",
        value: multi,
        color: "#1d4d3a",
        desc: `${multi} facilities corroborated across more than one source — includes the ${FACILITIES_DOC.cross_repaired_count} broken NIN pins repaired via Bharatmaps, LivingAtlas, and OpenStreetMap.`,
      },
      {
        name: "Single-source verified",
        value: single,
        color: "#7fb194",
        desc: `${single} facilities that passed strict Nanded taluka polygon checks from a single directory (Bharatmaps, NIN, NHP 2025, or 2015 Blood Bank directory).`,
      },
      {
        name: "Quarantined anomalies",
        value: quar,
        color: "#b84a2d",
        desc: `${quar} rows held off the map (incl. duplicate RH Naigaon NIN-110352, Kalambar & Rahati homonym conflicts, and 28 non-Nanded border points).`,
      },
    ];
  }, []);

  const activeAuditSlice = auditPieData[selectedAuditSlice];

  // Chapter 5: Care Network + RHS Baseline
  const baselineRows = useMemo(() => buildBaselineComparison(), []);
  const mhShortfall = rhsCapacity.maharashtra_hr_benchmarks[3];
  const mhScToilets = rhsCapacity.maharashtra_amenities_and_ayush.separate_toilets.sc;
  const mhRuralAyush = rhsCapacity.maharashtra_amenities_and_ayush.phcs_with_ayush.rural;

  // Chapter 6: Whole-District NFHS-5 Outcomes
  const nfhsMap = useMemo(() => new Map(NFHS_INDICATORS.map((i) => [i.num, i])), []);
  const outcomeData = useMemo(
    () =>
      OUTCOME_NUMS.map((o) => {
        const row = nfhsMap.get(o.num);
        return {
          ...o,
          nfhs4: row?.nanded_nfhs4 ?? 0,
          nfhs5: row?.nanded_nfhs5 ?? 0,
          mh: row?.mh_nfhs5_total ?? 0,
          india: row?.india_nfhs5_total ?? 0,
          delta: row?.delta ?? 0,
          polarity: row?.polarity ?? "neutral",
        };
      }),
    [nfhsMap]
  );

  const activeOutcome =
    outcomeData.find((o) => o.num === selectedOutcomeNum) ?? outcomeData[5];

  // Chapter 7: 17-year IDSP Archive Timeline (2010-2026) + Elegaon Disambiguation Map
  const idspByYear = useMemo(() => {
    const map = new Map<number, { year: string; bulletins: number; cases: number; deaths: number }>();
    for (const ev of curatedDiseaseEvents) {
      const y = ev.reporting.year;
      const cur = map.get(y) ?? { year: String(y), bulletins: 0, cases: 0, deaths: 0 };
      cur.bulletins += 1;
      cur.cases += ev.counts.reported_cases;
      cur.deaths += ev.counts.reported_deaths;
      map.set(y, cur);
    }
    return [...map.values()].sort((a, b) => Number(a.year) - Number(b.year));
  }, []);

  const totalIdspCases = useMemo(
    () => curatedDiseaseEvents.reduce((acc, e) => acc + e.counts.reported_cases, 0),
    []
  );
  const totalIdspDeaths = useMemo(
    () => curatedDiseaseEvents.reduce((acc, e) => acc + e.counts.reported_deaths, 0),
    []
  );

  const selectedHomonym = HOMONYMS.find((h) => h.id === selectedHomonymId) ?? HOMONYMS[2];
  const elePins: StoryPin[] = useMemo(
    () =>
      HOMONYMS.map((h) => ({
        id: h.id,
        label: h.label,
        lon: h.lon,
        lat: h.lat,
        color: h.status === "match" ? "#b84a2d" : "#707771",
        muted: h.status === "excluded",
      })),
    []
  );

  return (
    <div className="ed-case-page">
      {/* Long-Form Flagship Hero — Instant Crisp Display Numerals */}
      <section className="ed-hero-band">
        <div className="ed-hero-kicker">
          <span>FLAGSHIP PROJECT CASE STUDY · NANDED DISTRICT, MAHARASHTRA</span>
          <span className="pill-dark">7 Interactive Chapters · Live Repository Data</span>
        </div>
        <h1>Rebuilding the health map of an entire Indian district from broken public data</h1>
        <p className="ed-hero-dek">
          How we collected {SOURCE_COUNT} government portals, PDFs, Census tables, and geospatial mirrors, crunched {totalRawCrunched.toLocaleString("en-US")} raw rows, repaired {FACILITIES_DOC.cross_repaired_count} broken locations, scanned 817 of 820 IDSP bulletins (2009–2026), and exposed a 4× statistical distortion.
        </p>

        <div className="lf-hero-stats">
          <div>
            <strong>{totalRawCrunched.toLocaleString("en-US")}</strong>
            <span>Raw rows audited</span>
          </div>
          <div>
            <strong>{FACILITIES_DOC.mapped_count}</strong>
            <span>Health facilities mapped</span>
          </div>
          <div>
            <strong>{ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-US")}</strong>
            <span>Verified Anganwadis</span>
          </div>
          <div>
            <strong>{FACILITIES_DOC.cross_repaired_count}</strong>
            <span>Broken pins repaired</span>
          </div>
          <div>
            <strong>{SOURCE_COUNT}</strong>
            <span>Sources · {curatedDiseaseEvents.length} IDSP events</span>
          </div>
        </div>
      </section>

      {/* Main Long-Form Layout: Sticky Chapter Rail + 7 Deep Interactive Chapters */}
      <div className="lf-layout">
        <aside className="lf-toc" aria-label="Case study chapters">
          <span className="lf-toc-title">On this page</span>
          {CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              className={activeCh === ch.id ? "active" : ""}
              onClick={() => jumpChapter(ch.id)}
            >
              <em>{ch.num}</em>
              <span>{ch.label}</span>
            </button>
          ))}
        </aside>

        <div className="lf-chapters">
          {/* CHAPTER 01: Purpose & Why This Matters */}
          <section
            id="ch-purpose"
            ref={(el) => {
              sectionRefs.current["ch-purpose"] = el;
            }}
            className="lf-section"
          >
            <span className="cs-step-label">CHAPTER 01 · PURPOSE &amp; PROBLEM</span>
            <h2>Public health data already exists — it is just impossible for a citizen to see together</h2>
            <p className="lf-prose">
              A resident of Nanded trying to answer simple questions — <em>Where is my nearest Primary Health Centre? How many Anganwadis serve my taluka? How is Nanded doing on child anaemia versus Maharashtra and India?</em> — faces half a dozen disconnected portals, scanned PDF bulletins, mismatched village spellings, and coordinates that quietly drop clinics into neighbouring districts.
            </p>
            <div className="lf-pillars">
              <div>
                <Database size={18} />
                <strong>Unify silos</strong>
                <p>Join LGD boundaries, Census 2011, NIN 2025, Bharatmaps, LivingAtlas, OSM, ICDS Anganwadis, NFHS-5, RHS 2022–23, and IDSP onto one verified hierarchy.</p>
              </div>
              <div>
                <ShieldAlert size={18} />
                <strong>Never fake gaps</strong>
                <p>Missing beds stay blank (never zero). Conflicting disclosures (~750 vs ~1,080 GMC beds) stay visible. Uncertain pins stay quarantined.</p>
              </div>
              <div>
                <Sparkles size={18} />
                <strong>Built for humans</strong>
                <p>Plain-English &amp; Marathi labels, custom SVG symbols instead of identical dots, and clickable charts that explain what the numbers mean.</p>
              </div>
            </div>
          </section>

          {/* CHAPTER 02: One District, Two Worlds */}
          <section
            id="ch-district"
            ref={(el) => {
              sectionRefs.current["ch-district"] = el;
            }}
            className="lf-section"
          >
            <span className="cs-step-label">CHAPTER 02 · THE DISTRICT WE MAPPED</span>
            <h2>3.36 million residents — split sharply between one urban hub and 15 rural talukas</h2>
            <p className="lf-prose">
              Early calculations divided combined urban + rural facilities by rural-only village sums — inflating Nanded taluka’s apparent facility rate roughly <strong>4×</strong>. Replacing that denominator with verified Census 2011 PCA totals (<strong>{CENSUS_2011_DOC.district_total.toLocaleString("en-US")}</strong> = 2,447,394 rural + 913,898 urban) revealed the real divide. <strong>Click any taluka bar below to inspect it.</strong>
            </p>
            <div className="ed-chart-split">
              <div className="viz-card">
                <div className="viz-card-head">
                  <div>
                    <h3>Rural vs urban population across all 16 talukas</h3>
                    <p>Census 2011 PCA (verified against nanded.gov.in total 3,361,292).</p>
                  </div>
                </div>
                <div style={{ width: "100%", height: 420 }}>
                  <ResponsiveContainer>
                    <BarChart data={talukaPopData} layout="vertical" margin={{ top: 4, right: 18, left: 16, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" horizontal={false} />
                      <XAxis type="number" tickFormatter={(v) => `${Math.round(v / 1000)}k`} tick={{ fill: "var(--ed-muted)", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                      <YAxis dataKey="name" type="category" width={98} interval={0} tick={{ fill: "var(--ed-ink)", fontSize: 11.2 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<TipBox hint="Click bar to inspect taluka" />} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="Rural" stackId="p" isAnimationActive={false} fill="#1d4d3a" cursor="pointer" onClick={(_b, idx) => { const r = talukaPopData[idx]; if (r) setSelectedTalukaCode(r.code); }} />
                      <Bar dataKey="Urban" stackId="p" isAnimationActive={false} fill="#c96f21" radius={[0, 5, 5, 0]} cursor="pointer" onClick={(_b, idx) => { const r = talukaPopData[idx]; if (r) setSelectedTalukaCode(r.code); }} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <aside className="ed-datum-panel">
                <span className="ed-inspector-kicker">Selected Taluka</span>
                <strong className="big-num">{selectedTaluka.total.toLocaleString("en-US")}</strong>
                <h4>{selectedTaluka.fullName}</h4>
                <p>
                  <b>{selectedTaluka.urbanPct.toFixed(1)}% urban</b> ({selectedTaluka.Urban.toLocaleString("en-US")} urban · {selectedTaluka.Rural.toLocaleString("en-US")} rural in 2011).
                </p>
                <p>
                  Mapped today: <b>{selectedTaluka.facCount}</b> health facilities ({selectedTaluka.majorCount} major/PHC/urban, {selectedTaluka.scCount} Sub-Centres) and <b>{selectedTaluka.awcCount}</b> Anganwadis.
                </p>
                {selectedTaluka.towns.length > 0 && (
                  <small className="muted-cell">
                    2011 towns: {selectedTaluka.towns.map((t) => t.name).join(", ")}
                  </small>
                )}
                <button type="button" className="btn-primary" onClick={() => navigateTo("map", { taluka: selectedTaluka.fullName })}>
                  <MapPin size={14} /> Open {selectedTaluka.name} on map
                </button>
              </aside>
            </div>
          </section>

          {/* CHAPTER 03: Interactive Data-Crunch Pipeline */}
          <section
            id="ch-pipeline"
            ref={(el) => {
              sectionRefs.current["ch-pipeline"] = el;
            }}
            className="lf-section"
          >
            <span className="cs-step-label">CHAPTER 03 · HOW WE GET &amp; CRUNCH THE DATA</span>
            <h2>From {totalRawCrunched.toLocaleString("en-US")} raw rows to {totalPublishedRecords.toLocaleString("en-US")} verified public records</h2>
            <p className="lf-prose">
              We used DuckDB spatial SQL, Python reconciliation scripts, PDFKit visual transcription, and polygon containment tests against official LGD boundaries to turn noisy datasets into clean layers. <strong>Click any stage below to see what gets filtered, repaired, or published.</strong>
            </p>

            <div className="lf-stage-strip">
              {crunchStages.map((s, idx) => (
                <button
                  key={s.stage}
                  type="button"
                  className={selectedStageIdx === idx ? "lf-stage-btn active" : "lf-stage-btn"}
                  onClick={() => setSelectedStageIdx(idx)}
                >
                  <Filter size={13} style={{ color: selectedStageIdx === idx ? "#fff" : s.color }} />
                  <span>{s.stage}</span>
                  <strong>{s.count.toLocaleString("en-US")}</strong>
                </button>
              ))}
            </div>

            <div className="ed-chart-split">
              <div className="viz-card">
                <div className="viz-card-head">
                  <div>
                    <h3>Interactive record-crunch funnel</h3>
                    <p>Click any bar to inspect the exact rules applied at that stage.</p>
                  </div>
                </div>
                <div style={{ width: "100%", height: 280 }}>
                  <ResponsiveContainer>
                    <BarChart data={crunchStages} layout="vertical" margin={{ top: 4, right: 26, left: 16, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" horizontal={false} />
                      <XAxis type="number" tickFormatter={(v) => `${(v / 1000).toFixed(1)}k`} tick={{ fill: "var(--ed-muted)", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                      <YAxis dataKey="stage" type="category" width={132} interval={0} tick={{ fill: "var(--ed-ink)", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<TipBox hint="Click bar to inspect stage" />} />
                      <Bar
                        dataKey="count"
                        name="Rows"
                        isAnimationActive={false}
                        radius={[0, 6, 6, 0]}
                        cursor="pointer"
                        onClick={(_b, idx) => setSelectedStageIdx(idx)}
                      >
                        {crunchStages.map((entry, idx) => (
                          <Cell
                            key={entry.stage}
                            fill={entry.color}
                            fillOpacity={selectedStageIdx === idx ? 1 : 0.36}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <aside className="ed-datum-panel">
                <span className="ed-inspector-kicker">{activeStage.stage}</span>
                <strong className="big-num">{activeStage.count.toLocaleString("en-US")}</strong>
                <h4>{activeStage.rule}</h4>
                <p>{activeStage.detail}</p>
                <small className="muted-cell">{activeStage.sources}</small>
                <button type="button" className="text-cta" onClick={() => navigateTo("resources")}>
                  Browse all {SOURCE_COUNT} sources <ArrowRight size={14} />
                </button>
              </aside>
            </div>
          </section>

          {/* CHAPTER 04: Spatial Forensics — Instant Vector Repair Map + Audit Donut */}
          <section
            id="ch-forensics"
            ref={(el) => {
              sectionRefs.current["ch-forensics"] = el;
            }}
            className="lf-section"
          >
            <span className="cs-step-label">CHAPTER 04 · SPATIAL DATA FORENSICS</span>
            <h2>Repairing {FACILITIES_DOC.cross_repaired_count} broken government coordinates — while refusing to guess the other {FACILITIES_DOC.flagged_unmapped_count}</h2>
            <p className="lf-prose">
              Raw <code>NIN 2025</code> records placed <strong>PHC Umaribazar ~85 km outside Kinwat</strong>, dropped <strong>PHC Moghali inside Hingoli</strong>, misplaced <strong>Chikhali Bk ~27 km south</strong>, and scattered urban clinics onto rural placeholders. Toggle <strong>Before / After</strong> or click any pin to trace its real repair arc across Nanded’s 16 LGD talukas.
            </p>

            <section className="ed-map-showcase">
              <StoryMap
                theme={theme}
                pins={repairPins}
                arcs={repairArcs}
                selectedPinId={selectedRepairId}
                onSelectPin={setSelectedRepairId}
                highlightTalukaCode={activeRepair?.subdt_lgd ?? null}
                badgeText={coordMode === "before" ? "Before: raw broken NIN pins" : "After: dashed arcs → verified campus (LGD polygons)"}
              />
              <aside className="ed-inspector">
                <div className="ed-toggle-pair" role="group" aria-label="Before and after repair">
                  <button type="button" className={coordMode === "before" ? "active" : ""} onClick={() => setCoordMode("before")}>
                    Before (Raw)
                  </button>
                  <button type="button" className={coordMode === "after" ? "active" : ""} onClick={() => setCoordMode("after")}>
                    After (Fixed)
                  </button>
                </div>
                <h3>{activeRepair?.name}</h3>
                <p>
                  Moved <b>{activeRepairKm.toFixed(1)} km</b> from raw coord{" "}
                  <code>
                    {activeRepair?.nin_orig_coord_flagged?.[1].toFixed(4)},{" "}
                    {activeRepair?.nin_orig_coord_flagged?.[0].toFixed(4)}
                  </code>{" "}
                  into <b>{activeRepair?.village_name}</b> ({activeRepair?.spatial_taluka}).
                </p>
                <div className="ed-pick-list">
                  {repairRecords.map((r) => {
                    const km = r.nin_orig_coord_flagged
                      ? haversineKm(r.nin_orig_coord_flagged, [r.lon, r.lat]).toFixed(0)
                      : "?";
                    return (
                      <button
                        key={r.id}
                        type="button"
                        className={selectedRepairId === r.id ? "ed-pick-btn active" : "ed-pick-btn"}
                        onClick={() => setSelectedRepairId(r.id)}
                      >
                        <span>{shortRepairLabel(r.name)}</span>
                        <small>{km} km · {r.spatial_taluka}</small>
                      </button>
                    );
                  })}
                </div>
                <button type="button" className="btn-primary" onClick={() => navigateTo("map", { facility: selectedRepairId })}>
                  <MapPin size={14} /> Open pin on full map
                </button>
              </aside>
            </section>

            <div className="ed-chart-split">
              <div className="viz-card">
                <div className="viz-card-head">
                  <div>
                    <h3>Exact facility verification breakdown ({FACILITIES_DOC.mapped_count + FACILITIES_DOC.flagged_unmapped_count} total audited)</h3>
                    <p>Click any slice of the ring to see what belongs in it.</p>
                  </div>
                </div>
                <div style={{ width: "100%", height: 270 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={auditPieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={64}
                        outerRadius={98}
                        paddingAngle={3}
                        isAnimationActive={false}
                        cursor="pointer"
                        onClick={(_p, idx) => setSelectedAuditSlice(idx)}
                      >
                        {auditPieData.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={entry.color}
                            opacity={selectedAuditSlice === idx ? 1 : 0.48}
                          />
                        ))}
                      </Pie>
                      <Tooltip content={<TipBox hint="Click slice to inspect" />} />
                      <Legend wrapperStyle={{ fontSize: 11.5 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <aside className="ed-datum-panel">
                <span className="ed-inspector-kicker">Selected Audit Group</span>
                <strong className="big-num">{activeAuditSlice.value}</strong>
                <h4>{activeAuditSlice.name}</h4>
                <p>{activeAuditSlice.desc}</p>
              </aside>
            </div>
          </section>

          {/* CHAPTER 05: Full Care Network + RHS 2022–23 State Capacity Callout */}
          <section
            id="ch-network"
            ref={(el) => {
              sectionRefs.current["ch-network"] = el;
            }}
            className="lf-section"
          >
            <span className="cs-step-label">CHAPTER 05 · CARE NETWORK, STAFFING &amp; BEDS</span>
            <h2>{FACILITIES_DOC.mapped_count} health facilities + {ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-US")} Anganwadis vs official government counts</h2>
            <p className="lf-prose">
              Hospitals are only the tip of care. Integrating PM GatiShakti ICDS Anganwadis brought <strong>4,121</strong> frontline nutrition centres onto the same map — led by Nanded (522), tribal Kinwat (454), and Mukhed (417). Primary MoHFW <em>Health Dynamics 2022–23</em> tables also reveal statewide staffing pressures behind the buildings.
            </p>
            <div className="ed-chart-split">
              <div className="viz-card">
                <div className="viz-card-head">
                  <div>
                    <h3>{networkView === "facilities" ? `Health facilities by taluka (${FACILITIES_DOC.mapped_count})` : `ICDS Anganwadis by taluka (${ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-US")})`}</h3>
                    <p>Toggle view or click a taluka bar to explore on the map.</p>
                  </div>
                  <div className="ed-toggle-pair">
                    <button type="button" className={networkView === "facilities" ? "active" : ""} onClick={() => setNetworkView("facilities")}>
                      Facilities
                    </button>
                    <button type="button" className={networkView === "anganwadis" ? "active" : ""} onClick={() => setNetworkView("anganwadis")}>
                      Anganwadis
                    </button>
                  </div>
                </div>
                <div style={{ width: "100%", height: 340 }}>
                  <ResponsiveContainer>
                    <BarChart
                      data={[...talukaPopData].sort((a, b) =>
                        networkView === "facilities" ? b.facCount - a.facCount : b.awcCount - a.awcCount
                      )}
                      margin={{ top: 8, right: 12, left: -12, bottom: 38 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" vertical={false} />
                      <XAxis dataKey="name" angle={-28} textAnchor="end" interval={0} height={58} tick={{ fill: "var(--ed-ink-soft)", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "var(--ed-muted)", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                      <Tooltip content={<TipBox hint="Click to view on map" />} />
                      {networkView === "facilities" ? (
                        <>
                          <Bar dataKey="majorCount" stackId="n" isAnimationActive={false} name="Major / PHC / Urban" fill="#1d4d3a" cursor="pointer" onClick={(_b, idx) => { const sorted = [...talukaPopData].sort((a, b) => b.facCount - a.facCount); if (sorted[idx]) navigateTo("map", { taluka: sorted[idx].fullName }); }} />
                          <Bar dataKey="scCount" stackId="n" isAnimationActive={false} name="Sub-Centres" fill="#7fb194" radius={[4, 4, 0, 0]} cursor="pointer" onClick={(_b, idx) => { const sorted = [...talukaPopData].sort((a, b) => b.facCount - a.facCount); if (sorted[idx]) navigateTo("map", { taluka: sorted[idx].fullName }); }} />
                        </>
                      ) : (
                        <Bar dataKey="awcCount" isAnimationActive={false} name="Anganwadis" fill="#c96f21" radius={[5, 5, 0, 0]} cursor="pointer" onClick={(_b, idx) => { const sorted = [...talukaPopData].sort((a, b) => b.awcCount - a.awcCount); if (sorted[idx]) navigateTo("map", { taluka: sorted[idx].fullName, anganwadis: "1" }); }} />
                      )}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="viz-card">
                <div className="viz-card-head">
                  <div>
                    <h3>RHS 2022–23 target vs mapped</h3>
                    <p>Official MoHFW benchmark (p. 104).</p>
                  </div>
                </div>
                <div className="lf-baseline-list">
                  {baselineRows.map((b) => {
                    const pct = b.rhs ? Math.min(Math.round((b.mapped / b.rhs) * 100), 100) : 100;
                    return (
                      <div key={b.id} className="lf-base-row">
                        <div className="lf-base-top">
                          <span>{b.labelEn}</span>
                          <strong>{b.mapped} / {b.rhs ?? "—"}</strong>
                        </div>
                        <div className="sbar-track">
                          <div className="sbar-fill nanded" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--ed-line)", fontSize: "0.78rem", lineHeight: 1.5, color: "var(--ed-ink-soft)" }}>
                  <strong style={{ color: "var(--ed-ink)" }}>State-level context (Maharashtra only):</strong>{" "}
                  <b>{mhShortfall.mh.shortfall}</b> CHC specialist shortfall (67.7% below IPHS),{" "}
                  <b>{Math.round((mhScToilets.with_toilets / mhScToilets.total) * 100)} of 100</b> rural SCs have separate M/F toilets, and{" "}
                  <b>{Math.round((mhRuralAyush.with_ayush / mhRuralAyush.total) * 100)} of 100</b> rural PHCs host AYUSH.
                </div>
                <button type="button" className="text-cta inline-link" onClick={() => navigateTo("facilities")}>
                  Explore 9-cadre staffing &amp; bed charts <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </section>

          {/* CHAPTER 06: Whole-District Health Outcomes (NFHS-5) */}
          <section
            id="ch-outcomes"
            ref={(el) => {
              sectionRefs.current["ch-outcomes"] = el;
            }}
            className="lf-section"
          >
            <span className="cs-step-label">CHAPTER 06 · WHOLE-DISTRICT HEALTH OUTCOMES (NFHS-5)</span>
            <h2>Access rose dramatically — yet anaemia, check-ups, and insurance demand urgent focus</h2>
            <p className="lf-prose">
              Between 2015–16 and 2019–21, hospital births and full vaccination climbed sharply. At the same time, 4+ pregnancy check-ups fell 17 points, child anaemia climbed to 76.1%, and only 15.7% of households had health insurance (versus 41.0% across India). Key figures were spot-checked 8/8 against published Nanded NFHS-5 fact-sheet values.
            </p>
            <div className="ed-chart-split">
              <div className="viz-card">
                <div className="viz-card-head">
                  <div>
                    <h3>{outcomeMode === "compare" ? "Nanded vs Maharashtra vs India (2019–21)" : "5-year change in Nanded (percentage points)"}</h3>
                    <p>Toggle mode or click any bar to inspect plain-English meaning.</p>
                  </div>
                  <div className="ed-toggle-pair">
                    <button type="button" className={outcomeMode === "compare" ? "active" : ""} onClick={() => setOutcomeMode("compare")}>
                      Compare regions
                    </button>
                    <button type="button" className={outcomeMode === "delta" ? "active" : ""} onClick={() => setOutcomeMode("delta")}>
                      5-year shift
                    </button>
                  </div>
                </div>
                <div style={{ width: "100%", height: 340 }}>
                  <ResponsiveContainer>
                    {outcomeMode === "compare" ? (
                      <BarChart data={outcomeData} margin={{ top: 8, right: 12, left: -12, bottom: 26 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" vertical={false} />
                        <XAxis dataKey="short" angle={-20} textAnchor="end" interval={0} height={46} tick={{ fill: "var(--ed-ink-soft)", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 100]} unit="%" tick={{ fill: "var(--ed-muted)", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<TipBox hint="Click bar to inspect indicator" />} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar dataKey="nfhs5" isAnimationActive={false} name="Nanded" fill="#1d4d3a" radius={[3, 3, 0, 0]} cursor="pointer" onClick={(_b, idx) => { const r = outcomeData[idx]; if (r) setSelectedOutcomeNum(r.num); }} />
                        <Bar dataKey="mh" isAnimationActive={false} name="Maharashtra" fill="#2d5f78" radius={[3, 3, 0, 0]} cursor="pointer" onClick={(_b, idx) => { const r = outcomeData[idx]; if (r) setSelectedOutcomeNum(r.num); }} />
                        <Bar dataKey="india" isAnimationActive={false} name="India" fill="#b8844c" radius={[3, 3, 0, 0]} cursor="pointer" onClick={(_b, idx) => { const r = outcomeData[idx]; if (r) setSelectedOutcomeNum(r.num); }} />
                      </BarChart>
                    ) : (
                      <BarChart data={outcomeData} margin={{ top: 8, right: 12, left: -12, bottom: 26 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" vertical={false} />
                        <XAxis dataKey="short" angle={-20} textAnchor="end" interval={0} height={46} tick={{ fill: "var(--ed-ink-soft)", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "var(--ed-muted)", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<TipBox hint="Green = improved · Red = worsened" />} />
                        <Bar dataKey="delta" isAnimationActive={false} name="Change (pts)" radius={[4, 4, 0, 0]} cursor="pointer" onClick={(_b, idx) => { const r = outcomeData[idx]; if (r) setSelectedOutcomeNum(r.num); }}>
                          {outcomeData.map((d) => {
                            const good = d.polarity === "higher_better" ? d.delta > 0 : d.delta < 0;
                            return <Cell key={d.num} fill={good ? "#1d4d3a" : "#b84a2d"} />;
                          })}
                        </Bar>
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
              </div>

              <aside className="ed-datum-panel">
                <span className="ed-inspector-kicker">Selected Outcome</span>
                <strong className="big-num">{activeOutcome.nfhs5}%</strong>
                <h4>{activeOutcome.full}</h4>
                <p>
                  About <b>{Math.round(activeOutcome.nfhs5)} out of every 100</b> in Nanded (2019–21). Earlier in 2015–16: <b>{activeOutcome.nfhs4}%</b>. Maharashtra: <b>{activeOutcome.mh}%</b>. India: <b>{activeOutcome.india}%</b>.
                </p>
                <p>{activeOutcome.why}</p>
                <button type="button" className="text-cta" onClick={() => navigateTo("indicators")}>
                  Compare all 104 indicators <ArrowRight size={14} />
                </button>
              </aside>
            </div>
          </section>

          {/* CHAPTER 07: 17-Year IDSP Timeline, Elegaon Precision & Honest Roadmap */}
          <section
            id="ch-gaps"
            ref={(el) => {
              sectionRefs.current["ch-gaps"] = el;
            }}
            className="lf-section"
          >
            <span className="cs-step-label">CHAPTER 07 · 17-YEAR OUTBREAK ARCHIVE &amp; ROADMAP</span>
            <h2>From 817 official IDSP bulletins to one exact Gram Panchayat match</h2>
            <p className="lf-prose">
              Normalizing <code>http://</code> and <code>www.</code> links unlocked <strong>817 of 820</strong> official IDSP weekly bulletins (2009–2026, <strong>99.6%</strong>) — yielding <strong>{curatedDiseaseEvents.length} verified Nanded events ({totalIdspCases.toLocaleString("en-US")} reported cases, {totalIdspDeaths} deaths)</strong> after stripping Shahdol (MP), Pune, Bhandara, and Parbhani lab-only rows. Below, watch how Gram Panchayat checks also resolve 2025’s 3-way <strong>Elegaon</strong> homonym.
            </p>

            <div className="viz-card" style={{ marginBottom: 20 }}>
              <div className="viz-card-head">
                <div>
                  <h3>Reported IDSP cases by year (2010–2026)</h3>
                  <p>Click any year bar to open the full outbreak register filtered for that archive.</p>
                </div>
                <span className="pill-dark" style={{ color: "#1d4d3a", background: "rgba(29,77,58,0.1)", border: "1px solid rgba(29,77,58,0.22)" }}>
                  817 / 820 PDFs · 99.6%
                </span>
              </div>
              <div style={{ width: "100%", height: 240 }}>
                <ResponsiveContainer>
                  <BarChart data={idspByYear} margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" vertical={false} />
                    <XAxis dataKey="year" interval={0} tick={{ fill: "var(--ed-ink-soft)", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "var(--ed-muted)", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<TipBox hint="Bulletin-reported cases ≠ prevalence" />} />
                    <Bar
                      dataKey="cases"
                      name="Reported cases"
                      isAnimationActive={false}
                      radius={[4, 4, 0, 0]}
                      cursor="pointer"
                      onClick={() => navigateTo("diseases")}
                    >
                      {idspByYear.map((row) => (
                        <Cell
                          key={row.year}
                          fill={row.cases >= 250 ? "#b84a2d" : row.year === "2026" ? "#2d5f78" : "#1d4d3a"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <section className="ed-map-showcase">
              <StoryMap
                theme={theme}
                pins={elePins}
                selectedPinId={selectedHomonym.id}
                onSelectPin={setSelectedHomonymId}
                highlightTalukaCode={selectedHomonym.code}
                badgeText="IDSP Week 33, 2025 — 3-way Elegaon homonym check (historical record)"
              />
              <aside className="ed-inspector">
                <span className="ed-inspector-kicker">3-Way Homonym Check</span>
                <h3>{selectedHomonym.label}</h3>
                <p>{selectedHomonym.note}</p>
                <div className="ed-pick-list">
                  {HOMONYMS.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      className={`ed-pick-btn ${selectedHomonymId === h.id ? "active" : ""} ${h.status === "match" ? "match" : ""}`}
                      onClick={() => setSelectedHomonymId(h.id)}
                    >
                      <span>{h.label}</span>
                      <small>{h.status === "match" ? "MATCH" : "Excluded"}</small>
                    </button>
                  ))}
                </div>
                <button type="button" className="btn-primary" onClick={() => navigateTo("diseases")}>
                  Explore all {curatedDiseaseEvents.length} verified IDSP events <ArrowRight size={14} />
                </button>
                <a href="https://idsp.mohfw.gov.in/" target="_blank" rel="noreferrer" className="text-cta">
                  IDSP Weekly Outbreaks Portal <ArrowUpRight size={14} />
                </a>
              </aside>
            </section>

            <div className="lf-roadmap-grid">
              <div className="lf-road-col done">
                <h4><CheckCircle2 size={15} /> Verified &amp; Live Now</h4>
                <ul>
                  <li>16 LGD talukas &amp; 1,588 reconciled revenue villages</li>
                  <li>{FACILITIES_DOC.mapped_count} health facilities ({FACILITIES_DOC.cross_repaired_count} repaired, custom SVG icons)</li>
                  <li>{ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-US")} clustered ICDS Anganwadis on map</li>
                  <li>{curatedDiseaseEvents.length} verified IDSP bulletins (2010–2026; 817/820 PDFs scanned)</li>
                  <li>{NFHS_DOC.indicator_count} NFHS-5/4 indicators (8/8 spot-checked vs fact sheet)</li>
                  <li>MoHFW RHS 2022–23: Nanded counts + 9 MH HR cadres &amp; beds</li>
                  <li>{SOURCE_COUNT} catalogued sources, {DATASET_COUNT} datasets &amp; 30/30 tests</li>
                </ul>
              </div>
              <div className="lf-road-col next">
                <h4><ShieldAlert size={15} /> Honestly Pending / Blocked</h4>
                <ul>
                  <li>NFHS-6 Maharashtra PDF (guest login on <code>nfhsiips.in</code>)</li>
                  <li>Monthly HMIS OPD/IPD tables (Dataful paywalled; free=false)</li>
                  <li>Government Ayurved College, Nanded exact campus coordinate</li>
                  <li>Remaining 57 Nanded quarantined rows &amp; 28 border points</li>
                  <li>CAG Report No. 2 of 2024 (<code>saiindia.gov.in</code> HTTP timeout)</li>
                  <li>Enable GitHub Pages after merging PR to <code>main</code></li>
                </ul>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
