import { useMemo, useState } from "react";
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

export function FacilitiesPage({ lang }: { lang: Lang }) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<"all" | FacilityCategory>("all");
  const [taluka, setTaluka] = useState("all");

  const baseline = useMemo(() => buildBaselineComparison(), []);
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

  return (
    <div className="page-container">
      <div className="page-header">
        <p className="eyebrow">{lang === "en" ? "HEALTHCARE INFRASTRUCTURE" : "आरोग्य पायाभूत सुविधा"}</p>
        <h1>
          {lang === "en"
            ? `${FACILITIES_DOC.mapped_count} verified facilities across 16 talukas`
            : `१६ तालुक्यांमधील ${FACILITIES_DOC.mapped_count} पडताळलेली केंद्रे`}
        </h1>
        <p className="page-lead">
          {lang === "en"
            ? "Compare official government counts (MoHFW RHS 2022–23) with mapped facilities, then filter and open any hospital, PHC, blood bank or Sub-Centre on the interactive map."
            : "अधिकृत शासन आकडेवारीची तुलना करा आणि कोणतेही केंद्र थेट नकाशावर पहा."}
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

      {/* State-Level Capacity & Staffing Context (MoHFW Health Dynamics 2022–23) */}
      <div className="table-card" style={{ marginTop: "18px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "12px", flexWrap: "wrap", padding: "12px 14px 4px" }}>
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>
              {lang === "en" ? "STATE-LEVEL BENCHMARK · NOT NANDED TALUKA DATA" : "राज्यस्तरीय मानदंड · नांदेड तालुक्याची आकडेवारी नव्हे"}
            </p>
            <h2 style={{ fontSize: "1.08rem", margin: "4px 0 0" }}>
              {lang === "en"
                ? "Maharashtra Public Staffing & Bed Capacity (MoHFW RHS 2022–23, as on 31 Mar 2023)"
                : "महाराष्ट्र सार्वजनिक कर्मचारी व खाटांची क्षमता (MoHFW RHS २०२२–२३)"}
            </h2>
          </div>
          <a
            href={rhsCapacity.pdf_url}
            target="_blank"
            rel="noreferrer"
            style={{ fontSize: "0.78rem", display: "inline-flex", alignItems: "center", gap: "4px" }}
          >
            Primary PDF (pp. 104, 134, 139, 150, 160) <ArrowUpRight size={13} />
          </a>
        </div>
        <p className="micro-note" style={{ padding: "0 14px 10px", margin: 0 }}>
          {rhsCapacity.state_only_warning}
        </p>
        <table className="clean-table">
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
                <td className="muted-cell">{row.table}, p. {row.printed_page}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "10px", padding: "12px 14px 14px", borderTop: "1px solid var(--line)" }}>
          {[
            ["PHC beds (MH)", rhsCapacity.maharashtra_beds_rural_plus_urban.maharashtra.phc],
            ["CHC beds (MH)", rhsCapacity.maharashtra_beds_rural_plus_urban.maharashtra.chc],
            ["SDH beds (MH)", rhsCapacity.maharashtra_beds_rural_plus_urban.maharashtra.sdh],
            ["DH beds (MH)", rhsCapacity.maharashtra_beds_rural_plus_urban.maharashtra.dh],
            ["Med. College beds (MH)", rhsCapacity.maharashtra_beds_rural_plus_urban.maharashtra.medical_college],
          ].map(([label, val]) => (
            <div key={label as string} style={{ padding: "8px 10px", background: "var(--paper-soft, rgba(0,0,0,0.03))", borderRadius: "6px" }}>
              <div style={{ fontSize: "0.7rem", opacity: 0.72 }}>{label}</div>
              <strong style={{ fontSize: "1.05rem" }}>{(val as number).toLocaleString("en-IN")}</strong>
            </div>
          ))}
        </div>
      </div>

      {/* Directory Filters */}
      <div className="ind-controls">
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
