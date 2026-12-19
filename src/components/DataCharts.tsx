import { useMemo, useState } from "react";
import { buildBaselineComparison, buildTalukaMetrics } from "../lib/analytics";
import { formatInteger } from "../lib/villages";
import type { Lang } from "../types/atlas";

interface DataChartsProps {
  lang: Lang;
  selectedTaluka: string | null;
  onSelectTaluka: (nameEn: string) => void;
  onJumpElegaon: () => void;
}

type TalukaChartMetric = "total" | "phc_hosp" | "subcentres" | "pop2011";

const chartText = {
  en: {
    sectionEyebrow: "DISTRICT ANALYTICS & AUDIT",
    sectionTitle: "Coverage, taluka distribution & data integrity",
    sectionSub:
      "Every chart derives directly from curated public sources. Click any taluka bar to zoom the map.",
    talukaCardTitle: "All 16 talukas compared",
    metricTotal: "Mapped",
    metricPhcHosp: "Hosp + PHC",
    metricSc: "Sub-Centres",
    metricPop: "2011 Pop",
    popCaveat: "*Historical Census 2011 rural village sum; excludes NWCMC/towns.",
    baselineCardTitle: "MoHFW RHS 2022–23 vs mapped pins",
    baselineSub: "Track = official RHS 2022–23 district count (p. 104). Bar = spatially audited NIN 2025 pins.",
    auditCardTitle: "Spatial audit & source transparency",
    ninAuditTitle: "NIN 2025 Health Facilities (506 Nanded/bbox rows)",
    ninVerified: "Verified unique",
    ninShared: "Shared coord.",
    ninMismatch: "Taluka mismatch (quarantined)",
    ninOutside: "Outside Nanded (quarantined)",
    lgdAuditTitle: "LGD Revenue Villages (1,660 raw rows)",
    lgdMatched: "Matched LGD ∩ C11 ∩ DataMeet",
    lgdOnly: "LGD only (pop null)",
    lgdFragments: "Split parts dissolved",
    lgdNull: "Unassigned / urban parcels",
    elegaonTitle: "IDSP Week 33 · Elegaon (Bhokar)",
    elegaonCases: "Reported cases",
    elegaonDeaths: "Deaths",
    elegaonSamples: "Lab samples tested (IgM ELISA +)",
    elegaonNote: "6 positive samples are laboratory tests, NOT 6 additional cases.",
    elegaonBtn: "Inspect Elegaon on map",
  },
  mr: {
    sectionEyebrow: "जिल्हा विश्लेषण व पडताळणी",
    sectionTitle: "व्याप्ती, तालुका तुलना व माहितीची विश्वासार्हता",
    sectionSub:
      "प्रत्येक आलेख प्रमाणित सार्वजनिक स्रोतांवर आधारित आहे. नकाशावर झूम करण्यासाठी कोणत्याही तालुक्यावर क्लिक करा.",
    talukaCardTitle: "सर्व १६ तालुक्यांची तुलना",
    metricTotal: "एकूण केंद्रे",
    metricPhcHosp: "रुग्णालय+PHC",
    metricSc: "उपकेंद्रे",
    metricPop: "२०११ लोकसंख्या",
    popCaveat: "*ऐतिहासिक जनगणना २०११ ग्रामीण गावांची बेरीज (शहरी वॉर्ड वगळून).",
    baselineCardTitle: "MoHFW RHS 2022–23 विरुद्ध नकाशावरील नोंदी",
    baselineSub: "राखाडी पट्टी = अधिकृत RHS 2022–23 संख्या. हिरवी पट्टी = अवकाशीय पडताळलेली NIN 2025 केंद्रे.",
    auditCardTitle: "अवकाशीय तपासणी व पारदर्शकता",
    ninAuditTitle: "NIN 2025 आरोग्य केंद्रे (५०६ नोंदी)",
    ninVerified: "पडताळलेले स्थान",
    ninShared: "सामायिक स्थान",
    ninMismatch: "तालुका विसंगती (वगळले)",
    ninOutside: "जिल्ह्याबाहेर (वगळले)",
    lgdAuditTitle: "LGD महसूल गावे (१,६६० मूळ नोंदी)",
    lgdMatched: "LGD ∩ C11 ∩ DataMeet जुळणी",
    lgdOnly: "फक्त LGD",
    lgdFragments: "विलीनीकरण केलेले भाग",
    lgdNull: "शहरी / विना-कोड क्षेत्रे",
    elegaonTitle: "IDSP आठवडा ३३ · एलगाव (भोकर)",
    elegaonCases: "नोंदवलेली प्रकरणे",
    elegaonDeaths: "मृत्यू",
    elegaonSamples: "तपासलेले नमुने (IgM ELISA +)",
    elegaonNote: "६ सकारात्मक नमुने ही प्रयोगशाळा तपासणी आहे, अतिरिक्त ६ प्रकरणे नाहीत.",
    elegaonBtn: "नकाशावर एलगाव पहा",
  },
} as const;

export function DataCharts({
  lang,
  selectedTaluka,
  onSelectTaluka,
  onJumpElegaon,
}: DataChartsProps) {
  const [metric, setMetric] = useState<TalukaChartMetric>("total");
  const t = chartText[lang];

  const talukaMetrics = useMemo(() => buildTalukaMetrics(), []);
  const baselineRows = useMemo(() => buildBaselineComparison(), []);

  const sortedTalukas = useMemo(() => {
    const getVal = (r: (typeof talukaMetrics)[number]) => {
      switch (metric) {
        case "total":
          return r.facilities_total;
        case "phc_hosp":
          return r.hospitals_count + r.phc_urban_count;
        case "subcentres":
          return r.subcentres_count;
        case "pop2011":
          return r.pop_2011_village_sum;
      }
    };
    return [...talukaMetrics]
      .map((r) => ({ row: r, value: getVal(r) }))
      .sort((a, b) => b.value - a.value);
  }, [talukaMetrics, metric]);

  const maxTalukaVal = Math.max(...sortedTalukas.map((x) => x.value), 1);

  return (
    <section className="analytics-band" aria-label={t.sectionTitle}>
      <div className="analytics-head">
        <div>
          <p className="eyebrow">{t.sectionEyebrow}</p>
          <h2>{t.sectionTitle}</h2>
        </div>
        <p className="analytics-sub">{t.sectionSub}</p>
      </div>

      <div className="analytics-grid">
        {/* Card 1: 16 Taluka Interactive Bar Chart */}
        <article className="chart-card">
          <div className="chart-card-head">
            <h3>{t.talukaCardTitle}</h3>
            <div className="segmented" role="group" aria-label="Chart metric">
              {(
                [
                  ["total", t.metricTotal],
                  ["phc_hosp", t.metricPhcHosp],
                  ["subcentres", t.metricSc],
                  ["pop2011", t.metricPop],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={metric === id}
                  className={metric === id ? "active" : ""}
                  onClick={() => setMetric(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="taluka-bars">
            {sortedTalukas.map(({ row, value }) => {
              const pct = Math.max((value / maxTalukaVal) * 100, 2);
              const isSelected = selectedTaluka?.toLowerCase() === row.name_en.toLowerCase();
              return (
                <button
                  key={row.subdt_lgd}
                  type="button"
                  className={isSelected ? "bar-row selected" : "bar-row"}
                  onClick={() => onSelectTaluka(row.name_en)}
                >
                  <span className="bar-label">
                    {lang === "en" ? row.name_en : row.name_mr}
                  </span>
                  <span className="bar-track">
                    <span className="bar-fill" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="bar-value">
                    {metric === "pop2011"
                      ? `${formatInteger(Math.round(value / 1000), lang)}k`
                      : formatInteger(value, lang)}
                  </span>
                </button>
              );
            })}
          </div>
          {metric === "pop2011" && <p className="chart-footnote">{t.popCaveat}</p>}
        </article>

        {/* Card 2: Official RHS 2022-23 vs Mapped Pins */}
        <article className="chart-card">
          <div className="chart-card-head">
            <h3>{t.baselineCardTitle}</h3>
          </div>
          <p className="chart-card-sub">{t.baselineSub}</p>

          <div className="coverage-bars">
            {baselineRows.map((row) => {
              const denom = row.rhs ?? Math.max(row.mapped, 1);
              const pct = Math.min(Math.round((row.mapped / denom) * 100), 100);
              return (
                <div key={row.id} className="cov-row">
                  <div className="cov-top">
                    <span className="cov-name">{lang === "en" ? row.labelEn : row.labelMr}</span>
                    <span className="cov-stats">
                      <strong>{row.mapped}</strong>
                      {row.rhs !== null && <span> / {row.rhs}</span>}
                      <em className={pct >= 90 ? "cov-pct hi" : pct >= 60 ? "cov-pct mid" : "cov-pct lo"}>
                        {pct}%
                      </em>
                    </span>
                  </div>
                  <div className="cov-track">
                    <div className="cov-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <small className="cov-note">{row.noteEn}</small>
                </div>
              );
            })}
          </div>
        </article>

        {/* Card 3: Spatial Audit & Elegaon Episode Semantics */}
        <article className="chart-card audit-stack">
          <div className="chart-card-head">
            <h3>{t.auditCardTitle}</h3>
          </div>

          <div className="audit-block">
            <div className="audit-block-title">{t.ninAuditTitle}</div>
            <div className="stacked-bar" role="img" aria-label="NIN 2025 spatial audit breakdown">
              <span className="seg seg-ok" style={{ width: `${(277 / 506) * 100}%` }} title="277 verified unique" />
              <span className="seg seg-shared" style={{ width: `${(30 / 506) * 100}%` }} title="30 shared coords" />
              <span className="seg seg-warn" style={{ width: `${(124 / 506) * 100}%` }} title="124 taluka mismatch" />
              <span className="seg seg-bad" style={{ width: `${(75 / 506) * 100}%` }} title="75 outside Nanded" />
            </div>
            <div className="audit-legend">
              <span><i className="seg-ok" />{t.ninVerified} <b>277</b></span>
              <span><i className="seg-shared" />{t.ninShared} <b>30</b></span>
              <span><i className="seg-warn" />{t.ninMismatch} <b>124</b></span>
              <span><i className="seg-bad" />{t.ninOutside} <b>75</b></span>
            </div>
          </div>

          <div className="audit-block">
            <div className="audit-block-title">{t.lgdAuditTitle}</div>
            <div className="stacked-bar" role="img" aria-label="LGD village reconciliation breakdown">
              <span className="seg seg-ok" style={{ width: `${(1560 / 1660) * 100}%` }} title="1,560 triple matched" />
              <span className="seg seg-shared" style={{ width: `${(28 / 1660) * 100}%` }} title="28 LGD only" />
              <span className="seg seg-slate" style={{ width: `${(51 / 1660) * 100}%` }} title="51 dissolved parts" />
              <span className="seg seg-warn" style={{ width: `${(21 / 1660) * 100}%` }} title="21 unassigned parcels" />
            </div>
            <div className="audit-legend">
              <span><i className="seg-ok" />{t.lgdMatched} <b>1,560</b></span>
              <span><i className="seg-shared" />{t.lgdOnly} <b>28</b></span>
              <span><i className="seg-slate" />{t.lgdFragments} <b>51</b></span>
              <span><i className="seg-warn" />{t.lgdNull} <b>21</b></span>
            </div>
          </div>

          <div className="audit-block episode-box">
            <div className="audit-block-title">{t.elegaonTitle}</div>
            <div className="episode-bars">
              <div className="ep-row">
                <span>{t.elegaonCases}</span>
                <div className="ep-track"><i className="ep-cases" style={{ width: "100%" }} /></div>
                <strong>10</strong>
              </div>
              <div className="ep-row">
                <span>{t.elegaonDeaths}</span>
                <div className="ep-track"><i className="ep-zero" style={{ width: "0%" }} /></div>
                <strong>0</strong>
              </div>
              <div className="ep-row sep">
                <span>{t.elegaonSamples}</span>
                <div className="ep-track"><i className="ep-lab" style={{ width: "60%" }} /></div>
                <strong>6 / 6</strong>
              </div>
            </div>
            <p className="chart-footnote">{t.elegaonNote}</p>
            <button type="button" className="mini-cta full-w" onClick={onJumpElegaon}>
              {t.elegaonBtn}
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}
