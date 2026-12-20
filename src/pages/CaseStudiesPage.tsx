import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { StoryMap, type StoryArc, type StoryPin } from "../components/StoryMap";
import { getAnganwadisForTaluka } from "../lib/anganwadis";
import { curatedDiseaseEvents } from "../lib/curatedData";
import {
  FACILITIES_DOC,
  getFacilitiesForTaluka,
  getFacilityById,
} from "../lib/facilities";
import { NANDED_TALUKA_FEATURES } from "../lib/geography";
import { NFHS_INDICATORS } from "../lib/indicators";
import { navigateTo } from "../lib/router";
import type { Lang } from "../types/atlas";

interface CaseStudiesPageProps {
  lang: Lang;
  theme: "light" | "dark";
}

type StudyId = "elegaon" | "coordinates" | "paradox";

const HOMONYMS = [
  {
    id: "544664",
    label: "Elegaon · Ardhapur",
    talukaCode: "4099",
    lon: 77.386,
    lat: 19.245,
    status: "excluded" as const,
    summary: "Different taluka (Ardhapur 4099). Does not match the bulletin's Bhokar Gram Panchayat.",
    detail: "This village is a homonym only. Plotting the Week 33 bulletin here would place cases in the wrong administrative block (~36 km west of Elegaon, Bhokar).",
  },
  {
    id: "544967",
    label: "Elegaon · Dharmabad",
    talukaCode: "4104",
    lon: 77.905,
    lat: 18.882,
    status: "excluded" as const,
    summary: "Different taluka (Dharmabad 4104). Excluded during LGD + Gram Panchayat check.",
    detail: "Although located in eastern Nanded, Dharmabad's Elegaon is unrelated to Sub-Centre / PHC Moghali.",
  },
  {
    id: "544884",
    label: "Ilegaon Patti Bhokar",
    talukaCode: "4102",
    lon: 77.7127,
    lat: 19.1095,
    status: "match" as const,
    summary: "Exact match: Bhokar 4102 · SOI alias 'Elegaon' · GP ELEGAON (P.B.).",
    detail: "Directly adjacent to Moghali village (LGD 544885) and cross-repaired PHC Moghali (NIN-41860). Verified as the documented Week 33 event locality.",
  },
  {
    id: "NIN-41860",
    label: "PHC Moghali (repaired)",
    talukaCode: "4102",
    lon: 77.7127,
    lat: 19.118,
    status: "facility" as const,
    summary: "Primary Health Centre named in the bulletin — repaired from wrong Hingoli coordinate.",
    detail: "Raw NIN 2025 placed PHC Moghali at 19.72631, 77.41152 (Hingoli district, ~75 km north-west). Bharatmaps restored it into Bhokar next to Elegaon.",
  },
];

const ELEGAON_TIMELINE = [
  {
    date: "Aug 2025 · Onset",
    title: "Localized cluster reported",
    detail: "IDSP Weekly Outbreak Bulletin Week 33 logs event MH/NAN/2025/33/1525 from village Elegaon under Sub-Centre / PHC Moghali, Bhokar taluka.",
  },
  {
    date: "Aug 2025 · Lab",
    title: "6 serum samples tested",
    detail: "Reference laboratory testing (IgM ELISA) returned 6 positive out of 6 tested. Epidemiological rule: positive lab samples confirm the outbreak — they are NOT added on top of the 10 reported cases.",
  },
  {
    date: "Aug 2025 · Action",
    title: "Containment & surveillance",
    detail: "Local teams carried out house-to-house fever survey, symptomatic case management, anti-larval / vector control, and community awareness.",
  },
  {
    date: "Dec 2026 · Audit",
    title: "Village & PHC verified",
    detail: "Crosswalked to LGD 544884 (Ilegaon Patti Bhokar) and paired with cross-repaired PHC Moghali (NIN-41860) — eliminating both homonym ambiguity and the broken Hingoli pin.",
  },
];

const REPAIR_IDS = ["NIN-41860", "NIN-42443", "NIN-168254", "NIN-7679", "NIN-94402"] as const;

const PARADOX_NUMS = [
  { num: 49, short: "Vaccines (1–2y)", full: "Toddlers fully vaccinated", why: "Routine immunisation improved sharply (+24.6 pts) and now nearly matches India (76.4%)." },
  { num: 42, short: "Hospital births", full: "All institutional births", why: "Nearly 95 out of every 100 births now happen in a facility — ahead of India (88.6%)." },
  { num: 43, short: "Public births", full: "Govt hospital deliveries", why: "Strong reliance on public hospitals (+16.0 pts), outpacing both Maharashtra and India." },
  { num: 33, short: "4+ check-ups", full: "At least 4 antenatal visits", why: "Fell sharply from 70.5% to 53.5% (−17.0 pts) — well behind Maharashtra (70.3%)." },
  { num: 81, short: "Child anaemia", full: "Children 6–59 mo anaemic", why: "Climbed +22.5 pts to 76.1% — roughly 3 out of every 4 young children." },
  { num: 84, short: "Women anaemia", full: "Women 15–49 yr anaemic", why: "Rose +9.8 pts to 57.3%, higher than Maharashtra (54.2%)." },
];

interface TipEntry {
  name?: string;
  value?: number;
  color?: string;
}

function CustomChartTooltip({
  active,
  payload,
  label,
  hint,
}: {
  active?: boolean;
  payload?: TipEntry[];
  label?: string;
  hint?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="recharts-custom-tip">
      <strong>{label}</strong>
      {payload.map((entry, idx) => (
        <div key={idx} className="tip-row">
          <span>
            <i style={{ background: entry.color ?? "#1d4d3a" }} />
            {entry.name}
          </span>
          <b>{entry.value}</b>
        </div>
      ))}
      {hint && <div className="tip-hint">{hint}</div>}
    </div>
  );
}

export function CaseStudiesPage({ lang, theme }: CaseStudiesPageProps) {
  const [study, setStudy] = useState<StudyId>("elegaon");
  const [selectedHomonymId, setSelectedHomonymId] = useState("544884");
  const [selectedMetricKey, setSelectedMetricKey] = useState("cases");
  const [tlIdx, setTlIdx] = useState(0);

  const [coordMode, setCoordMode] = useState<"before" | "after">("after");
  const [selectedRepairId, setSelectedRepairId] = useState<string>("NIN-41860");
  const [selectedTalukaCode, setSelectedTalukaCode] = useState<string>("4100");

  const [selectedParadoxNum, setSelectedParadoxNum] = useState<number>(81);

  const ev = curatedDiseaseEvents[0];
  const pdfHref = ev.source_evidence[0]
    ? `${ev.source_evidence[0].url}#page=25`
    : "https://idsp.mohfw.gov.in/";

  const selectedHomonym = HOMONYMS.find((h) => h.id === selectedHomonymId) ?? HOMONYMS[2];

  const elePins: StoryPin[] = useMemo(
    () =>
      HOMONYMS.map((h) => ({
        id: h.id,
        label: h.label,
        lon: h.lon,
        lat: h.lat,
        color: h.status === "match" ? "#b84a2d" : h.status === "facility" ? "#1d4d3a" : "#707771",
        muted: h.status === "excluded",
      })),
    []
  );

  const eleMetricData = useMemo(
    () => [
      {
        key: "cases",
        name: "Reported Cases",
        value: ev.counts.reported_cases,
        fill: "#b84a2d",
        basis: "Primary bulletin count",
        explain: "10 symptomatic Chikungunya cases recorded in Elegaon, Bhokar in IDSP Week 33, 2025.",
      },
      {
        key: "deaths",
        name: "Deaths",
        value: ev.counts.reported_deaths,
        fill: "#5b645e",
        basis: "Reported mortality",
        explain: "Zero deaths reported in the Week 33 weekly summary for this event.",
      },
      {
        key: "tested",
        name: "Samples Tested",
        value: ev.counts.laboratory_samples_tested,
        fill: "#2d5f78",
        basis: "Diagnostic lab volume",
        explain: "6 serum samples were drawn for IgM ELISA testing — NOT 6 extra patients.",
      },
      {
        key: "positive",
        name: "IgM Positive",
        value: ev.counts.laboratory_samples_positive,
        fill: "#c96f21",
        basis: "Confirmed lab subset",
        explain: "All 6 tested samples returned positive for Chikungunya IgM ELISA. Never added to the 10 case total.",
      },
    ],
    [ev]
  );

  const activeEleMetric =
    eleMetricData.find((d) => d.key === selectedMetricKey) ?? eleMetricData[0];

  // Study 2: Repaired Coordinates
  const repairRecords = useMemo(
    () =>
      REPAIR_IDS.map((id) => getFacilityById(id)).filter(
        (r): r is NonNullable<typeof r> => Boolean(r && r.nin_orig_coord_flagged)
      ),
    []
  );

  const activeRepair =
    repairRecords.find((r) => r.id === selectedRepairId) ?? repairRecords[0];

  const repairPins: StoryPin[] = useMemo(
    () =>
      repairRecords.map((r) => ({
        id: r.id,
        label: r.name.replace("NDMC ", "").replace(" Municipal Hospital", ""),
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
            color: r.id === selectedRepairId ? "#b84a2d" : "#70857a",
          }))
        : [],
    [repairRecords, coordMode, selectedRepairId]
  );

  const talukaChartData = useMemo(
    () =>
      NANDED_TALUKA_FEATURES.map((f) => {
        const code = f.properties.subdistrict_lgd_code;
        const facs = getFacilitiesForTaluka(code);
        const major = facs.filter((r) => r.category !== "subcentre").length;
        const sc = facs.filter((r) => r.category === "subcentre").length;
        const repaired = facs.filter((r) => r.repaired).length;
        return {
          code,
          name: f.properties.name_en.replace(" (Khairgaon)", ""),
          fullName: f.properties.name_en,
          major,
          sc,
          total: facs.length,
          repaired,
          awc: getAnganwadisForTaluka(code)?.anganwadi_count ?? 0,
        };
      }).sort((a, b) => b.total - a.total),
    []
  );

  const activeTalukaRow =
    talukaChartData.find((t) => t.code === selectedTalukaCode) ?? talukaChartData[0];

  // Study 3: NFHS-5 Paradox
  const nfhsMap = useMemo(() => new Map(NFHS_INDICATORS.map((i) => [i.num, i])), []);
  const paradoxData = useMemo(
    () =>
      PARADOX_NUMS.map((p) => {
        const row = nfhsMap.get(p.num);
        return {
          ...p,
          nfhs4: row?.nanded_nfhs4 ?? 0,
          nfhs5: row?.nanded_nfhs5 ?? 0,
          mh: row?.mh_nfhs5_total ?? 0,
          india: row?.india_nfhs5_total ?? 0,
          delta: row?.delta ?? 0,
        };
      }),
    [nfhsMap]
  );

  const activeParadox =
    paradoxData.find((p) => p.num === selectedParadoxNum) ?? paradoxData[4];

  const heroMeta =
    study === "elegaon"
      ? {
          kicker: "CASE STUDY 01 · IDSP WEEK 33, 2025",
          title: "Finding the right Elegaon: precision inside a district outbreak record",
          dek: "How Gram Panchayat crosswalks, a repaired Primary Health Centre pin, and strict case-versus-lab counting turned one weekly bulletin row into a verifiable public record.",
        }
      : study === "coordinates"
        ? {
            kicker: "CASE STUDY 02 · SPATIAL DATA FORENSICS",
            title: "How broken government pins hid entire talukas in Nanded",
            dek: "Before cross-source repair, Hadgaon appeared to have only 2 clinics and Bhokar just 1. Cross-checking Bharatmaps and LivingAtlas restored 111 pins while keeping 89 uncertain rows quarantined.",
          }
        : {
            kicker: "CASE STUDY 03 · NFHS-5 (2019–21) VS NFHS-4 (2015–16)",
            title: "The mother & child paradox: soaring vaccines alongside worsening anaemia",
            dek: "Between 2015–16 and 2019–21, hospital births and full vaccination jumped dramatically — yet 4+ pregnancy check-ups dropped 17 points and child anaemia reached 76%.",
          };

  return (
    <div className="ed-case-page">
      {/* Editorial Deep-Pine Hero Band */}
      <section className="ed-hero-band">
        <div className="ed-hero-kicker">
          <span>{heroMeta.kicker}</span>
          <span className="pill-dark">Historical &amp; Verified Evidence</span>
        </div>
        <h1>{heroMeta.title}</h1>
        <p className="ed-hero-dek">{heroMeta.dek}</p>

        <div className="ed-hero-switcher" role="tablist" aria-label="Choose case study">
          <button
            type="button"
            role="tab"
            aria-selected={study === "elegaon"}
            className={study === "elegaon" ? "active" : ""}
            onClick={() => setStudy("elegaon")}
          >
            <span>01 · Disease Surveillance</span>
            <strong>Elegaon Chikungunya (2025)</strong>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={study === "coordinates"}
            className={study === "coordinates" ? "active" : ""}
            onClick={() => setStudy("coordinates")}
          >
            <span>02 · Geospatial Audit</span>
            <strong>111 Repaired Facility Pins</strong>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={study === "paradox"}
            className={study === "paradox" ? "active" : ""}
            onClick={() => setStudy("paradox")}
          >
            <span>03 · Population Health</span>
            <strong>Mother &amp; Child Paradox</strong>
          </button>
        </div>
      </section>

      {study === "elegaon" ? (
        <>
          {/* Clickable Key Figures */}
          <div className="ed-stat-strip" role="group" aria-label="Click a figure to inspect its definition">
            {eleMetricData.map((m) => (
              <button
                key={m.key}
                type="button"
                className={`ed-stat-cell ${selectedMetricKey === m.key ? "active" : ""} ${m.key === "cases" ? "tone-clay" : ""}`}
                onClick={() => setSelectedMetricKey(m.key)}
              >
                <strong>{m.value}</strong>
                <span>{m.name}</span>
                <small>{m.basis}</small>
              </button>
            ))}
          </div>

          {/* Embedded Real MapLibre StoryMap + Homonym Inspector */}
          <section className="ed-map-showcase">
            <StoryMap
              key="elegaon"
              theme={theme}
              pins={elePins}
              selectedPinId={selectedHomonym.id}
              onSelectPin={setSelectedHomonymId}
              focusCenter={[selectedHomonym.lon, selectedHomonym.lat]}
              focusZoom={selectedHomonym.status === "excluded" ? 10.6 : 12.1}
              highlightTalukaCode={selectedHomonym.talukaCode}
              badgeText="Click any village pin on the live vector map"
            />
            <aside className="ed-inspector">
              <span className="ed-inspector-kicker">Location Disambiguation</span>
              <h3>{selectedHomonym.label}</h3>
              <p><strong>{selectedHomonym.summary}</strong></p>
              <p>{selectedHomonym.detail}</p>

              <div className="ed-pick-list">
                {HOMONYMS.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    className={`ed-pick-btn ${selectedHomonymId === h.id ? "active" : ""} ${h.status === "match" ? "match" : ""}`}
                    onClick={() => setSelectedHomonymId(h.id)}
                  >
                    <span>{h.label}</span>
                    <small>{h.status === "match" ? "MATCH" : h.status === "facility" ? "PHC" : "Excluded"}</small>
                  </button>
                ))}
              </div>

              <div className="hm-actions">
                <button type="button" className="btn-primary" onClick={() => navigateTo("map", { village: "544884" })}>
                  <MapPin size={14} /> Open on full map
                </button>
              </div>
            </aside>
          </section>

          {/* Clickable Recharts Bar Chart + Datum Inspector */}
          <section className="ed-chart-split">
            <div className="viz-card">
              <div className="viz-card-head">
                <div>
                  <h3>Cases vs laboratory samples</h3>
                  <p>Click any bar to inspect how the weekly bulletin counts it.</p>
                </div>
              </div>
              <div style={{ width: "100%", height: 270 }}>
                <ResponsiveContainer>
                  <BarChart data={eleMetricData} margin={{ top: 10, right: 18, left: -12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: "var(--ed-ink-soft)", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: "var(--ed-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomChartTooltip hint="Click bar to inspect basis" />} />
                    <Bar
                      dataKey="value"
                      name="Count"
                      radius={[8, 8, 0, 0]}
                      onClick={(_bar, idx) => {
                        const row = eleMetricData[idx];
                        if (row) setSelectedMetricKey(row.key);
                      }}
                      cursor="pointer"
                    >
                      {eleMetricData.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={entry.fill}
                          fillOpacity={selectedMetricKey === entry.key ? 1 : 0.42}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <aside className="ed-datum-panel">
              <span className="ed-inspector-kicker">Selected Measure</span>
              <strong className="big-num">{activeEleMetric.value}</strong>
              <h4>{activeEleMetric.name}</h4>
              <p>{activeEleMetric.explain}</p>
              <a href={pdfHref} target="_blank" rel="noreferrer" className="text-cta inline-link">
                Open IDSP Week 33 Bulletin ({ev.source_evidence[0]?.locator}) <ArrowUpRight size={14} />
              </a>
            </aside>
          </section>

          {/* Interactive Editorial Timeline */}
          <section className="viz-card">
            <div className="viz-card-head">
              <div>
                <h3>Event &amp; verification timeline</h3>
                <p>Select any milestone to read what occurred and what was audited.</p>
              </div>
            </div>
            <div className="ed-timeline-rail">
              {ELEGAON_TIMELINE.map((step, idx) => (
                <button
                  key={step.date}
                  type="button"
                  className={tlIdx === idx ? "ed-tl-node active" : "ed-tl-node"}
                  onClick={() => setTlIdx(idx)}
                >
                  <i className="tl-dot" />
                  <span>{step.date}</span>
                  <strong>{step.title}</strong>
                </button>
              ))}
            </div>
            <div className="ed-tl-card">{ELEGAON_TIMELINE[tlIdx].detail}</div>
          </section>

          {/* Airy 2-Column Editorial Prose */}
          <div className="ed-prose-grid">
            <div>
              <span className="ed-inspector-kicker">Response &amp; Context</span>
              <h3>Why precise mapping changes action</h3>
              <p>
                Local health teams documented house-to-house fever screening, serum sampling, vector-control activities, and community awareness. Linking the report to Bhokar’s <b>Ilegaon Patti Bhokar (LGD 544884)</b> rather than its Ardhapur or Dharmabad homonyms keeps surveillance records aligned with the real catchment of <b>PHC Moghali</b>.
              </p>
            </div>
            <div>
              <span className="ed-inspector-kicker">Limitations &amp; Sources</span>
              <h3>What this bulletin does not establish</h3>
              <ul>
                <li>No household or population-tested denominator is published, so community attack rate cannot be calculated.</li>
                <li>Historical August 2025 summary — not a live or ongoing outbreak alert.</li>
                <li>No individual patient line lists are published here.</li>
              </ul>
              <button type="button" className="text-cta" onClick={() => navigateTo("resources")}>
                Browse full source record in Resources Library <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </>
      ) : study === "coordinates" ? (
        <>
          <div className="ed-stat-strip">
            <div className="ed-stat-cell tone-pine"><strong>{FACILITIES_DOC.mapped_count}</strong><span>Verified mapped pins</span><small>Up from 335 in v1</small></div>
            <div className="ed-stat-cell tone-clay"><strong>{FACILITIES_DOC.cross_repaired_count}</strong><span>Broken coordinates fixed</span><small>Via Bharatmaps &amp; LivingAtlas</small></div>
            <div className="ed-stat-cell"><strong>{FACILITIES_DOC.cross_verified_count}</strong><span>Multi-source verified</span><small>Cross-checked across mirrors</small></div>
            <div className="ed-stat-cell"><strong>{FACILITIES_DOC.flagged_unmapped_count}</strong><span>Quarantined rows</span><small>Kept off map — never guessed</small></div>
          </div>

          <section className="ed-map-showcase">
            <StoryMap
              key="coordinates"
              theme={theme}
              pins={repairPins}
              arcs={repairArcs}
              selectedPinId={selectedRepairId}
              onSelectPin={setSelectedRepairId}
              badgeText={coordMode === "before" ? "Before: faulty raw NIN 2025 coordinates" : "After: dashed arcs from old NIN pin → verified campus"}
            />
            <aside className="ed-inspector">
              <div className="ed-toggle-pair" role="group" aria-label="Before and after toggle">
                <button type="button" className={coordMode === "before" ? "active" : ""} onClick={() => setCoordMode("before")}>
                  Before (Raw)
                </button>
                <button type="button" className={coordMode === "after" ? "active" : ""} onClick={() => setCoordMode("after")}>
                  After (Fixed)
                </button>
              </div>
              <h3>{activeRepair?.name}</h3>
              <p>
                Moved from faulty raw coordinate{" "}
                <code>
                  {activeRepair?.nin_orig_coord_flagged?.[1].toFixed(4)},{" "}
                  {activeRepair?.nin_orig_coord_flagged?.[0].toFixed(4)}
                </code>{" "}
                to verified village <b>{activeRepair?.village_name}</b> ({activeRepair?.spatial_taluka}).
              </p>
              <div className="ed-pick-list">
                {repairRecords.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={selectedRepairId === r.id ? "ed-pick-btn active" : "ed-pick-btn"}
                    onClick={() => setSelectedRepairId(r.id)}
                  >
                    <span>{r.name.replace("NDMC ", "").replace(" Municipal Hospital", "")}</span>
                    <small>{r.spatial_taluka}</small>
                  </button>
                ))}
              </div>
              <button type="button" className="btn-primary" onClick={() => navigateTo("map", { facility: selectedRepairId })}>
                <MapPin size={14} /> Inspect arc on full map
              </button>
            </aside>
          </section>

          <section className="ed-chart-split">
            <div className="viz-card">
              <div className="viz-card-head">
                <div>
                  <h3>Facilities mapped across all 16 talukas</h3>
                  <p>Click any taluka bar to inspect its hospitals, Sub-Centres, repairs, and Anganwadis.</p>
                </div>
              </div>
              <div style={{ width: "100%", height: 380 }}>
                <ResponsiveContainer>
                  <BarChart data={talukaChartData} layout="vertical" margin={{ top: 4, right: 20, left: 26, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" horizontal={false} />
                    <XAxis type="number" tick={{ fill: "var(--ed-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis dataKey="name" type="category" width={92} tick={{ fill: "var(--ed-ink)", fontSize: 11.5 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomChartTooltip hint="Click bar to inspect taluka" />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar
                      dataKey="major"
                      stackId="a"
                      name="Hospitals / PHC / Urban"
                      fill="#1d4d3a"
                      cursor="pointer"
                      onClick={(_bar, idx) => {
                        const row = talukaChartData[idx];
                        if (row) setSelectedTalukaCode(row.code);
                      }}
                    />
                    <Bar
                      dataKey="sc"
                      stackId="a"
                      name="Sub-Centres"
                      fill="#7fb194"
                      radius={[0, 6, 6, 0]}
                      cursor="pointer"
                      onClick={(_bar, idx) => {
                        const row = talukaChartData[idx];
                        if (row) setSelectedTalukaCode(row.code);
                      }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <aside className="ed-datum-panel">
              <span className="ed-inspector-kicker">Selected Taluka</span>
              <strong className="big-num">{activeTalukaRow.total}</strong>
              <h4>{activeTalukaRow.fullName}</h4>
              <p>
                Includes <b>{activeTalukaRow.major}</b> hospitals/PHCs/urban centres,{" "}
                <b>{activeTalukaRow.sc}</b> Sub-Centres,{" "}
                <b>{activeTalukaRow.repaired}</b> cross-repaired pins, and{" "}
                <b>{activeTalukaRow.awc}</b> verified ICDS Anganwadis.
              </p>
              <button type="button" className="btn-primary" onClick={() => navigateTo("map", { taluka: activeTalukaRow.fullName })}>
                <MapPin size={14} /> Explore {activeTalukaRow.name}
              </button>
            </aside>
          </section>
        </>
      ) : (
        <>
          <section className="ed-chart-split">
            <div className="viz-card">
              <div className="viz-card-head">
                <div>
                  <h3>Nanded (2015–16 vs 2019–21) compared with Maharashtra &amp; India</h3>
                  <p>Click any group of bars to read what the shift means for families.</p>
                </div>
              </div>
              <div style={{ width: "100%", height: 360 }}>
                <ResponsiveContainer>
                  <BarChart data={paradoxData} margin={{ top: 10, right: 16, left: -10, bottom: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" vertical={false} />
                    <XAxis dataKey="short" tick={{ fill: "var(--ed-ink)", fontSize: 11.5 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fill: "var(--ed-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomChartTooltip hint="Click bar group for details" />} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="nfhs4" name="Nanded 2015–16" fill="#c7c1b3" radius={[4, 4, 0, 0]} cursor="pointer" onClick={(_bar, idx) => { const r = paradoxData[idx]; if (r) setSelectedParadoxNum(r.num); }} />
                    <Bar dataKey="nfhs5" name="Nanded 2019–21" fill="#1d4d3a" radius={[4, 4, 0, 0]} cursor="pointer" onClick={(_bar, idx) => { const r = paradoxData[idx]; if (r) setSelectedParadoxNum(r.num); }} />
                    <Bar dataKey="mh" name="Maharashtra" fill="#2d5f78" radius={[4, 4, 0, 0]} cursor="pointer" onClick={(_bar, idx) => { const r = paradoxData[idx]; if (r) setSelectedParadoxNum(r.num); }} />
                    <Bar dataKey="india" name="India" fill="#b8844c" radius={[4, 4, 0, 0]} cursor="pointer" onClick={(_bar, idx) => { const r = paradoxData[idx]; if (r) setSelectedParadoxNum(r.num); }} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <aside className="ed-datum-panel">
              <span className="ed-inspector-kicker">Selected Indicator</span>
              <strong className="big-num">{activeParadox.nfhs5}%</strong>
              <h4>{activeParadox.full}</h4>
              <p>
                About <b>{Math.round(activeParadox.nfhs5)} out of every 100</b> in Nanded (2019–21), compared to{" "}
                <b>{activeParadox.nfhs4}%</b> in 2015–16, <b>{activeParadox.mh}%</b> in Maharashtra, and{" "}
                <b>{activeParadox.india}%</b> across India.
              </p>
              <p>{activeParadox.why}</p>
              <button type="button" className="text-cta" onClick={() => navigateTo("indicators")}>
                Explore all 104 indicators <ArrowRight size={14} />
              </button>
            </aside>
          </section>
          <p className="micro-note">
            Source: NFHS-5 (2019–21) &amp; NFHS-4 (2015–16) District/State fact sheet CSV mirror. District-wide household estimates only — never downscaled to villages. 53.5% (4+ ANC) and 76.1% (child anaemia) independently corroborated by NHSRC India.
          </p>
        </>
      )}
    </div>
  );
}
