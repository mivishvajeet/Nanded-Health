import { ArrowRight } from "lucide-react";
import { ANGANWADI_DOC } from "../lib/anganwadis";
import { curatedDiseaseEvents } from "../lib/curatedData";
import { FACILITIES_DOC } from "../lib/facilities";
import { NFHS_DOC } from "../lib/indicators";
import { navigateTo } from "../lib/router";
import sourcesRaw from "../../data/catalog/sources.json";
import type { Lang } from "../types/atlas";

const SOURCE_COUNT = (sourcesRaw as { sources: unknown[] }).sources.length;

export function AboutPage({ lang }: { lang: Lang }) {
  return (
    <div className="page-container narrow">
      <div className="page-header">
        <p className="eyebrow">{lang === "en" ? "ABOUT & METHODOLOGY" : "माहिती व कार्यपद्धती"}</p>
        <h1>{lang === "en" ? "How Nanded Health Atlas handles public data" : "नांदेड आरोग्य नकाशाची कार्यपद्धती"}</h1>
        <p className="page-lead">
          {lang === "en"
            ? "An independent, evidence-backed public-data atlas built for residents, students, journalists, researchers, and policymakers."
            : "नागरिक, विद्यार्थी, पत्रकार, संशोधक आणि धोरणकर्त्यांसाठी पुराव्यांवर आधारित नकाशा."}
        </p>
      </div>

      <section className="about-block">
        <h2>Core data rules</h2>
        <ul className="about-list">
          <li><b>Missing data is never zero:</b> Blank bed counts, unmatched village joins, and suppressed NFHS-5 rows (&lt;25 cases) stay explicit nulls or dashes.</li>
          <li><b>No silent merges:</b> Different survey years (2011 Census, 2015–16 NFHS-4, 2019–21 NFHS-5, 2022–23 RHS, 2025 NIN) remain clearly labelled.</li>
          <li><b>Conflicts stay visible:</b> Example — Dr. S.C. GMC Nanded bed disclosures vary (~750 vs ~1,080 across sources); both are noted rather than choosing silently.</li>
          <li><b>Never invent coordinates:</b> {FACILITIES_DOC.flagged_unmapped_count} uncertain facility pins and {ANGANWADI_DOC.quarantined_outside_talukas} out-of-district Anganwadi points stay quarantined instead of guessed.</li>
          <li><b>No patient data:</b> Only institutional, aggregate, and officially published surveillance summaries are included.</li>
          <li><b>No watermarks or leaked keys:</b> Maps use keyless OpenFreeMap vector tiles (with Esri Light/Dark Gray fallback).</li>
        </ul>
      </section>

      <section className="about-block">
        <h2>Current coverage at a glance</h2>
        <div className="cs-nums-grid">
          <div><strong>{SOURCE_COUNT}</strong><span>Registered sources (incl. 10 PubMed)</span></div>
          <div><strong>{FACILITIES_DOC.mapped_count}</strong><span>Mapped facilities ({FACILITIES_DOC.cross_repaired_count} repaired)</span></div>
          <div><strong>{curatedDiseaseEvents.length}</strong><span>Verified IDSP events (2010–26)</span></div>
          <div><strong>{ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")}</strong><span>Verified Anganwadis</span></div>
          <div><strong>{NFHS_DOC.indicator_count} + 93</strong><span>NFHS-5 + provisional NFHS-6</span></div>
        </div>
        <button type="button" className="text-cta" onClick={() => navigateTo("resources")}>
          Browse full Sources &amp; Resources library <ArrowRight size={14} />
        </button>
      </section>

      <section className="about-block">
        <h2>What still needs deeper verification</h2>
        <ul className="about-list">
          <li>NFHS-6 (2023–24) Nanded provisional CSV (93 rows; anaemia omitted) added alongside primary NFHS-5; official IIPS Maharashtra District Compendium remains behind guest login on <code>nfhsiips.in</code> (primary PDF spot-check queued).</li>
          <li>Dr. S.C. GMC Nanded Blood Centre Form 26G licence (2026–2031), Citizen Charter, and Marathi RTI budget <code>2210 2481</code> transcribed from 2025–26 PDFs; ~750 vs ~1,080 bed count conflict remains open.</li>
          <li>Historical Maharashtra HMIS FY 2017–18 &amp; 2018–19 (Apr–Dec provisional) 54 paired indicators added; current 2024–26 monthly HMIS OPD/IPD tables and SHSRC reports remain pending.</li>
          <li>285 WASH, waste, veterinary, tribal-school, and child-care context points clipped via DuckDB <code>ST_Within</code> (separate from the {FACILITIES_DOC.mapped_count} core facilities).</li>
          <li>Complete 2009–2026 IDSP scan: 817 of 820 weekly PDFs checked (99.6%; 3 unreachable 2009/2020 URLs remain); 60 verified Nanded records extracted (excluding Shahdol MP typo <code>MH/NAN/2025/27/1208</code>, Pune/Bhandara &lsquo;Nanded&rsquo; villages, and Parbhani/Latur GMC-lab mentions).</li>
          <li>Authoritative coordinates for the {FACILITIES_DOC.flagged_unmapped_count} quarantined facilities (incl. 28 non-Nanded border points, duplicate RH Naigaon in Mukhed, Kalambar &amp; Rahati homonyms) and Government Ayurved College Nanded.</li>
          <li>Row-level diff against <code>Nanded-Health-Research.zip</code> (not present in workspace).</li>
        </ul>
      </section>
    </div>
  );
}
