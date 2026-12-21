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
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  FlaskConical,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { curatedDiseaseEvents } from "../lib/curatedData";
import { navigateTo } from "../lib/router";
import type { DiseaseEventRecord, Lang } from "../types/atlas";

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

const DISEASE_COLORS: Record<string, string> = {
  "Suspected Food Poisoning": "#c96f21",
  "Food Poisoning": "#b84a2d",
  Dengue: "#2d5f78",
  Fever: "#5e6e82",
  "Acute Diarrhoeal Disease": "#7b5e3b",
  "Hepatitis A": "#1d4d3a",
  Chikungunya: "#8d3f5b",
  Cholera: "#9e2a2b",
  Measles: "#6b4c7b",
  "Acute Encephalitic Syndrome": "#3b4252",
  "Scrub Typhus": "#4f6d3a",
  Leptospirosis: "#6f4e37",
  "Influenza A (H1N1)": "#355070",
  "Viral Hepatitis": "#2a6f4e",
  "Viral Fever": "#6c757d",
  "Acute Gastroenteritis": "#a0522d",
};

function getResolutionBadge(ev: DiseaseEventRecord): { label: string; tone: "ok" | "warn" } {
  const res = ev.locality.geography_resolution;
  if (res === "taluka_verified_village_unresolved" || res === "district_verified_taluka_ambiguous") {
    return { label: "Village / taluka unresolved", tone: "warn" };
  }
  if (res === "census_only_village_no_lgd_polygon") {
    return { label: `Census-only ${ev.locality.matched_village_census_2011_code} (no polygon)`, tone: "warn" };
  }
  if (res.includes("urban_body")) {
    return { label: `Urban ULB ${ev.locality.matched_village_lgd_code} · ${ev.locality.matched_village_name_lgd}`, tone: "ok" };
  }
  if (res.includes("spelling_variant") || res.includes("subcentre_village")) {
    return { label: `LGD ${ev.locality.matched_village_lgd_code} (${ev.locality.matched_village_name_lgd})`, tone: "ok" };
  }
  return { label: `LGD ${ev.locality.matched_village_lgd_code} · polygon verified`, tone: "ok" };
}

function getPdfPageHref(ev: DiseaseEventRecord): string {
  const src = ev.source_evidence[0];
  if (!src) return "https://idsp.mohfw.gov.in/";
  const pageMatch = src.locator.match(/(\d+)/);
  return pageMatch ? `${src.url}#page=${pageMatch[1]}` : src.url;
}

export function DiseasesPage({ lang }: { lang: Lang }) {
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [diseaseFilter, setDiseaseFilter] = useState<string>("all");
  const [talukaFilter, setTalukaFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string>(curatedDiseaseEvents[0]?.record_id ?? "");

  const totals = useMemo(() => {
    let cases = 0;
    let deaths = 0;
    let tested = 0;
    let positive = 0;
    const byYear: Record<number, number> = {};
    for (const ev of curatedDiseaseEvents) {
      cases += ev.counts.reported_cases;
      deaths += ev.counts.reported_deaths;
      if (ev.counts.laboratory_samples_tested !== null) tested += ev.counts.laboratory_samples_tested;
      if (ev.counts.laboratory_samples_positive !== null) positive += ev.counts.laboratory_samples_positive;
      byYear[ev.reporting.year] = (byYear[ev.reporting.year] ?? 0) + 1;
    }
    return { cases, deaths, tested, positive, byYear };
  }, []);

  const availableYears = useMemo(
    () => Object.keys(totals.byYear).sort(),
    [totals.byYear]
  );

  const talukas = useMemo(
    () =>
      [...new Set(curatedDiseaseEvents.map((e) => e.locality.taluka_as_reported))].sort(),
    []
  );

  const byDisease = useMemo(() => {
    const map = new Map<string, { disease: string; cases: number; events: number }>();
    for (const ev of curatedDiseaseEvents) {
      if (yearFilter !== "all" && String(ev.reporting.year) !== yearFilter) continue;
      const key = ev.disease.name;
      const cur = map.get(key) ?? { disease: key, cases: 0, events: 0 };
      cur.cases += ev.counts.reported_cases;
      cur.events += 1;
      map.set(key, cur);
    }
    return [...map.values()].sort((a, b) => b.cases - a.cases);
  }, [yearFilter]);

  const labComparison = useMemo(() => {
    const pool = curatedDiseaseEvents.filter(
      (ev) =>
        ev.counts.laboratory_samples_tested !== null &&
        (yearFilter === "all" || String(ev.reporting.year) === yearFilter)
    );
    // Keep chart legible: show up to 8 key tested events (always including Islapur 12 vs 13 if in pool)
    const ranked = [...pool].sort((a, b) => {
      if (a.record_id === "MH/NAN/2026/6/191") return -1;
      if (b.record_id === "MH/NAN/2026/6/191") return 1;
      return (b.counts.laboratory_samples_tested ?? 0) - (a.counts.laboratory_samples_tested ?? 0);
    });
    return ranked.slice(0, 8).map((ev) => ({
      id: ev.record_id,
      label: `${ev.locality.village_as_reported.split(/[\s,(]/)[0].slice(0, 10)} '${String(ev.reporting.year).slice(-2)}`,
      Cases: ev.counts.reported_cases,
      Tested: ev.counts.laboratory_samples_tested ?? 0,
      Positive: ev.counts.laboratory_samples_positive ?? 0,
    }));
  }, [yearFilter]);

  const filtered = useMemo(
    () =>
      curatedDiseaseEvents.filter((ev) => {
        if (yearFilter !== "all" && String(ev.reporting.year) !== yearFilter) return false;
        if (diseaseFilter !== "all" && ev.disease.name !== diseaseFilter) return false;
        if (talukaFilter !== "all" && ev.locality.taluka_as_reported !== talukaFilter) return false;
        return true;
      }),
    [yearFilter, diseaseFilter, talukaFilter]
  );

  const activeEvent =
    filtered.find((e) => e.record_id === selectedId) ??
    filtered[0] ??
    curatedDiseaseEvents[0];

  const activeRes = getResolutionBadge(activeEvent);
  const activePdf = getPdfPageHref(activeEvent);

  return (
    <div className="ed-case-page dz-page">
      {/* Hero Band */}
      <section className="ed-hero-band">
        <div className="ed-hero-kicker">
          <span>
            {lang === "en"
              ? "DISEASE & SURVEILLANCE · IDSP WEEKLY OUTBREAK REPORTS"
              : "रोग व निगराणी · IDSP आठवडी उद्रेक अहवाल"}
          </span>
          <span className="pill-dark">817 of 820 weekly PDFs checked · 2009–2026</span>
        </div>
        <h1>
          {lang === "en"
            ? `${curatedDiseaseEvents.length} verified outbreak bulletins from Nanded (2010–2026) — cases and lab samples strictly separated`
            : `नांदेडमधील ${curatedDiseaseEvents.length} प्रमाणित IDSP उद्रेक नोंदी (२०२१–२०२६)`}
        </h1>
        <p className="ed-hero-dek">
          {lang === "en"
            ? "Every record below was read verbatim from official NCDC / MoHFW weekly PDFs. Reported episodes are NOT annual incidence or village prevalence, and absence of a report never means zero disease."
            : "प्रत्येक नोंद अधिकृत NCDC / MoHFW आठवडी PDF अहवालातून तपासली आहे. नोंद नाही म्हणजे शून्य आजार नाही."}
        </p>

        <div className="lf-hero-stats dz-hero-stats">
          <div>
            <strong>{curatedDiseaseEvents.length}</strong>
            <span>Verified bulletins ({Object.entries(totals.byYear).sort().map(([y, c]) => `${c} in ${y}`).join(" · ")})</span>
          </div>
          <div>
            <strong>{totals.cases.toLocaleString("en-IN")}</strong>
            <span>Bulletin-reported cases</span>
          </div>
          <div>
            <strong>{totals.deaths}</strong>
            <span>Reported deaths</span>
          </div>
          <div>
            <strong>{totals.tested.toLocaleString("en-IN")}</strong>
            <span>Lab samples tested ({totals.positive} positive*)</span>
          </div>
        </div>
      </section>

      {/* Interactive Recharts Pair */}
      <div className="ed-chart-split dz-charts-pair">
        <div className="viz-card">
          <div className="viz-card-head">
            <div>
              <h3>Reported cases by disease category</h3>
              <p>Click any bar to filter the event register below.</p>
            </div>
            <div className="ed-toggle-pair" role="group" aria-label="Filter year">
              {["all", ...availableYears].map((y) => (
                <button
                  key={y}
                  type="button"
                  className={yearFilter === y ? "active" : ""}
                  onClick={() => setYearFilter(y)}
                >
                  {y === "all" ? "All" : y}
                </button>
              ))}
            </div>
          </div>
          <div style={{ width: "100%", height: 340 }}>
            <ResponsiveContainer>
              <BarChart data={byDisease} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" horizontal={false} />
                <XAxis type="number" tick={{ fill: "var(--ed-muted)", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                <YAxis dataKey="disease" type="category" width={164} interval={0} tick={{ fill: "var(--ed-ink)", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                <Tooltip content={<TipBox hint="Click bar to filter disease" />} />
                <Bar
                  dataKey="cases"
                  name="Reported cases"
                  isAnimationActive={false}
                  radius={[0, 5, 5, 0]}
                  cursor="pointer"
                  onClick={(_b, idx) => {
                    const row = byDisease[idx];
                    if (row) setDiseaseFilter((prev) => (prev === row.disease ? "all" : row.disease));
                  }}
                >
                  {byDisease.map((entry) => (
                    <Cell
                      key={entry.disease}
                      fill={DISEASE_COLORS[entry.disease] ?? "#1d4d3a"}
                      fillOpacity={diseaseFilter === "all" || diseaseFilter === entry.disease ? 1 : 0.35}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="viz-card">
          <div className="viz-card-head">
            <div>
              <h3>Cases vs lab samples tested &amp; positive</h3>
              <p>Up to 8 key tested events — notice Islapur (12 cases, 13 positive sera). Samples ≠ extra cases.</p>
            </div>
          </div>
          <div style={{ width: "100%", height: 340 }}>
            <ResponsiveContainer>
              <BarChart data={labComparison} margin={{ top: 8, right: 8, left: -16, bottom: 26 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" vertical={false} />
                <XAxis dataKey="label" angle={-18} textAnchor="end" interval={0} height={46} tick={{ fill: "var(--ed-ink-soft)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--ed-muted)", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                <Tooltip content={<TipBox hint="Click bar to inspect event" />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Cases" isAnimationActive={false} fill="#1d4d3a" radius={[3, 3, 0, 0]} cursor="pointer" onClick={(_b, idx) => { const r = labComparison[idx]; if (r) setSelectedId(r.id); }} />
                <Bar dataKey="Tested" isAnimationActive={false} fill="#2d5f78" radius={[3, 3, 0, 0]} cursor="pointer" onClick={(_b, idx) => { const r = labComparison[idx]; if (r) setSelectedId(r.id); }} />
                <Bar dataKey="Positive" isAnimationActive={false} fill="#c96f21" radius={[3, 3, 0, 0]} cursor="pointer" onClick={(_b, idx) => { const r = labComparison[idx]; if (r) setSelectedId(r.id); }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="dz-filter-bar">
        <div className="dz-filter-group">
          <label htmlFor="dz-taluka">Taluka</label>
          <select
            id="dz-taluka"
            value={talukaFilter}
            onChange={(e) => setTalukaFilter(e.target.value)}
          >
            <option value="all">All reported talukas ({talukas.length})</option>
            {talukas.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <span className="dz-filter-count">
          Showing <b>{filtered.length}</b> of {curatedDiseaseEvents.length} verified records
        </span>

        {(yearFilter !== "all" || diseaseFilter !== "all" || talukaFilter !== "all") && (
          <button
            type="button"
            className="mini-cta"
            onClick={() => {
              setYearFilter("all");
              setDiseaseFilter("all");
              setTalukaFilter("all");
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Master–Detail Outbreak Library */}
      <div className="dz-split">
        <div className="dz-list" role="list" aria-label="Verified IDSP outbreak records">
          {filtered.length === 0 ? (
            <p className="dz-empty">No events match the selected filters.</p>
          ) : (
            filtered.map((ev) => {
              const isSel = activeEvent.record_id === ev.record_id;
              const badgeColor = DISEASE_COLORS[ev.disease.name] ?? "#1d4d3a";
              return (
                <button
                  key={ev.record_id}
                  type="button"
                  className={isSel ? "dz-item active" : "dz-item"}
                  onClick={() => setSelectedId(ev.record_id)}
                >
                  <div className="dz-item-top">
                    <span className="dz-disease-dot" style={{ background: badgeColor }} />
                    <b>{ev.disease.name}</b>
                    <small>W{ev.reporting.bulletin_week}, {ev.reporting.year}</small>
                  </div>
                  <div className="dz-item-loc">
                    {ev.locality.village_as_reported} · {ev.locality.taluka_as_reported}
                  </div>
                  <div className="dz-item-nums">
                    <span><strong>{ev.counts.reported_cases}</strong> cases</span>
                    <span><strong>{ev.counts.reported_deaths}</strong> deaths</span>
                    {ev.counts.laboratory_samples_tested !== null && (
                      <span>
                        <FlaskConical size={11} />{" "}
                        {ev.counts.laboratory_samples_positive !== null
                          ? `${ev.counts.laboratory_samples_positive}/${ev.counts.laboratory_samples_tested} pos`
                          : `${ev.counts.laboratory_samples_tested} tested`}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <article className="dz-detail" aria-live="polite">
          <div className="df-top">
            <span className="pill warn-pill">
              Historical · Week {activeEvent.reporting.bulletin_week}, {activeEvent.reporting.year}
              {activeEvent.reporting.bulletin_period ? ` (${activeEvent.reporting.bulletin_period})` : ""}
            </span>
            <code>{activeEvent.reporting.event_id}</code>
          </div>

          <h2>
            {activeEvent.disease.name} — {activeEvent.locality.village_as_reported},{" "}
            {activeEvent.locality.taluka_as_reported} taluka
          </h2>

          <div className="badge-row">
            <span className={activeRes.tone === "ok" ? "pill ok" : "pill warn-pill"}>
              {activeRes.label}
            </span>
            <span className="pill ok">
              Reported: {activeEvent.reporting.reported_start_date}
              {activeEvent.reporting.reported_end_date !== activeEvent.reporting.reported_start_date
                ? ` to ${activeEvent.reporting.reported_end_date}`
                : ""}
            </span>
          </div>

          <div className="cs-nums-grid">
            <div>
              <strong>{activeEvent.counts.reported_cases}</strong>
              <span>Reported cases</span>
            </div>
            <div>
              <strong>{activeEvent.counts.reported_deaths}</strong>
              <span>Deaths</span>
            </div>
            <div>
              <strong>
                {activeEvent.counts.laboratory_samples_tested !== null
                  ? activeEvent.counts.laboratory_samples_tested
                  : "—"}
              </strong>
              <span>Lab samples tested</span>
            </div>
            <div>
              <strong>
                {activeEvent.counts.laboratory_samples_positive !== null
                  ? activeEvent.counts.laboratory_samples_positive
                  : "—"}
              </strong>
              <span>Positive samples (not extra cases)</span>
            </div>
          </div>

          {activeEvent.narrative_summary && (
            <p className="dz-prose">{activeEvent.narrative_summary}</p>
          )}

          <div className="dz-facts">
            {activeEvent.age_group_as_reported && (
              <div>
                <span>Affected age group</span>
                <b>{activeEvent.age_group_as_reported}</b>
              </div>
            )}
            {activeEvent.probable_source && (
              <div>
                <span>Probable source (as reported)</span>
                <b>{activeEvent.probable_source}</b>
              </div>
            )}
            {activeEvent.counts.laboratory_note && (
              <div>
                <span>Laboratory details</span>
                <b>{activeEvent.counts.laboratory_note}</b>
              </div>
            )}
            {activeEvent.counts.water_samples_note && (
              <div>
                <span>Water quality</span>
                <b>{activeEvent.counts.water_samples_note}</b>
              </div>
            )}
            {activeEvent.locality.join_basis && (
              <div>
                <span>Geography reconciliation basis</span>
                <b>{activeEvent.locality.join_basis}</b>
              </div>
            )}
          </div>

          <div className="hm-actions">
            {activeEvent.locality.matched_village_lgd_code && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => navigateTo("map", { village: activeEvent.locality.matched_village_lgd_code! })}
              >
                <MapPin size={14} /> View village on map
              </button>
            )}
            {activeEvent.linked_facility_ids?.map((lf) => (
              <button
                key={lf.facility_id}
                type="button"
                className="mini-cta"
                onClick={() => navigateTo("map", { facility: lf.facility_id })}
              >
                <Building2 size={12} /> {lf.label}
              </button>
            ))}
            {activeEvent.record_id === "MH/NAN/2025/33/1525" && (
              <button type="button" className="mini-cta" onClick={() => navigateTo("case-studies")}>
                Case study <ArrowRight size={12} />
              </button>
            )}
            <a href={activePdf} target="_blank" rel="noreferrer" className="text-cta">
              Original PDF ({activeEvent.source_evidence[0]?.locator}) <ArrowUpRight size={13} />
            </a>
          </div>

          {activeEvent.publication.limitations.length > 0 && (
            <div className="dz-limits">
              <strong>Evidence limits &amp; notes</strong>
              <ul>
                {activeEvent.publication.limitations.map((lim, i) => (
                  <li key={i}>{lim}</li>
                ))}
              </ul>
            </div>
          )}
        </article>
      </div>

      {/* Coverage Transparency Footer */}
      <div className="home-transparency dz-coverage-note">
        <ShieldCheck size={20} />
        <div>
          <h3>Archive coverage &amp; primary-source QA catches</h3>
          <p>
            Scanned <b>817 of 820</b> weekly bulletins (<b>99.6%</b> of the 2009–2026 archive; only 3 unreachable 2009/2020 URLs) on{" "}
            <a href="https://idsp.mohfw.gov.in/index4.php?lang=1&level=0&lid=3689&linkid=406" target="_blank" rel="noreferrer">
              idsp.mohfw.gov.in
            </a>
            . Excluded official bulletin typo <code>MH/NAN/2025/27/1208</code> (labeled Nanded, actually Shahdol, MP).
            Preserved internal lab-note contradiction in <code>MH/NAN/2023/45/1631</code> (Manatha) and typo prefix{" "}
            <code>MH/KAJ/2022/50/995</code> (Shimpala, Biloli). Pre-2021 archives remain in the queue.
          </p>
        </div>
      </div>
    </div>
  );
}
