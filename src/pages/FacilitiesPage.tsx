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
import hmisRaw from "../../data/curated/activity/nanded-hmis-2017-19.json";
import supportRaw from "../../data/curated/context/nanded-support-layers.json";
import yatra2026Raw from "../../data/curated/facilities/nanded-2026-authorised-health-institutions.json";
import choVacancy2026Raw from "../../data/curated/facilities/nanded-subcentre-cho-vacancy-2026.json";
import choRecon2025Raw from "../../data/curated/facilities/subcentre-cho-map-reconciliation.json";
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
  const [hmisMode, setHmisMode] = useState<"utilization" | "maternal">("utilization");
  const [choTab, setChoTab] = useState<"vac2026" | "recon2025">("vac2026");
  const [showAllYatra, setShowAllYatra] = useState(false);

  const tierCompareData = useMemo(
    () => [
      { tier: "District Hosp.", "RHS 2022–23": 1, "Yatra Apr 2026": 1 },
      { tier: "Sub-District Hosp.", "RHS 2022–23": 4, "Yatra Apr 2026": 9 },
      { tier: "Rural Hosp. / CHC (R)", "RHS 2022–23": 14, "Yatra Apr 2026": 11 },
    ],
    []
  );

  const yatraRows = useMemo(
    () => (showAllYatra ? yatra2026Raw.records : yatra2026Raw.records.slice(0, 10)),
    [showAllYatra]
  );

  const choVacChartData = useMemo(
    () =>
      Object.entries(choVacancy2026Raw.comparison_to_2025.by_taluka)
        .map(([name, vals]) => ({
          taluka: name,
          vacancies: vals.vacancy_entries,
          matched2025: vals.exact_2025_matches,
        }))
        .sort((a, b) => b.vacancies - a.vacancies),
    []
  );

  const hmisByNum = useMemo(
    () => new Map(hmisRaw.indicators.map((i) => [i.num, i])),
    []
  );

  const hmisChartData = useMemo(() => {
    if (hmisMode === "utilization") {
      return [
        { label: "Allopathic OPD", "2017–18": hmisByNum.get(170)?.nanded_2017_18 ?? 0, "2018–19 (p)": hmisByNum.get(170)?.nanded_2018_19 ?? 0 },
        { label: "AYUSH OPD", "2017–18": hmisByNum.get(171)?.nanded_2017_18 ?? 0, "2018–19 (p)": hmisByNum.get(171)?.nanded_2018_19 ?? 0 },
        { label: "IPD Admissions", "2017–18": hmisByNum.get(169)?.nanded_2017_18 ?? 0, "2018–19 (p)": hmisByNum.get(169)?.nanded_2018_19 ?? 0 },
        { label: "Dental OPD", "2017–18": hmisByNum.get(180)?.nanded_2017_18 ?? 0, "2018–19 (p)": hmisByNum.get(180)?.nanded_2018_19 ?? 0 },
      ];
    }
    return [
      { label: "Public deliv.", "2017–18": hmisByNum.get(19)?.nanded_2017_18 ?? 0, "2018–19 (p)": hmisByNum.get(19)?.nanded_2018_19 ?? 0 },
      { label: "Private deliv.", "2017–18": hmisByNum.get(22)?.nanded_2017_18 ?? 0, "2018–19 (p)": hmisByNum.get(22)?.nanded_2018_19 ?? 0 },
      { label: "Fully imm. 9–11m", "2017–18": hmisByNum.get(138)?.nanded_2017_18 ?? 0, "2018–19 (p)": hmisByNum.get(138)?.nanded_2018_19 ?? 0 },
      { label: "Minor ops", "2017–18": hmisByNum.get(175)?.nanded_2017_18 ?? 0, "2018–19 (p)": hmisByNum.get(175)?.nanded_2018_19 ?? 0 },
      { label: "Major ops", "2017–18": hmisByNum.get(174)?.nanded_2017_18 ?? 0, "2018–19 (p)": hmisByNum.get(174)?.nanded_2018_19 ?? 0 },
    ];
  }, [hmisMode, hmisByNum]);

  const supportChartData = useMemo(
    () =>
      supportRaw.talukas.map((t) => ({
        name: t.taluka.replace(" (Khairgaon)", ""),
        toilets: (t as { public_toilet?: number }).public_toilet ?? 0,
        waste:
          ((t as { waste_processing_plant?: number }).waste_processing_plant ?? 0) +
          ((t as { dumpsite?: number }).dumpsite ?? 0) +
          ((t as { landfill?: number }).landfill ?? 0),
        vet: (t as { veterinary_hospital?: number }).veterinary_hospital ?? 0,
        tribal_cci:
          ((t as { tribal_welfare_school?: number }).tribal_welfare_school ?? 0) +
          ((t as { child_care_institute?: number }).child_care_institute ?? 0),
      })),
    []
  );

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
            ? `${FACILITIES_DOC.mapped_count} mapped facilities across 16 talukas`
            : `१६ तालुक्यांमधील ${FACILITIES_DOC.mapped_count} नकाशावर दाखवलेली केंद्रे`}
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

      {/* Historical HMIS FY 2017–18 & 2018–19 Apr–Dec Provisional Activity */}
      <div className="table-card" style={{ marginTop: "18px", padding: "14px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap", marginBottom: "8px" }}>
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>
              {lang === "en"
                ? "HISTORICAL ACTIVITY · HMIS FY 2017–18 & 2018–19 (APR–DEC PROVISIONAL)"
                : "ऐतिहासिक कामगिरी · HMIS २०१७–१८ व २०१८–१९ (एप्रिल–डिसेंबर तात्पुरते)"}
            </p>
            <h2 style={{ fontSize: "1.08rem", margin: "4px 0 0" }}>
              {lang === "en"
                ? "Nanded District OPD, IPD, Surgeries & Deliveries (54 paired indicators)"
                : "नांदेड जिल्हा OPD, IPD, शस्त्रक्रिया आणि प्रसूती"}
            </h2>
          </div>
          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            <div className="ed-toggle-pair" role="group" aria-label="HMIS chart view">
              <button type="button" className={hmisMode === "utilization" ? "active" : ""} onClick={() => setHmisMode("utilization")}>
                OPD &amp; IPD
              </button>
              <button type="button" className={hmisMode === "maternal" ? "active" : ""} onClick={() => setHmisMode("maternal")}>
                Deliveries, Imm. &amp; Ops
              </button>
            </div>
            <a href="https://github.com/dhavalpotdar/Analyzing-HMIS-Data-Maharashtra" target="_blank" rel="noreferrer" style={{ fontSize: "0.78rem", display: "inline-flex", alignItems: "center", gap: "4px" }}>
              HMIS Mirror <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
        <div className="warn-banner" style={{ marginBottom: "10px" }}>
          <strong>Historical snapshot only — NOT current 2025–26 activity.</strong> {hmisRaw.warning}{" "}
          Data-quality flags preserved verbatim: <strong>FBMDR = 0</strong> despite 16–21 reported maternal deaths;{" "}
          <strong>hysterectomy % of major ops dropped 26.3% → 0.1%</strong> (reporting shift).
        </div>
        <div className="cs-nums-grid" style={{ marginBottom: "12px", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
          <div><strong>{((hmisByNum.get(172)?.nanded_2018_19 ?? 0) / 1e6).toFixed(2)}M</strong><span>Total OPD (2018–19 p.)</span></div>
          <div><strong>{(hmisByNum.get(169)?.nanded_2018_19 ?? 0).toLocaleString("en-IN")}</strong><span>IPD Admissions</span></div>
          <div><strong>{(hmisByNum.get(27)?.nanded_2018_19 ?? 0).toLocaleString("en-IN")}</strong><span>Reported Deliveries (85 home)</span></div>
          <div><strong>{(hmisByNum.get(174)?.nanded_2018_19 ?? 0).toLocaleString("en-IN")} / {(hmisByNum.get(175)?.nanded_2018_19 ?? 0).toLocaleString("en-IN")}</strong><span>Major / Minor Ops</span></div>
          <div><strong>{hmisByNum.get(34)?.nanded_2018_19 ?? 0}% / {hmisByNum.get(35)?.nanded_2018_19 ?? 0}%</strong><span>C-section (Pub / Pvt)</span></div>
        </div>
        <div style={{ width: "100%", height: 260 }}>
          <ResponsiveContainer>
            <BarChart data={hmisChartData} margin={{ top: 8, right: 16, left: 8, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
              <Tooltip content={<ChartTip />} />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="2017–18" fill="#5e6e82" isAnimationActive={false} radius={[4, 4, 0, 0]} />
              <Bar dataKey="2018–19 (p)" fill="#1d4d3a" isAnimationActive={false} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="micro-note" style={{ marginTop: "6px", marginBottom: 0 }}>
          FY 2018–19 Apr–Dec provisional Nanded vs Maharashtra: Maternal deaths {hmisByNum.get(68)?.nanded_2018_19} (FBMDR: {hmisByNum.get(69)?.nanded_2018_19} vs MH {hmisByNum.get(69)?.mh_2018_19}) · Infant deaths {hmisByNum.get(189)?.nanded_2018_19} (fever {hmisByNum.get(194)?.nanded_2018_19}%, asphyxia {hmisByNum.get(191)?.nanded_2018_19}%, pneumonia {hmisByNum.get(192)?.nanded_2018_19}%, sepsis {hmisByNum.get(190)?.nanded_2018_19}%, diarrhoea {hmisByNum.get(193)?.nanded_2018_19}%).
        </p>
      </div>

      {/* WASH, Waste, Veterinary & Tribal-School Context Layers */}
      <div className="table-card" style={{ marginTop: "18px", padding: "14px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: "8px", marginBottom: "8px" }}>
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>
              {lang === "en"
                ? "ONE HEALTH, WASH & CONTEXT · DUCKDB ST_WITHIN CLIPPED"
                : "पाणी, स्वच्छता, पशुवैद्यकीय आणि आदिवासी शाळा संदर्भ"}
            </p>
            <h2 style={{ fontSize: "1.08rem", margin: "4px 0 0" }}>
              {lang === "en"
                ? `${supportRaw.total_count} spatially verified support points across 16 talukas`
                : `१६ तालुक्यांमधील ${supportRaw.total_count} पडताळलेली पूरक केंद्रे`}
            </h2>
          </div>
          <span className="micro-note">
            Separate from the {FACILITIES_DOC.mapped_count} core human-health facilities
          </span>
        </div>
        <div className="cs-nums-grid" style={{ marginBottom: "10px", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
          <div><strong>{supportRaw.counts_by_layer.waste_processing_plant}</strong><span>SBM Waste Plants</span></div>
          <div><strong>{supportRaw.counts_by_layer.public_toilet}</strong><span>SBM Public Toilets</span></div>
          <div><strong>{supportRaw.counts_by_layer.veterinary_hospital}</strong><span>Veterinary Hospitals</span></div>
          <div><strong>{supportRaw.counts_by_layer.dumpsite + supportRaw.counts_by_layer.landfill}</strong><span>Dumpsites / Landfills ({supportRaw.counts_by_layer.dumpsite}+{supportRaw.counts_by_layer.landfill})</span></div>
          <div><strong>{supportRaw.counts_by_layer.tribal_welfare_school} / {supportRaw.counts_by_layer.child_care_institute}</strong><span>Tribal Schools / CCI</span></div>
        </div>
        <div style={{ width: "100%", height: 290 }}>
          <ResponsiveContainer>
            <BarChart data={supportChartData} margin={{ top: 4, right: 12, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" />
              <XAxis dataKey="name" angle={-35} textAnchor="end" interval={0} height={64} tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip content={<ChartTip />} />
              <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="waste" name="Waste / Dumpsites / Landfills" stackId="s" fill="#8c6239" isAnimationActive={false} />
              <Bar dataKey="toilets" name="SBM Public Toilets" stackId="s" fill="#2d5f78" isAnimationActive={false} />
              <Bar dataKey="vet" name="Veterinary Hospitals" stackId="s" fill="#1d4d3a" isAnimationActive={false} />
              <Bar dataKey="tribal_cci" name="Tribal Schools & CCI" stackId="s" fill="#b44527" isAnimationActive={false} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="micro-note" style={{ marginTop: "6px", marginBottom: 0 }}>
          Zero-coverage national layers checked (not missing bugs): <code>Bhuvan_SISDP_Anganwadis = 0</code> and <code>GatiShakti_Palna_Creches = 0</code> inside Nanded (we use our verified 4,121-point ICDS Anganwadi register instead). The 1 Child Care Institute record omits personal/contact details.
        </p>
      </div>

      {/* 2026 Secondary/Tertiary Hospital Classification Comparison (Yatra Apr 2026 vs RHS 2022–23) */}
      <div className="table-card" style={{ marginTop: "18px", padding: "14px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap", marginBottom: "8px" }}>
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>
              {lang === "en"
                ? "ADMINISTRATIVE CORROBORATION · APRIL 2026 vs RHS 2022–23"
                : "प्रशासकीय पडताळणी · एप्रिल २०२६ विरुद्ध RHS २०२२–२३"}
            </p>
            <h2 style={{ fontSize: "1.08rem", margin: "4px 0 0" }}>
              {lang === "en"
                ? "2026 Authorised Hospitals: 1 DH, 9 SDHs & 11 RHs (21 named institutions)"
                : "२०२६ अधिकृत रुग्णालये: १ DH, ९ SDH आणि ११ RH (२१ संस्था)"}
            </h2>
          </div>
          <a href={yatra2026Raw.source_url} target="_blank" rel="noreferrer" style={{ fontSize: "0.78rem", display: "inline-flex", alignItems: "center", gap: "4px" }}>
            Maharashtra Yatra 2026 PDF <ArrowUpRight size={13} />
          </a>
        </div>
        <div className="warn-banner" style={{ marginBottom: "12px" }}>
          <strong>Authorised-doctor annexure only — NOT a bed/service inspection or GR.</strong> Talukas stay blank where unstated in the source PDF. Compared against MoHFW RHS 2022–23 / NIN 2025, <strong>4 Rural Hospitals appear as SDHs</strong> (Biloli, Himayatnagar, Kandhar, Loha), <strong>3 PHCs appear as RHs</strong> (Ardhapur, Malegaon, Kundalwadi), and a new <strong>SDH Wadi</strong> appears (pending primary GR confirmation before changing map icons).
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: "16px", alignItems: "start" }}>
          <div style={{ width: "100%", height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={tierCompareData} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" />
                <XAxis dataKey="tier" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip content={<ChartTip />} />
                <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="RHS 2022–23" fill="#5e6e82" isAnimationActive={false} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Yatra Apr 2026" fill="#b44527" isAnimationActive={false} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Institution (source name)</th>
                  <th>2026 Type</th>
                  <th>NIN 2025 cross-note</th>
                  <th>Row</th>
                </tr>
              </thead>
              <tbody>
                {yatraRows.map((rec) => {
                  const noteMap: Record<string, string> = {
                    "SDH-BILOLI": "RH in NIN 2025",
                    "SDH-HIMAYATNAGAR": "RH in NIN 2025",
                    "SDH-KANDHAR": "RH in NIN 2025",
                    "SDH-LOHA": "RH in NIN 2025",
                    "SDH-WADI": "Not in NIN 2025",
                    "RH-ARDHAPUR": "PHC in NIN 2025",
                    "RH-MALEGAON": "PHC in NIN 2025",
                    "RH-KUNDALWADI": "PHC in NIN 2025",
                  };
                  return (
                    <tr key={rec.facility_id}>
                      <td><strong>{rec.name}</strong></td>
                      <td>{rec.facility_type}</td>
                      <td className="muted-cell">{noteMap[rec.facility_id] ?? "Matches tier"}</td>
                      <td><code>p.9 #{rec.source_row}</code></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div style={{ marginTop: "8px", textAlign: "right" }}>
              <div className="ed-toggle-pair" style={{ display: "inline-flex" }}>
                <button type="button" className={showAllYatra ? "active" : ""} onClick={() => setShowAllYatra((v) => !v)}>
                  {showAllYatra ? "Show top 10 (DH + 9 SDHs)" : "Show all 21 institutions"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Nov 2026 Ayushman Arogya Mandir Sub-Centre CHO Vacancies & Feb 2025 Building Audit */}
      <div className="table-card" style={{ marginTop: "18px", padding: "14px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", flexWrap: "wrap", marginBottom: "8px" }}>
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>
              {lang === "en"
                ? "SUB-CENTRE STAFFING · NHM MAHARASHTRA (NOV 2026) & ZP ROSTER (FEB 2025)"
                : "उपकेंद्र कर्मचारी · NHM महाराष्ट्र (नोव्हेंबर २०२६) व जिल्हा परिषद यादी"}
            </p>
            <h2 style={{ fontSize: "1.08rem", margin: "4px 0 0" }}>
              {lang === "en"
                ? "35 of 39 advertised CHO vacancies (89.7%) sit in Kinwat & Mahur"
                : "३९ पैकी ३५ CHO रिक्त पदे (८९.७%) किनवट आणि माहूरमध्ये"}
            </h2>
          </div>
          <div className="ed-toggle-pair" role="group" aria-label="CHO dataset view">
            <button type="button" className={choTab === "vac2026" ? "active" : ""} onClick={() => setChoTab("vac2026")}>
              Nov 2026 Vacancies (39)
            </button>
            <button type="button" className={choTab === "recon2025" ? "active" : ""} onClick={() => setChoTab("recon2025")}>
              Feb 2025 Map Audit (39)
            </button>
          </div>
        </div>
        <div className="warn-banner" style={{ marginBottom: "12px" }}>
          <strong>Not a facility-closure list or district vacancy rate.</strong> {choVacancy2026Raw.interpretation} Keep strictly separate from the <strong>377 functional Sub-Centres</strong> (MoHFW RHS 2022–23). Coordinates are <code>null</code> (unmapped until independently verified).
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: "16px", alignItems: "start" }}>
          <div style={{ width: "100%", height: 230 }}>
            <ResponsiveContainer>
              <BarChart data={choVacChartData} layout="vertical" margin={{ top: 4, right: 18, left: 10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.08)" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="taluka" width={72} tick={{ fontSize: 11 }} />
                <Tooltip content={<ChartTip />} />
                <Legend verticalAlign="top" height={28} wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="vacancies" name="Nov 2026 CHO vacancies" fill="#b44527" isAnimationActive={false} radius={[0, 4, 4, 0]} />
                <Bar dataKey="matched2025" name="Exact 2025 match" fill="#1d4d3a" isAnimationActive={false} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ maxHeight: "235px", overflowY: "auto", overflowX: "auto" }}>
            {choTab === "vac2026" ? (
              <table className="clean-table">
                <thead>
                  <tr>
                    <th>Sub-Centre</th>
                    <th>Taluka</th>
                    <th>Parent PHC</th>
                    <th>2025 match</th>
                  </tr>
                </thead>
                <tbody>
                  {choVacancy2026Raw.records.map((r) => (
                    <tr key={r.record_id}>
                      <td><strong>{r.name}</strong></td>
                      <td>{r.taluka}</td>
                      <td className="muted-cell">{r.parent_phc}</td>
                      <td>
                        <span className={r.crosswalk_2025.match_type === "exact_name_and_taluka" ? "pill ok" : "pill miss"}>
                          {r.crosswalk_2025.match_type === "exact_name_and_taluka" ? "Match" : "Review"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="clean-table">
                <thead>
                  <tr>
                    <th>Sub-Centre</th>
                    <th>Taluka</th>
                    <th>Area / Bldg</th>
                    <th>Map join</th>
                  </tr>
                </thead>
                <tbody>
                  {choRecon2025Raw.records.map((r) => (
                    <tr key={r.record_id}>
                      <td><strong>{r.name}</strong></td>
                      <td>{r.taluka}</td>
                      <td className="muted-cell">{r.area_type} · {r.building_status}</td>
                      <td>
                        <span className={r.map_reconciliation.status === "exact_name_and_taluka_match" ? "pill ok" : "pill miss"}>
                          {r.map_reconciliation.status === "exact_name_and_taluka_match" ? "Exact" : "Review"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
        <p className="micro-note" style={{ marginTop: "8px", marginBottom: 0 }}>
          Feb 2025 NHM ZP Nanded CHO roster reconciliation: <strong>{choRecon2025Raw.comparison.exact_matches} exact matches</strong> and <strong>{choRecon2025Raw.comparison.manual_review_candidates} manual-review candidates</strong> across 376 mapped Sub-Centres (39/39 own building; 10 tribal, 29 non-tribal).{" "}
          <a href={choVacancy2026Raw.source_url} target="_blank" rel="noreferrer" className="inline-link">Nov 2026 PDF <ArrowUpRight size={12} /></a> ·{" "}
          <a href={choRecon2025Raw.source.url} target="_blank" rel="noreferrer" className="inline-link">Feb 2025 PDF <ArrowUpRight size={12} /></a>
        </p>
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
