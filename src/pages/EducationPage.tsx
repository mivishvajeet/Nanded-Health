import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowUpRight, Droplet, MapPin, Phone, ShieldCheck } from "lucide-react";
import { COLLEGES_DOC } from "../lib/anganwadis";
import { navigateTo } from "../lib/router";
import gmcRtiRaw from "../../data/curated/facilities/gmc-nanded-rti-2025-26.json";
import gacCharterRaw from "../../data/curated/education/gac-nanded-charter-2021.json";
import type { Lang } from "../types/atlas";

const GMC_PDF_URLS = {
  bloodbank: "https://drscgmcnanded.in/storage/uploads/pdf/licence-renewal-26-31-495fef3d061db2b94d7baa3b8c761d57.pdf",
  collegeRti: "https://drscgmcnanded.in/storage/uploads/pdf/17-babi-mahiti-college-side-new-e4d2d9b11cae1dbfbfbdf157b8f7e845.pdf",
  hospitalRti: "https://drscgmcnanded.in/storage/uploads/pdf/17-babi-hospital-ace06631cc01f19f1e58ae2d451a5b25.pdf",
  charter: "https://drscgmcnanded.in/storage/uploads/pdf/citizen-charter-24-7-fd23ee215eb3525b88db9db739be012d.pdf",
};

interface EnrichedCollege {
  aishe_code: string;
  name: string;
  discipline: string;
  ownership: string;
  affiliation: string;
  regulator?: string;
  established_year?: number;
  approved_intake?: string;
  teaching_hospital?: string;
  hospital_beds_note?: string;
  departments_count?: number;
  website?: string;
  taluka: string;
  map_allowed: boolean;
  coord_status: string;
}

const COLLEGES = COLLEGES_DOC.colleges as unknown as EnrichedCollege[];

export function EducationPage({ lang }: { lang: Lang }) {
  const [budgetYear, setBudgetYear] = useState<"fy23_24" | "fy24_25">("fy23_24");

  const budgetData = useMemo(() => {
    const heads =
      budgetYear === "fy23_24"
        ? gmcRtiRaw.budget_inr_thousands.fy_2023_24_full_year.selected_heads
        : gmcRtiRaw.budget_inr_thousands.fy_2024_25_apr_to_nov.selected_heads;
    return heads.map((h) => ({
      code: h.code,
      label: h.head.replace(/\s*\([^)]*\)/g, ""),
      Sanctioned: Number((h.sanctioned / 100).toFixed(2)), // ₹ lakh
      Spent: Number((h.spent / 100).toFixed(2)), // ₹ lakh
      remark: "remark" in h ? (h as { remark?: string }).remark : undefined,
    }));
  }, [budgetYear]);

  const bb = gmcRtiRaw.blood_centre_license;
  const charter = gmcRtiRaw.citizen_charter;
  const fy23 = gmcRtiRaw.budget_inr_thousands.fy_2023_24_full_year;
  const fy24 = gmcRtiRaw.budget_inr_thousands.fy_2024_25_apr_to_nov;

  return (
    <div className="page-container">
      <div className="page-header">
        <p className="eyebrow">{lang === "en" ? "MEDICAL & HEALTH EDUCATION" : "वैद्यकीय व आरोग्य शिक्षण"}</p>
        <h1>{lang === "en" ? "Health education institutions in Nanded" : "नांदेडमधील वैद्यकीय व आरोग्य महाविद्यालये"}</h1>
        <p className="page-lead">
          {lang === "en"
            ? "Ownership, university affiliation, and regulator recognition are kept strictly separate. Being affiliated with MUHS or SRTMU does NOT make a college government-owned."
            : "मालकी, विद्यापीठ संलग्नता आणि नियामक मान्यता स्वतंत्रपणे दर्शवली आहे."}
        </p>
      </div>

      <div className="edu-grid">
        {COLLEGES.map((c) => (
          <article key={c.aishe_code} className="edu-card">
            <div className="df-top">
              <span className={c.ownership === "government" ? "pill ok" : "pill miss"}>
                {c.ownership.replace(/_/g, " ")}
              </span>
              <code>{c.aishe_code}</code>
            </div>
            <h3>{c.name}</h3>
            <p className="edu-disc">{c.discipline}{c.established_year ? ` · Est. ${c.established_year}` : ""}</p>
            <dl className="edu-dl">
              <div><dt>Affiliation</dt><dd>{c.affiliation}</dd></div>
              {c.regulator && <div><dt>Regulator</dt><dd>{c.regulator}</dd></div>}
              {c.approved_intake && <div><dt>Approved intake</dt><dd>{c.approved_intake}</dd></div>}
              {c.teaching_hospital && <div><dt>Teaching hospital</dt><dd>{c.teaching_hospital}</dd></div>}
              {c.departments_count && <div><dt>Departments</dt><dd>{c.departments_count}</dd></div>}
            </dl>
            {c.hospital_beds_note && <div className="warn-banner">{c.hospital_beds_note}</div>}
            <div className="hm-actions">
              {c.map_allowed ? (
                <button
                  type="button"
                  className="mini-cta"
                  onClick={() => navigateTo("map", { taluka: c.taluka })}
                >
                  <MapPin size={12} /> Locate {c.taluka} on map
                </button>
              ) : (
                <small className="micro-note">Coordinate unverified/flagged — not plotted.</small>
              )}
              {c.website && (
                <a href={c.website} target="_blank" rel="noreferrer" className="text-cta">
                  Website <ArrowUpRight size={13} />
                </a>
              )}
            </div>
          </article>
        ))}
      </div>

      {/* Primary GMC Nanded Governance, Blood Bank Licence & RTI Budget */}
      <section style={{ marginTop: "32px" }} aria-labelledby="gmc-gov-heading">
        <div className="page-header" style={{ marginBottom: "14px" }}>
          <p className="eyebrow">
            {lang === "en"
              ? "PRIMARY GOVERNMENT PDFs · 2025–2026 · DR. S.C. GMC NANDED"
              : "प्राथमिक शासकीय PDF · २०२५–२०२६ · डॉ. शं. च. शासकीय वैद्यकीय महाविद्यालय"}
          </p>
          <h2 id="gmc-gov-heading" style={{ fontSize: "1.4rem", margin: "4px 0 8px" }}>
            {lang === "en"
              ? "Licensing, 24×7 Citizen Charter & Marathi RTI Budget (2210 2481)"
              : "परवाना, २४×७ नागरिक सनद आणि माहितीचा अधिकार अर्थसंकल्प (२२१० २४८१)"}
          </h2>
          <p className="page-lead">
            {lang === "en"
              ? "Extracted directly from official PDFs published at drscgmcnanded.in. Individual staff names and salaries from RTI rosters are intentionally omitted for privacy; aggregate counts and institutional budgets only."
              : "drscgmcnanded.in वरील मूळ PDF मधून घेतलेली संस्थात्मक माहिती. वैयक्तिक नावे व वेतन गोपनीयतेसाठी वगळले आहे."}
          </p>
        </div>

        <div className="edu-grid" style={{ marginBottom: "18px" }}>
          <article className="edu-card">
            <div className="df-top">
              <span className="pill ok" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                <Droplet size={11} /> Form 26G Blood Centre
              </span>
              <code>{bb.site_id}</code>
            </div>
            <h3>Licence {bb.licence_no}</h3>
            <p className="edu-disc">
              Valid <strong>{bb.valid_from}</strong> to <strong>{bb.valid_to}</strong> · Signed {bb.signed_date}
            </p>
            <dl className="edu-dl">
              <div><dt>Old licence</dt><dd>{bb.old_licence_no}</dd></div>
              <div><dt>Authority</dt><dd>{bb.issuing_authority}</dd></div>
              <div>
                <dt>Competent staff</dt>
                <dd>
                  {bb.competent_staff_counts.total} total ({bb.competent_staff_counts.medical_officers} MOs,{" "}
                  {bb.competent_staff_counts.blood_centre_technicians} techs,{" "}
                  {bb.competent_staff_counts.technical_supervisors} supervisors,{" "}
                  {bb.competent_staff_counts.registered_nurses} nurses)
                </dd>
              </div>
              <div>
                <dt>Authorized components ({bb.authorized_components.length})</dt>
                <dd>{bb.authorized_components.join(" · ")}</dd>
              </div>
            </dl>
            <div className="hm-actions">
              <a href={GMC_PDF_URLS.bloodbank} target="_blank" rel="noreferrer" className="text-cta">
                Blood Bank Licence PDF <ArrowUpRight size={13} />
              </a>
            </div>
          </article>

          <article className="edu-card">
            <div className="df-top">
              <span className="pill ok" style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                <ShieldCheck size={11} /> Citizen Charter
              </span>
              <code>{gmcRtiRaw.aishe_code}</code>
            </div>
            <h3>24×7 Services &amp; Official Contacts</h3>
            <p className="edu-disc">
              <Phone size={12} style={{ verticalAlign: "middle", marginRight: "4px" }} />
              Dean: <strong>{charter.dean_phone}</strong> · Emergency:{" "}
              <strong>{charter.emergency_phones.join(" / ")}</strong>
            </p>
            <dl className="edu-dl">
              <div><dt>24×7 mandate</dt><dd>{charter.round_the_clock_services.join(" · ")}</dd></div>
              <div><dt>General OPD</dt><dd>{charter.general_opd_departments_named.join(" · ")}</dd></div>
              <div>
                <dt>FY 2023–24 totals</dt>
                <dd>
                  ₹{(fy23.total_sanctioned / 10000).toFixed(2)} cr sanctioned · ₹{(fy23.total_spent / 10000).toFixed(2)} cr spent ·{" "}
                  <strong>₹{(fy23.total_unspent_surrendered / 10000).toFixed(2)} cr surrendered</strong>
                </dd>
              </div>
            </dl>
            <div className="hm-actions" style={{ gap: "12px", flexWrap: "wrap" }}>
              <a href={GMC_PDF_URLS.charter} target="_blank" rel="noreferrer" className="text-cta">
                Citizen Charter PDF <ArrowUpRight size={13} />
              </a>
              <a href={GMC_PDF_URLS.collegeRti} target="_blank" rel="noreferrer" className="text-cta">
                College 17-point RTI (143 pp) <ArrowUpRight size={13} />
              </a>
              <a href={GMC_PDF_URLS.hospitalRti} target="_blank" rel="noreferrer" className="text-cta">
                Hospital 17-point RTI (205 pp) <ArrowUpRight size={13} />
              </a>
            </div>
          </article>
        </div>

        <div className="viz-card">
          <div className="viz-card-head" style={{ flexWrap: "wrap", gap: "10px" }}>
            <div>
              <h3>
                {budgetYear === "fy23_24"
                  ? "GMC Nanded Budget vs Expenditure — FY 2023–24 Full Year (₹ lakh)"
                  : "GMC Nanded Budget vs Expenditure — FY 2024–25 Apr–Nov Partial Year (₹ lakh)"}
              </h3>
              <p>
                Budget head <code>2210 2481</code> transcribed visually from Marathi RTI Manual pp. 129, 131–132.
                Capital machinery <code>4210 1629</code> (FY 23–24): ₹0. Sickle Cell Unit <code>2210 E 016</code> (Nov 2024): ₹0 spent.
              </p>
            </div>
            <div className="ed-toggle-pair" role="group" aria-label="Budget fiscal year">
              <button type="button" className={budgetYear === "fy23_24" ? "active" : ""} onClick={() => setBudgetYear("fy23_24")}>
                FY 2023–24 (Full)
              </button>
              <button type="button" className={budgetYear === "fy24_25" ? "active" : ""} onClick={() => setBudgetYear("fy24_25")}>
                FY 2024–25 (Apr–Nov)
              </button>
            </div>
          </div>
          <div style={{ width: "100%", height: 295 }}>
            <ResponsiveContainer>
              <BarChart data={budgetData} margin={{ top: 8, right: 16, left: 4, bottom: 48 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" vertical={false} />
                <XAxis
                  dataKey="label"
                  angle={-22}
                  textAnchor="end"
                  interval={0}
                  height={62}
                  tick={{ fill: "var(--ed-ink-soft)", fontSize: 10.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fill: "var(--ed-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as { Sanctioned: number; Spent: number; remark?: string };
                    return (
                      <div className="recharts-custom-tip">
                        <strong>{label}</strong>
                        <div className="tip-row"><span><i style={{ background: "#2d5f78" }} />Sanctioned</span><b>₹{row.Sanctioned.toLocaleString("en-IN")} L</b></div>
                        <div className="tip-row"><span><i style={{ background: "#1d4d3a" }} />Spent</span><b>₹{row.Spent.toLocaleString("en-IN")} L</b></div>
                        {row.remark && <div className="tip-hint">{row.remark}</div>}
                      </div>
                    );
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Sanctioned" fill="#2d5f78" isAnimationActive={false} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Spent" fill="#1d4d3a" isAnimationActive={false} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="warn-banner" style={{ marginTop: "10px", marginBottom: 0 }}>
            {budgetYear === "fy23_24" ? (
              <>
                <strong>FY 2023–24 key finding:</strong> ₹658.71 lakh (<strong>₹6.59 cr</strong>) surrendered unspent, led by{" "}
                <strong>Salaries (₹5.85 cr unspent)</strong> and Contractual Services (₹47.06 L unspent). Note: the ~750 vs ~1,080 bed count conflict remains open — pages containing those numerals in the 2025 RTI PDFs were rupee budget tables, not bed rosters.
              </>
            ) : (
              <>
                <strong>FY 2024–25 (Apr–Nov 2024) notes:</strong> Materials &amp; Supplies records <strong>₹81.56 lakh transferred to Haffkine</strong>. Machinery &amp; Equipment (₹2.40 cr sanctioned) printed <em>निरंक</em> (nil spent). Minor Works grant marked locked (<em>लॉक आहे</em>). Sickle Cell Unit <code>2210 E 016</code>: ₹{fy24.sickle_cell_unit_2210_e016.office_expenses} office / ₹{fy24.sickle_cell_unit_2210_e016.materials_supplies} supplies.
              </>
            )}
          </div>
        </div>
      </section>

      {/* Government Ayurved College Nanded — 2021 Citizen Charter (Direct Primary PDF) */}
      <section style={{ marginTop: "24px" }} aria-labelledby="gac-charter-heading">
        <article className="edu-card">
          <div className="df-top">
            <span className="pill ok">Historical 2021 Citizen Charter · Direct Primary PDF</span>
            <code>AYUSH · {gacCharterRaw.pin}</code>
          </div>
          <h2 id="gac-charter-heading" style={{ fontSize: "1.18rem", margin: "4px 0" }}>
            {gacCharterRaw.institution_name}
          </h2>
          <p className="edu-disc">
            {gacCharterRaw.directorate} · Desk:{" "}
            <strong>{gacCharterRaw.contacts_institutional_only.college_phone}</strong> / Hospital:{" "}
            <strong>{gacCharterRaw.contacts_institutional_only.hospital_desk_phone}</strong>
          </p>
          <dl className="edu-dl">
            <div>
              <dt>Approved intake (2021)</dt>
              <dd>
                <strong>{gacCharterRaw.approved_intake_2021_charter.ug_bams} UG (BAMS)</strong> ·{" "}
                <strong>{gacCharterRaw.approved_intake_2021_charter.pg_md_ms_ayu} PG</strong> (
                {gacCharterRaw.approved_intake_2021_charter.pg_subjects_count} subjects) ·{" "}
                <strong>{gacCharterRaw.approved_intake_2021_charter.phd_seats} PhD</strong>
              </dd>
            </div>
            <div>
              <dt>OPD / IPD timings</dt>
              <dd>
                OPD: {gacCharterRaw.service_hours.opd_regular} (Summer: {gacCharterRaw.service_hours.opd_summer}) · IPD: {gacCharterRaw.service_hours.ipd}
              </dd>
            </div>
            <div>
              <dt>Published fees (2021)</dt>
              <dd>
                Reg. ₹{gacCharterRaw.published_fees_inr_2021.registration} · IPD ₹{gacCharterRaw.published_fees_inr_2021.ipd_per_day}/day · Diet ₹{gacCharterRaw.published_fees_inr_2021.diet_per_day}/day · Lab ₹{gacCharterRaw.published_fees_inr_2021.lab_test} · X-ray/ECG ₹{gacCharterRaw.published_fees_inr_2021.xray} · Major/Minor op ₹{gacCharterRaw.published_fees_inr_2021.major_surgery}/₹{gacCharterRaw.published_fees_inr_2021.minor_surgery} · 1st delivery free
              </dd>
            </div>
          </dl>
          <div className="warn-banner" style={{ marginBottom: "8px" }}>{gacCharterRaw.caveat}</div>
          <div className="hm-actions">
            <a href={gacCharterRaw.source_url} target="_blank" rel="noreferrer" className="text-cta">
              Direct Citizen Charter PDF (12 pp.) <ArrowUpRight size={13} />
            </a>
          </div>
        </article>
      </section>
    </div>
  );
}
