import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { FacilityIcon } from "../components/FacilityIcon";
import { buildBaselineComparison } from "../lib/analytics";
import { CATEGORY_LABELS, FACILITIES_DOC, NANDED_FACILITIES } from "../lib/facilities";
import { NANDED_TALUKA_FEATURES } from "../lib/geography";
import { navigateTo } from "../lib/router";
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
            ? `${FACILITIES_DOC.mapped_count} mapped facilities across 16 talukas`
            : `१६ तालुक्यांमधील ${FACILITIES_DOC.mapped_count} नकाशावर दाखवलेली केंद्रे`}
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
