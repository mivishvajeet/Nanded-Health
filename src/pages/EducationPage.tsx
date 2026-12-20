import { ArrowUpRight, MapPin } from "lucide-react";
import { COLLEGES_DOC } from "../lib/anganwadis";
import { navigateTo } from "../lib/router";
import type { Lang } from "../types/atlas";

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
    </div>
  );
}
