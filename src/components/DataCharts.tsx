import { useMemo, useState } from "react";
import { buildBaselineComparison, buildTalukaMetrics } from "../lib/analytics";
import { FACILITIES_DOC } from "../lib/facilities";
import { formatInteger } from "../lib/villages";
import type { Lang } from "../types/atlas";

interface DataChartsProps {
  lang: Lang;
  selectedTaluka: string | null;
  onSelectTaluka: (nameEn: string) => void;
  onJumpElegaon: () => void;
}

type TalukaChartMetric = "total" | "phc_hosp" | "rate_rural" | "pop2011";

const SRC_COUNTS = FACILITIES_DOC.source_counts ?? {};
const NIN_TOTAL = SRC_COUNTS["DATAGOV-NIN-2025"] ?? 0;
const BM_ADDED = SRC_COUNTS["RAMSERAPH-BHARATMAPS-HEALTH"] ?? 0;
const REPAIRED = FACILITIES_DOC.cross_repaired_count ?? 0;
const QUARANTINED = FACILITIES_DOC.flagged_unmapped_count ?? 0;

const chartText = {
  en: {
    sectionEyebrow: "DISTRICT ANALYTICS & AUDIT",
    sectionTitle: "Cross-repaired coverage, taluka equity & data integrity",
    sectionSub:
      "v2 fuses NIN 2025, Bharatmaps, and LivingAtlas, eliminating 18 duplicates and repairing 110 broken coordinates. Click any taluka bar to zoom.",
    talukaCardTitle: "All 16 talukas compared",
    metricTotal: "Mapped",
    metricPhcHosp: "Hosp + PHC",
    metricRate: "Rural / 100k",
    metricPop: "2011 Total",
    rateCaveat:
      "*Rural PHCs + Sub-Centres per 100k Census 2011 rural population (apples-to-apples; excludes urban NWCMC/town hospitals).",
    popCaveat:
      "*Exact Census 2011 total (rural + urban); district sum verified = 3,361,292.",
    baselineCardTitle: "MoHFW RHS 2022–23 vs v2 mapped",
    baselineSub:
      "Track = official RHS 2022–23 count (p. 104). Bar = cross-repaired & deduplicated v2 facilities.",
    auditCardTitle: "Spatial repair & reconciliation audit",
    facAuditTitle: `v2 Facility Fusion (${FACILITIES_DOC.mapped_count} mapped + ${QUARANTINED} quarantined)`,
    facNinOrig: "NIN 2025 verified",
    facRepaired: "NIN repaired (BM/LA)",
    facBmAdded: "Bharatmaps added",
    facOther: "NHP Dir / Blood banks",
    facQuar: "Quarantined anomalies",
    lgdAuditTitle: "LGD Revenue Villages (1,660 raw rows)",
    lgdMatched: "Matched LGD ∩ C11 ∩ DataMeet",
    lgdOnly: "LGD only (pop null)",
    lgdFragments: "Split parts dissolved",
    lgdNull: "Unassigned / urban parcels",
    elegaonTitle: "IDSP Week 33 · Elegaon (Bhokar)",
    elegaonCases: "Reported cases",
    elegaonDeaths: "Deaths",
    elegaonSamples: "Lab samples tested (IgM ELISA +)",
    elegaonNote:
      "6 positive samples are laboratory tests, NOT 6 additional cases. PHC Moghali is now repaired beside Elegaon.",
    elegaonBtn: "Inspect Elegaon + PHC Moghali",
  },
  mr: {
    sectionEyebrow: "जिल्हा विश्लेषण व पडताळणी",
    sectionTitle: "दुरुस्त व्याप्ती, तालुका तुलना व माहितीची अचूकता",
    sectionSub:
      "v2 मध्ये NIN 2025, Bharatmaps आणि LivingAtlas एकत्र करून ११० चुकीची स्थाने दुरुस्त केली व १८ डुप्लिकेट वगळले.",
    talukaCardTitle: "सर्व १६ तालुक्यांची तुलना",
    metricTotal: "एकूण केंद्रे",
    metricPhcHosp: "रुग्णालय+PHC",
    metricRate: "ग्रामीण / १ लाख",
    metricPop: "२०११ एकूण",
    rateCaveat: "*प्रति १ लाख २०११ ग्रामीण लोकसंख्येमागे ग्रामीण PHC + उपकेंद्रे (शहरी केंद्रे वगळून).",
    popCaveat: "*अधिकृत जनगणना २०११ एकूण लोकसंख्या (जिल्हा बेरीज = ३३,६१,२९२).",
    baselineCardTitle: "MoHFW RHS 2022–23 विरुद्ध v2 नकाशा",
    baselineSub: "राखाडी पट्टी = अधिकृत RHS 2022–23. हिरवी पट्टी = v2 दुरुस्त नकाशावरील केंद्रे.",
    auditCardTitle: "दुरुस्ती व पारदर्शकता अहवाल",
    facAuditTitle: `v2 आरोग्य केंद्र एकत्रीकरण (${FACILITIES_DOC.mapped_count} नकाशावर + ${QUARANTINED} वगळले)`,
    facNinOrig: "NIN 2025 मूळ पडताळलेले",
    facRepaired: "BM/LA द्वारे दुरुस्त",
    facBmAdded: "Bharatmaps मधून जोडलेले",
    facOther: "NHP / रक्तपेढ्या",
    facQuar: "वगळलेल्या त्रुटी",
    lgdAuditTitle: "LGD महसूल गावे (१,६६० मूळ नोंदी)",
    lgdMatched: "LGD ∩ C11 ∩ DataMeet जुळणी",
    lgdOnly: "फक्त LGD",
    lgdFragments: "विलीनीकरण केलेले भाग",
    lgdNull: "शहरी / विना-कोड क्षेत्रे",
    elegaonTitle: "IDSP आठवडा ३३ · एलगाव (भोकर)",
    elegaonCases: "नोंदवलेली प्रकरणे",
    elegaonDeaths: "मृत्यू",
    elegaonSamples: "तपासलेले नमुने (IgM ELISA +)",
    elegaonNote: "६ सकारात्मक नमुने ही प्रयोगशाळा तपासणी आहे, अतिरिक्त प्रकरणे नाहीत.",
    elegaonBtn: "एलगाव आणि PHC मोगळी पहा",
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
        case "rate_rural":
          return r.rural_phc_sc_per_100k_rural ?? 0;
        case "pop2011":
          return r.total_pop_2011;
      }
    };
    return [...talukaMetrics]
      .map((r) => ({ row: r, value: getVal(r) }))
      .sort((a, b) => b.value - a.value);
  }, [talukaMetrics, metric]);

  const maxTalukaVal = Math.max(...sortedTalukas.map((x) => x.value), 1);

  const ninCleanDirect = Math.max(NIN_TOTAL - REPAIRED, 0);
  const otherDir = (SRC_COUNTS["DATAGOV-NHP-HOSPITALS-2025"] ?? 0) + (SRC_COUNTS["DATAGOV-NHP-BLOODBANKS-2015"] ?? 0);
  const totalAuditPool = ninCleanDirect + REPAIRED + BM_ADDED + otherDir + QUARANTINED;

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
                  ["rate_rural", t.metricRate],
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
                      : metric === "rate_rural"
                        ? value.toFixed(1)
                        : formatInteger(value, lang)}
                  </span>
                </button>
              );
            })}
          </div>
          {metric === "rate_rural" && <p className="chart-footnote">{t.rateCaveat}</p>}
          {metric === "pop2011" && <p className="chart-footnote">{t.popCaveat}</p>}
        </article>

        {/* Card 2: Official RHS 2022-23 vs v2 Mapped Pins */}
        <article className="chart-card">
          <div className="chart-card-head">
            <h3>{t.baselineCardTitle}</h3>
          </div>
          <p className="chart-card-sub">{t.baselineSub}</p>

          <div className="coverage-bars">
            {baselineRows.map((row) => {
              const denom = row.rhs ?? Math.max(row.mapped, 1);
              const pctRaw = Math.round((row.mapped / denom) * 100);
              const widthPct = Math.min(pctRaw, 100);
              return (
                <div key={row.id} className="cov-row">
                  <div className="cov-top">
                    <span className="cov-name">{lang === "en" ? row.labelEn : row.labelMr}</span>
                    <span className="cov-stats">
                      <strong>{row.mapped}</strong>
                      {row.rhs !== null && <span> / {row.rhs}</span>}
                      <em className={pctRaw >= 90 ? "cov-pct hi" : pctRaw >= 65 ? "cov-pct mid" : "cov-pct lo"}>
                        {pctRaw}%
                      </em>
                    </span>
                  </div>
                  <div className="cov-track">
                    <div className="cov-fill" style={{ width: `${widthPct}%` }} />
                  </div>
                  <small className="cov-note">{row.noteEn}</small>
                </div>
              );
            })}
          </div>
        </article>

        {/* Card 3: Cross-Source Repair Audit & Elegaon Episode Semantics */}
        <article className="chart-card audit-stack">
          <div className="chart-card-head">
            <h3>{t.auditCardTitle}</h3>
          </div>

          <div className="audit-block">
            <div className="audit-block-title">{t.facAuditTitle}</div>
            <div className="stacked-bar" role="img" aria-label="Facility cross-source fusion breakdown">
              <span className="seg seg-ok" style={{ width: `${(ninCleanDirect / totalAuditPool) * 100}%` }} />
              <span className="seg seg-repair" style={{ width: `${(REPAIRED / totalAuditPool) * 100}%` }} />
              <span className="seg seg-shared" style={{ width: `${(BM_ADDED / totalAuditPool) * 100}%` }} />
              <span className="seg seg-slate" style={{ width: `${(otherDir / totalAuditPool) * 100}%` }} />
              <span className="seg seg-bad" style={{ width: `${(QUARANTINED / totalAuditPool) * 100}%` }} />
            </div>
            <div className="audit-legend">
              <span><i className="seg-ok" />{t.facNinOrig} <b>{ninCleanDirect}</b></span>
              <span><i className="seg-repair" />{t.facRepaired} <b>{REPAIRED}</b></span>
              <span><i className="seg-shared" />{t.facBmAdded} <b>{BM_ADDED}</b></span>
              <span><i className="seg-slate" />{t.facOther} <b>{otherDir}</b></span>
              <span><i className="seg-bad" />{t.facQuar} <b>{QUARANTINED}</b></span>
            </div>
          </div>

          <div className="audit-block">
            <div className="audit-block-title">{t.lgdAuditTitle}</div>
            <div className="stacked-bar" role="img" aria-label="LGD village reconciliation breakdown">
              <span className="seg seg-ok" style={{ width: `${(1560 / 1660) * 100}%` }} />
              <span className="seg seg-shared" style={{ width: `${(28 / 1660) * 100}%` }} />
              <span className="seg seg-slate" style={{ width: `${(51 / 1660) * 100}%` }} />
              <span className="seg seg-warn" style={{ width: `${(21 / 1660) * 100}%` }} />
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
