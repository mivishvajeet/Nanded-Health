import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { curatedDiseaseEvents } from "../lib/curatedData";
import { navigateTo } from "../lib/router";
import type { Lang } from "../types/atlas";

export function DiseasesPage({ lang }: { lang: Lang }) {
  const ev = curatedDiseaseEvents[0];
  const pdfHref = ev.source_evidence[0] ? `${ev.source_evidence[0].url}#page=25` : "https://idsp.mohfw.gov.in/";

  return (
    <div className="page-container">
      <div className="page-header">
        <p className="eyebrow">{lang === "en" ? "DISEASE & SURVEILLANCE" : "रोग व निगराणी"}</p>
        <h1>{lang === "en" ? "Documented outbreak records (IDSP)" : "नोंदवलेले उद्रेक अहवाल (IDSP)"}</h1>
        <p className="page-lead">
          {lang === "en"
            ? "Every record below comes from verified government surveillance bulletins. Positive laboratory samples are kept separate from reported cases, and absence of a record never means zero disease."
            : "प्रत्येक नोंद अधिकृत शासकीय निगराणी अहवालातून घेतली आहे."}
        </p>
      </div>

      <article className="disease-feature-card">
        <div className="df-top">
          <span className="pill warn-pill">Historical record · Week {ev.reporting.bulletin_week}, {ev.reporting.year}</span>
          <code>{ev.reporting.event_id}</code>
        </div>
        <h2>{ev.disease.name} — {ev.locality.village_as_reported}, {ev.locality.taluka_as_reported} taluka</h2>
        <div className="cs-nums-grid">
          <div><strong>{ev.counts.reported_cases}</strong><span>Reported cases</span></div>
          <div><strong>{ev.counts.reported_deaths}</strong><span>Deaths</span></div>
          <div><strong>{ev.counts.laboratory_samples_tested}</strong><span>Samples tested</span></div>
          <div><strong>{ev.counts.laboratory_samples_positive}</strong><span>IgM ELISA positive (not extra cases)</span></div>
        </div>
        <p>
          Matched to revenue village <b>Ilegaon Patti Bhokar (LGD 544884)</b> adjacent to cross-repaired <b>PHC Moghali</b>. Testing hub: <b>GMC Nanded</b>.
        </p>
        <div className="hm-actions">
          <button type="button" className="btn-primary" onClick={() => navigateTo("case-studies")}>
            Read full case study <ArrowRight size={14} />
          </button>
          <button type="button" className="mini-cta" onClick={() => navigateTo("map", { village: "544884" })}>
            <MapPin size={12} /> View on map
          </button>
          <a href={pdfHref} target="_blank" rel="noreferrer" className="text-cta">
            IDSP Week 33 PDF <ArrowUpRight size={13} />
          </a>
        </div>
      </article>

      <div className="pending-lead-box">
        <p className="eyebrow">
          {lang === "en" ? "PENDING PRIMARY BULLETIN CHECK · DISCOVERY LEAD" : "प्राथमिक अहवाल तपासणी बाकी · शोध नोंद"}
        </p>
        <h3>
          {lang === "en"
            ? "Fever investigation — Village Harbal (P.K.), Kandhar taluka"
            : "ताप तपासणी — गाव हरबळ (कंधार तालुका)"}
        </h3>
        <p>
          {lang === "en"
            ? "IDSP records reference a District Rapid Response Team investigation in Harbal P.K. (Kandhar), affecting patients aged 4–65 years, with 7 serum samples sent to GMC Nanded testing negative for Dengue IgM ELISA. Kept out of the curated map dataset until the exact weekly bulletin PDF, week number, case count, and page number are downloaded and verified."
            : "IDSP नोंदींमध्ये हरबळ (कंधार) येथील तपासणीचा उल्लेख आहे (वय ४–६५, ७ नमुने GMC नांदेडकडे डेंग्यू ELISA निगेटिव्ह). मूळ आठवडी PDF व पृष्ठ क्रमांक पडताळेपर्यंत ही नोंद मुख्य नकाशावर जोडलेली नाही."}
        </p>
      </div>
    </div>
  );
}
