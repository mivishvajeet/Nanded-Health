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
import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { FacilityIcon } from "../components/FacilityIcon";
import { buildBaselineComparison } from "../lib/analytics";
import { CATEGORY_LABELS, FACILITIES_DOC, NANDED_FACILITIES } from "../lib/facilities";
import { NANDED_TALUKA_FEATURES } from "../lib/geography";
import { navigateTo } from "../lib/router";
import rhsCapacity from "../../data/curated/indicators/rhs-2022-23-capacity.json";
import type { FacilityCategory, Lang } from "../types/atlas";

const CATEGORIES: ("all" | FacilityCategory)[] = [
  "all",
  "medical_college",
  "district_hospital",
  "women_hospital",
  "sdh",
  "chc_rh",
  "phc",
  "urban_centre",
  "blood_bank",
  "subcentre",
  "directory_hospital",
];

function ChartTip({
  active,
  payload,
  label,
  suffix = "",
}: {
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string }[];
  label?: string;
  suffix?: string;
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
          <b>
            {typeof p.value === "number" ? p.value.toLocaleString("en-IN") : p.value}
            {suffix}
          </b>
        </div>
      ))}
    </div>
  );
}

export function FacilitiesPage({ lang }: { lang: Lang }) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<"all" | FacilityCategory>("all");
  const [taluka, setTaluka] = useState("all");
  const [hrMode, setHrMode] = useState<"counts" | "vacancy">("counts");
  const [bedScope, setBedScope] = useState<"maharashtra" | "india">("maharashtra");

  const baseline = useMemo(() => buildBaselineComparison(), []);

  const hrChartData = useMemo(
    () =>
      rhsCapacity.maharashtra_hr_benchmarks.map((row) => {
        const vacancyPct =
          row.mh.sanctioned > 0
            ? Number(((Math.max(0, row.mh.vacant) / row.mh.sanctioned) * 100).toFixed(1))
            : 0;
        return {
          name: row.short_label,
          fullRole: row.role,
          inPosition: row.mh.in_position,
          vacant: Math.max(0, row.mh.vacant),
          shortfall: row.mh.shortfall && row.mh.shortfall > 0 ? row.mh.shortfall : 0,
          vacancyPct,
          sanctioned: row.mh.sanctioned,
          table: row.table,
          page: row.printed_page,
        };
      }),
    []
  );

  const bedChartData = useMemo(() => {
    const src = rhsCapacity.maharashtra_beds_rural_plus_urban[bedScope];
    return [
      { tier: "PHC", beds: src.phc, color: "#1d4d3a" },
      { tier: "CHC", beds: src.chc, color: "#2d5f78" },
      { tier: "SDH", beds: src.sdh, color: "#5e6e82" },
      { tier: "DH", beds: src.dh, color: "#b44527" },
      { tier: "Med. College", beds: src.medical_college, color: "#8d3f5b" },
    ];
  }, [bedScope]);

  const talukaChartData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of NANDED_FACILITIES) {
      if (f.subdt_lgd) counts.set(f.subdt_lgd, (counts.get(f.subdt_lgd) ?? 0) + 1);
    }
    return NANDED_TALUKA_FEATURES.map((tf) => ({
      code: tf.properties.subdistrict_lgd_code,
      name: lang === "en" ? tf.properties.name_en.replace(" (Khairgaon)", "") : tf.properties.name_mr,
      mapped: counts.get(tf.properties.subdistrict_lgd_code) ?? 0,
    })).sort((a, b) => b.mapped - a.mapped);
  }, [lang]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NANDED_FACILITIES.filter((f) => {
      if (cat !== "all" && f.category !== cat) return false;
      if (taluka !== "all" && f.subdt_lgd !== taluka) return false;
      if (!q) return true;
      return `${f.name} ${f.village_name ?? ""} ${f.spatial_taluka ?? ""} ${f.address ?? ""}`
        .toLowerCase()
        .includes(q);
    }).slice(0, 120);
  }, [query, cat, taluka]);

  const amenities = rhsCapacity.maharashtra_amenities_and_ayush;
  const toiletRows = [
    { label: "Rural Sub-Centres with separate M/F toilets", ...amenities.separate_toilets.sc },
    { label: "Rural PHCs with separate M/F toilets", ...amenities.separate_toilets.phc },
    { label: "Rural CHCs with separate M/F toilets", ...amenities.separate_toilets.chc },
    {
      label: "Rural PHCs with AYUSH facility",
      with_toilets: amenities.phcs_with_ayush.rural.with_ayush,
      total: amenities.phcs_with_ayush.rural.total,
    },
    {
      label: "Urban PHCs with AYUSH facility",
      with_toilets: amenities.phcs_with_ayush.urban.with_ayush,
      total: amenities.phcs_with_ayush.urban.total,
    },
  ];

  const activeTalukaLabel =
    taluka === "all"
      ? null
      : NANDED_TALUKA_FEATURES.find((t) => t.properties.subdistrict_lgd_code === taluka)?.properties.name_en ?? null;

  return (
    <div className="page-container">
      <div className="page-header">
        <p className="eyebrow">{lang === "en" ? "HEALTHCARE INFRASTRUCTURE & CAPACITY" : "आरोग्य पायाभूत सुविधा व क्षमता"}</p>
        <h1>
          {lang === "en"
            ? `${FACILITIES_DOC.mapped_count} verified facilities across 16 talukas`
            : `१६ तालुक्यांमधील ${FACILITIES_DOC.mapped_count} पडताळलेली केंद्रे`}
        </h1>
        <p className="page-lead">
          {lang === "en"
            ? "Compare Nanded's official counts (MoHFW Health Dynamics 2022–23, p. 104) with atlas-verified locations, inspect Maharashtra-wide staffing & bed benchmarks, and filter any hospital, PHC, blood bank or Sub-Centre."
            : "अधिकृत शासन आकडेवारीची तुलना करा, राज्यस्तरीय कर्मचारी व खाटांची स्थिती पहा आणि कोणतेही केंद्र थेट नकाशावर उघडा."}
        </p>
      </div>

      {/* Compact Official Baseline Table */}
      <div className="table-card">
        <table className="clean-table">
          <thead>
            <tr>
              <th>{lang === "en" ? "Facility Type" : "प्रकार"}</th>
              <th>RHS 2022–23</th>
              <th>{lang === "en" ? "Mapped on Atlas" : "नकाशावर"}</th>
              <th>{lang === "en" ? "Notes" : "नोंद"}</th>
            </tr>
          </thead>
          <tbody>
            {baseline.map((b) => (
              <tr key={b.id}>
                <td><strong>{lang === "en" ? b.labelEn : b.labelMr}</strong></td>
                <td>{b.rhs ?? "—"}</td>
                <td><strong>{b.mapped}</strong></td>
                <td className="muted-cell">{b.noteEn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Interactive 16-Taluka Distribution Chart */}
      <div className="table-card" style={{ marginTop: "18px", padding: "14px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>
              {lang === "en" ? "NANDED TALUKA BREAKDOWN · CLICK A BAR TO FILTER" : "नांदेड तालुका निहाय वितरण"}
            </p>
            <h2 style={{ fontSize: "1.08rem", margin: "4px 0 0" }}>
              {lang === "en" ? "Mapped facilities across all 16 talukas" : "सर्व १६ तालुक्यांमधील नकाशावरील केंद्रे"}
            </h2>
          </div>
          {activeTalukaLabel && (
            <div className="ed-toggle-pair">
              <button type="button" className="active" onClick={() => setTaluka("all")}>
                Clear: {activeTalukaLabel} ×
              </button>
            </div>
          )}
        </div>
        <div style={{ width: "100%", height: 260 }}>
          <ResponsiveContainer>
            <BarChart data={talukaChartData} margin={{ top: 8, right: 12, left: 0, bottom: 48 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" />
              <XAxis dataKey="name" angle={-35} textAnchor="end" interval={0} tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip content={<ChartTip />} />
              <Bar
                dataKey="mapped"
                name="Mapped facilities"
                isAnimationActive={false}
                radius={[4, 4, 0, 0]}
                cursor="pointer"
                onClick={(entry) => {
                  const code = (entry as unknown as { code?: string })?.code;
                  if (code) setTaluka((cur) => (cur === code ? "all" : code));
                }}
              >
                {talukaChartData.map((d) => (
                  <Cell key={d.code} fill={taluka === d.code ? "#b44527" : "#1d4d3a"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* State-Level Interactive Staffing & Vacancy Explorer */}
      <div className="table-card" style={{ marginTop: "18px", padding: "14px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap", marginBottom: "8px" }}>
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>
              {lang === "en" ? "STATE-LEVEL BENCHMARK · NOT NANDED TALUKA DATA" : "राज्यस्तरीय मानदंड · नांदेड तालुक्याची आकडेवारी नव्हे"}
            </p>
            <h2 style={{ fontSize: "1.08rem", margin: "4px 0 0" }}>
              {lang === "en"
                ? "Maharashtra Public Health Staffing (MoHFW RHS 2022–23, 9 Cadres)"
                : "महाराष्ट्र सार्वजनिक आरोग्य कर्मचारी (RHS २०२२–२३)"}
            </h2>
          </div>
          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            <div className="ed-toggle-pair" role="group" aria-label="Staffing chart mode">
              <button
                type="button"
                className={hrMode === "counts" ? "active" : ""}
                onClick={() => setHrMode("counts")}
              >
                In Position vs Vacant
              </button>
              <button
                type="button"
                className={hrMode === "vacancy" ? "active" : ""}
                onClick={() => setHrMode("vacancy")}
              >
                % Vacant vs Sanctioned
              </button>
            </div>
            <a
              href={`${rhsCapacity.pdf_url}#page=155`}
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: "0.78rem", display: "inline-flex", alignItems: "center", gap: "4px" }}
            >
              Primary PDF <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
        <p className="micro-note" style={{ margin: "0 0 10px" }}>
          {rhsCapacity.state_only_warning} Click between absolute headcounts and vacancy rates — notice rural CHCs face a <strong>67.7% specialist shortfall</strong> (337 in position vs 1,044 required under IPHS norms).
        </p>

        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            {hrMode === "counts" ? (
              <BarChart data={hrChartData} margin={{ top: 8, right: 12, left: 4, bottom: 28 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-18} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip content={<ChartTip />} />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                <Bar dataKey="inPosition" name="In Position" isAnimationActive={false} stackId="a" fill="#1d4d3a" />
                <Bar dataKey="vacant" name="Vacant (S-P)" isAnimationActive={false} stackId="a" fill="#b44527" radius={[4, 4, 0, 0]} />
              </BarChart>
            ) : (
              <BarChart data={hrChartData} margin={{ top: 8, right: 12, left: 4, bottom: 28 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-18} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 11 }} unit="%" />
                <Tooltip content={<ChartTip suffix="%" />} />
                <Bar dataKey="vacancyPct" name="% Vacant of Sanctioned" isAnimationActive={false} radius={[4, 4, 0, 0]}>
                  {hrChartData.map((d) => (
                    <Cell key={d.name} fill={d.vacancyPct >= 25 ? "#b44527" : d.vacancyPct >= 15 ? "#c96f21" : "#1d4d3a"} />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        <table className="clean-table" style={{ marginTop: "8px" }}>
          <thead>
            <tr>
              <th>{lang === "en" ? "Staff Cadre (Maharashtra)" : "पदवर्ग (महाराष्ट्र)"}</th>
              <th>{lang === "en" ? "Required" : "आवश्यक"}</th>
              <th>{lang === "en" ? "Sanctioned" : "मंजूर"}</th>
              <th>{lang === "en" ? "In Position" : "कार्यरत"}</th>
              <th>{lang === "en" ? "Vacant" : "रिक्त"}</th>
              <th>{lang === "en" ? "Source" : "स्रोत"}</th>
            </tr>
          </thead>
          <tbody>
            {rhsCapacity.maharashtra_hr_benchmarks.map((row) => (
              <tr key={row.table + row.role}>
                <td><strong>{row.role}</strong></td>
                <td>{row.mh.required !== null ? row.mh.required.toLocaleString("en-IN") : "—"}</td>
                <td>{row.mh.sanctioned.toLocaleString("en-IN")}</td>
                <td>{row.mh.in_position.toLocaleString("en-IN")}</td>
                <td>
                  <strong>{row.mh.vacant.toLocaleString("en-IN")}</strong>
                  {row.mh.shortfall !== null && row.mh.shortfall > 0 && (
                    <span className="muted-cell"> · shortfall {row.mh.shortfall.toLocaleString("en-IN")}</span>
                  )}
                </td>
                <td className="muted-cell">
                  <a href={`${rhsCapacity.pdf_url}#page=${row.pdf_page}`} target="_blank" rel="noreferrer">
                    {row.table}, p. {row.printed_page}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Beds + Basic Amenities & AYUSH Coverage */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "18px", marginTop: "18px" }}>
        <div className="table-card" style={{ padding: "14px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px", flexWrap: "wrap", marginBottom: "8px" }}>
            <div>
              <p className="eyebrow" style={{ margin: 0 }}>TABLE 38 · PRINTED P. 160 (STATE/INDIA)</p>
              <h3 style={{ margin: "3px 0 0", fontSize: "1.02rem" }}>Public Beds by Facility Tier</h3>
            </div>
            <div className="ed-toggle-pair" role="group" aria-label="Bed scope">
              <button
                type="button"
                className={bedScope === "maharashtra" ? "active" : ""}
                onClick={() => setBedScope("maharashtra")}
              >
                Maharashtra
              </button>
              <button
                type="button"
                className={bedScope === "india" ? "active" : ""}
                onClick={() => setBedScope("india")}
              >
                All-India
              </button>
            </div>
          </div>
          <div style={{ width: "100%", height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={bedChartData} layout="vertical" margin={{ top: 4, right: 16, left: 12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="tier" width={82} tick={{ fontSize: 11 }} />
                <Tooltip content={<ChartTip />} />
                <Bar dataKey="beds" name="Beds" isAnimationActive={false} radius={[0, 4, 4, 0]}>
                  {bedChartData.map((d) => (
                    <Cell key={d.tier} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="table-card" style={{ padding: "14px 16px" }}>
          <p className="eyebrow" style={{ margin: 0 }}>TABLES 39, 60 & 61 · PP. 161, 188–189 (MAHARASHTRA)</p>
          <h3 style={{ margin: "3px 0 12px", fontSize: "1.02rem" }}>Toilets, AYUSH & Rural Coverage</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "11px" }}>
            {toiletRows.map((item) => {
              const pct = Math.round((item.with_toilets / item.total) * 100);
              return (
                <div key={item.label}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", marginBottom: "4px" }}>
                    <span>{item.label}</span>
                    <strong>
                      {pct} out of 100 ({item.with_toilets.toLocaleString("en-IN")}/{item.total.toLocaleString("en-IN")})
                    </strong>
                  </div>
                  <div style={{ height: "8px", borderRadius: "4px", background: "rgba(0,0,0,0.08)", overflow: "hidden" }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        background: pct >= 85 ? "#1d4d3a" : pct >= 60 ? "#c96f21" : "#b44527",
                        transition: "width 0.3s ease",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="micro-note" style={{ marginTop: "12px", marginBottom: 0 }}>
            Rural reach (Table 60, MH): avg. <strong>{amenities.rural_coverage_norms.mh.villages_per_sc} villages</strong> per Sub-Centre,{" "}
            <strong>{amenities.rural_coverage_norms.mh.villages_per_phc}</strong> per PHC, and{" "}
            <strong>{amenities.rural_coverage_norms.mh.villages_per_chc}</strong> per CHC (vs All-India:{" "}
            {amenities.rural_coverage_norms.india.villages_per_sc} / {amenities.rural_coverage_norms.india.villages_per_phc} /{" "}
            {amenities.rural_coverage_norms.india.villages_per_chc}).
          </p>
        </div>
      </div>

      {/* Directory Filters */}
      <div className="ind-controls" style={{ marginTop: "20px" }}>
        <label className="nfhs-search wide">
          <Search size={14} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === "en" ? "Search name, village or address…" : "नाव किंवा गाव शोधा…"}
          />
        </label>
        <select className="cat-select" value={cat} onChange={(e) => setCat(e.target.value as "all" | FacilityCategory)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === "all" ? "All categories" : CATEGORY_LABELS[c][lang]}
            </option>
          ))}
        </select>
        <select className="cat-select" value={taluka} onChange={(e) => setTaluka(e.target.value)}>
          <option value="all">All 16 talukas</option>
          {NANDED_TALUKA_FEATURES.map((f) => (
            <option key={f.properties.subdistrict_lgd_code} value={f.properties.subdistrict_lgd_code}>
              {lang === "en" ? f.properties.name_en : f.properties.name_mr}
            </option>
          ))}
        </select>
      </div>

      <div className="fac-dir-grid">
        {rows.map((f) => (
          <button key={f.id} type="button" className="fac-dir-card" onClick={() => navigateTo("map", { facility: f.id })}>
            <FacilityIcon category={f.category} size={24} />
            <div className="fac-dir-info">
              <strong>{f.name}</strong>
              <small>
                {CATEGORY_LABELS[f.category][lang]} · {f.spatial_taluka ?? f.reported_taluka}
                {f.village_name ? ` · ${f.village_name}` : ""}
              </small>
              <span className="fac-dir-src">{f.source_label}</span>
            </div>
            <ArrowRight size={14} />
          </button>
        ))}
      </div>
      {rows.length >= 120 && (
        <p className="micro-note">Showing first 120 matches — narrow by taluka or category to see all.</p>
      )}
    </div>
  );
}
