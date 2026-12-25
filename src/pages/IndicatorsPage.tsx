import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertCircle, ArrowUpRight, ChevronDown, Search } from "lucide-react";
import { getDeltaTone, NFHS_DOC, NFHS_INDICATORS } from "../lib/indicators";
import nfhs6Raw from "../../data/curated/indicators/nfhs6-nanded-provisional.json";
import heigitRaw from "../../data/curated/indicators/heigit-travel-time-2026.json";
import type { Lang, NfhsGroup, NfhsIndicator } from "../types/atlas";

interface Nfhs6IndicatorRow {
  num: number;
  category: string;
  label: string;
  polarity: string;
  nfhs6_2023_24: number | null;
  nfhs6_raw: string;
  nfhs5_in_nfhs6_sheet: number | null;
  nfhs5_raw: string;
  delta_pts: number | null;
  small_sample_flag: boolean;
  boundary_change_single_round: boolean;
  discrepancy_note: string | null;
}

interface FourRoundRow {
  indicator: string;
  section: string;
  mh: Record<string, number | null | undefined>;
  india: Record<string, number | null | undefined>;
}

const NFHS6_ROWS = nfhs6Raw.indicators as Nfhs6IndicatorRow[];
const FOUR_ROUND_ROWS = nfhs6Raw.state_india_four_round_benchmarks as FourRoundRow[];
const NFHS6_KEY_NUMS = [30, 33, 35, 36, 44, 68, 69, 70, 71, 77, 80, 83, 86];
const NFHS6_SHORT_LABELS: Record<number, string> = {
  30: "4+ ANC visits",
  33: "IFA 180+ days",
  35: "Inst. births",
  36: "Govt. births",
  44: "Full vacc.",
  68: "Stunting (<5)",
  69: "Wasting (<5)",
  70: "Sev. wasting",
  71: "Underweight",
  77: "Sugar >140 (W)",
  80: "Sugar >140 (M)",
  83: "High BP (W)",
  86: "High BP (M)",
};
const NFHS6_DEFAULT_TREND = "Children under 5 stunted (%)";

interface IndicatorsPageProps {
  lang: Lang;
}

type YearMode = "2019-21" | "2015-16" | "change";

const EXPLANATIONS: Record<number, { plainEn: string; plainMr: string; whyEn: string }> = {
  12: {
    plainEn: "Homes where at least one family member has health insurance",
    plainMr: "आरोग्य विमा असलेली कुटुंबे",
    whyEn: "Protects families from falling into debt during sudden hospitalisation. Nanded (15.7%) lags far behind India (41.0%).",
  },
  33: {
    plainEn: "Mothers who completed at least 4 antenatal check-ups",
    plainMr: "किमान ४ गरोदरपण तपासण्या",
    whyEn: "Regular visits catch high blood pressure, anaemia, and delivery risks early. Nanded dropped from 70.5% to 53.5%.",
  },
  42: {
    plainEn: "Babies delivered inside a hospital or health facility",
    plainMr: "रुग्णालयातील सुरक्षित प्रसूती",
    whyEn: "Skilled attendance reduces both maternal and newborn deaths during childbirth.",
  },
  43: {
    plainEn: "Babies delivered in a government hospital or PHC",
    plainMr: "शासकीय रुग्णालयातील प्रसूती",
    whyEn: "Shows how strongly families rely on public hospitals for affordable maternity care.",
  },
  49: {
    plainEn: "Toddlers (12–23 months) who received all basic vaccines",
    plainMr: "पूर्ण लसीकरण झालेली बालके (१–२ वर्षे)",
    whyEn: "Prevents measles, polio, tetanus, tuberculosis, and severe childhood infections.",
  },
  73: {
    plainEn: "Children under 5 who are too short for their age (stunted)",
    plainMr: "उंची कमी असलेली बालके (Stunting)",
    whyEn: "Measures long-term undernutrition affecting growth and early brain development.",
  },
  74: {
    plainEn: "Children under 5 who are too thin for their height (wasted)",
    plainMr: "वजन कमी असलेली बालके (Wasting)",
    whyEn: "Signals recent severe weight loss or illness requiring urgent nutrition support.",
  },
  81: {
    plainEn: "Young children (6–59 months) with anaemia (low haemoglobin)",
    plainMr: "लहान मुलांमधील अ‍ॅनिमिया (रक्तक्षय)",
    whyEn: "Low iron harms energy, immunity, and learning. Nanded rose sharply from 53.6% to 76.1%.",
  },
  84: {
    plainEn: "Women (15–49 years) with anaemia",
    plainMr: "महिलांमधील अ‍ॅनिमिया",
    whyEn: "Increases fatigue and serious complications during pregnancy and childbirth.",
  },
  88: {
    plainEn: "Women with high blood sugar (or taking diabetes medicine)",
    plainMr: "महिलांमधील उच्च रक्तातील साखर",
    whyEn: "Tracks adult diabetes burden needing steady screening and medicine at PHCs.",
  },
  91: {
    plainEn: "Men with high blood sugar (or taking diabetes medicine)",
    plainMr: "पुरुषांमधील उच्च रक्तातील साखर",
    whyEn: "Tracks adult diabetes burden needing steady screening and medicine at PHCs.",
  },
  94: {
    plainEn: "Women with high blood pressure (or taking medicine)",
    plainMr: "महिलांमधील उच्च रक्तदाब",
    whyEn: "Untreated hypertension raises stroke and heart-disease risk.",
  },
  97: {
    plainEn: "Men with high blood pressure (or taking medicine)",
    plainMr: "पुरुषांमधील उच्च रक्तदाब",
    whyEn: "Untreated hypertension raises stroke and heart-disease risk.",
  },
  102: {
    plainEn: "Men (15 years and older) who use any tobacco product",
    plainMr: "तंबाखू वापरणारे पुरुष (१५+)",
    whyEn: "Tobacco is a leading preventable cause of oral cancer, lung disease, and heart attacks.",
  },
};

const GROUPS: { id: NfhsGroup; en: string; mr: string }[] = [
  { id: "maternal_care", en: "Mothers & births", mr: "माता व प्रसूती" },
  { id: "nutrition_anaemia", en: "Nutrition & anaemia", mr: "पोषण व अ‍ॅनिमिया" },
  { id: "immunisation_child_health", en: "Vaccines & children", mr: "लसीकरण" },
  { id: "ncd_screening_risk", en: "Diabetes, BP & risk", mr: "साखर व रक्तदाब" },
  { id: "household_insurance", en: "Water, fuel & insurance", mr: "पाणी व विमा" },
  { id: "family_planning", en: "Family planning", mr: "कुटुंब नियोजन" },
  { id: "demographics_vital", en: "Population & records", mr: "लोकसंख्या" },
  { id: "all", en: "All 104", mr: "सर्व १०४" },
];

export function IndicatorsPage({ lang }: IndicatorsPageProps) {
  const [group, setGroup] = useState<NfhsGroup>("nutrition_anaemia");
  const [yearMode, setYearMode] = useState<YearMode>("2019-21");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<number | null>(81);
  const [nfhs6Query, setNfhs6Query] = useState("");
  const [showAllNfhs6, setShowAllNfhs6] = useState(false);
  const [trendIndicator, setTrendIndicator] = useState<string>(
    FOUR_ROUND_ROWS.some((r) => r.indicator === NFHS6_DEFAULT_TREND)
      ? NFHS6_DEFAULT_TREND
      : (FOUR_ROUND_ROWS[0]?.indicator ?? "")
  );

  const nfhs6ChartData = useMemo(
    () =>
      NFHS6_KEY_NUMS.map((num) => NFHS6_ROWS.find((r) => r.num === num))
        .filter((r): r is Nfhs6IndicatorRow => Boolean(r))
        .map((r) => ({
          num: r.num,
          short: NFHS6_SHORT_LABELS[r.num] ?? r.label.slice(0, 14),
          full: r.label,
          "NFHS-5 (2019–21)": r.nfhs5_in_nfhs6_sheet,
          "NFHS-6 (2023–24)": r.nfhs6_2023_24,
          delta: r.delta_pts,
        })),
    []
  );

  const nfhs6FilteredRows = useMemo(() => {
    const q = nfhs6Query.trim().toLowerCase();
    const list = NFHS6_ROWS.filter((r) => {
      if (!q) return true;
      return `${r.label} ${r.category} ${r.discrepancy_note ?? ""}`.toLowerCase().includes(q);
    });
    return showAllNfhs6 || q ? list : list.slice(0, 20);
  }, [nfhs6Query, showAllNfhs6]);

  const activeTrendRow = useMemo(
    () => FOUR_ROUND_ROWS.find((r) => r.indicator === trendIndicator) ?? FOUR_ROUND_ROWS[0],
    [trendIndicator]
  );

  const trendSeries = useMemo(() => {
    if (!activeTrendRow) return [];
    const rounds: ("NFHS-3" | "NFHS-4" | "NFHS-5" | "NFHS-6")[] = [
      "NFHS-3",
      "NFHS-4",
      "NFHS-5",
      "NFHS-6",
    ];
    return rounds.map((round) => ({
      round,
      Maharashtra: activeTrendRow.mh[round] ?? null,
      India: activeTrendRow.india[round] ?? null,
    }));
  }, [activeTrendRow]);

  const insuranceDiscrepancy = useMemo(
    () => NFHS6_ROWS.find((r) => r.discrepancy_note),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NFHS_INDICATORS.filter((ind) => {
      if (group !== "all" && ind.group !== group) return false;
      if (q) {
        const exp = EXPLANATIONS[ind.num];
        const hay = `${ind.label} ${exp?.plainEn ?? ""} ${exp?.plainMr ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [group, query]);

  const maxFor = (ind: NfhsIndicator) =>
    ind.unit === "%"
      ? 100
      : Math.max(
          1000,
          ind.nanded_nfhs5 ?? 0,
          ind.nanded_nfhs4 ?? 0,
          ind.mh_nfhs5_total ?? 0,
          ind.india_nfhs5_total ?? 0
        );

  const getVals = (ind: NfhsIndicator) => {
    if (yearMode === "2015-16") {
      return {
        nanded: ind.nanded_nfhs4,
        mh: ind.mh_nfhs4_total,
        india: ind.india_nfhs4_total ?? null,
      };
    }
    return {
      nanded: ind.nanded_nfhs5,
      mh: ind.mh_nfhs5_total,
      india: ind.india_nfhs5_total ?? null,
    };
  };

  const chartRows = useMemo(
    () =>
      filtered
        .filter((ind) => !ind.suppressed && ind.unit === "%" && getVals(ind).nanded !== null)
        .slice(0, 8)
        .map((ind) => {
          const vals = getVals(ind);
          const rawShort = (EXPLANATIONS[ind.num]?.plainEn ?? ind.label)
            .replace(/\s*\([^)]*\)/g, "")
            .slice(0, 22);
          return {
            num: ind.num,
            short: rawShort.length >= 22 ? `${rawShort}…` : rawShort,
            full: EXPLANATIONS[ind.num]?.plainEn ?? ind.label,
            Nanded: vals.nanded,
            Maharashtra: vals.mh,
            India: vals.india,
          };
        }),
    [filtered, yearMode]
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <p className="eyebrow">
          {lang === "en" ? "HEALTH INDICATORS · NFHS-5 & NFHS-4" : "आरोग्य निर्देशक · NFHS-5 व NFHS-4"}
        </p>
        <h1>
          {lang === "en"
            ? "Nanded compared with Maharashtra and India"
            : "नांदेड, महाराष्ट्र आणि भारताची तुलना"}
        </h1>
        <p className="page-lead">
          {lang === "en"
            ? "Click any row to see what the number means, why it matters, and its source. District-wide survey estimates only — never split across individual villages."
            : "अधिक माहिती, अर्थ आणि मूळ स्रोतासाठी कोणत्याही ओळीवर क्लिक करा. हे जिल्हा-स्तरीय अंदाज आहेत."}
        </p>
      </div>

      {/* Controls: Year mode + Search */}
      <div className="ind-controls">
        <div className="segmented" role="group" aria-label="Reporting period">
          {(
            [
              ["2019-21", "2019–21 (NFHS-5)"],
              ["2015-16", "2015–16 (NFHS-4)"],
              ["change", lang === "en" ? "Change over time" : "बदल"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={yearMode === id}
              className={yearMode === id ? "active" : ""}
              onClick={() => setYearMode(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="nfhs-search">
          <Search size={14} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === "en" ? "Search indicator (e.g., anaemia, insurance)…" : "निर्देशक शोधा…"}
          />
        </label>
      </div>

      <div className="nfhs-tabs ind-group-tabs" role="tablist" aria-label="Indicator topics">
        {GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={group === g.id}
            className={group === g.id ? "active" : ""}
            onClick={() => setGroup(g.id)}
          >
            {lang === "en" ? g.en : g.mr}
          </button>
        ))}
      </div>

      {chartRows.length >= 2 && yearMode !== "change" && (
        <div className="viz-card">
          <div className="viz-card-head">
            <div>
              <h3>
                {lang === "en"
                  ? `Visual comparison (${yearMode}) — click any bar to inspect`
                  : `थेट तुलना (${yearMode}) — तपशिलासाठी क्लिक करा`}
              </h3>
              <p>
                {lang === "en"
                  ? `Showing up to 8 percentage indicators in this group comparing Nanded, Maharashtra, and India.`
                  : "या गटातील नांदेड, महाराष्ट्र व भारताची तुलना."}
              </p>
            </div>
          </div>
          <div style={{ width: "100%", height: 290 }}>
            <ResponsiveContainer>
              <BarChart data={chartRows} margin={{ top: 8, right: 16, left: -10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" vertical={false} />
                <XAxis
                  dataKey="short"
                  tick={{ fill: "var(--ed-ink-soft)", fontSize: 10.5 }}
                  interval={0}
                  angle={-14}
                  textAnchor="end"
                  height={48}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis domain={[0, 100]} unit="%" tick={{ fill: "var(--ed-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as { full: string; Nanded: number; Maharashtra: number; India: number };
                    return (
                      <div className="recharts-custom-tip">
                        <strong>{row.full}</strong>
                        <div className="tip-row"><span><i style={{ background: "#1d4d3a" }} />Nanded</span><b>{row.Nanded ?? "—"}%</b></div>
                        <div className="tip-row"><span><i style={{ background: "#2d5f78" }} />Maharashtra</span><b>{row.Maharashtra ?? "—"}%</b></div>
                        <div className="tip-row"><span><i style={{ background: "#b8844c" }} />India</span><b>{row.India ?? "—"}%</b></div>
                        <div className="tip-hint">Click bar to open row below</div>
                      </div>
                    );
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Nanded" fill="#1d4d3a" isAnimationActive={false} radius={[4, 4, 0, 0]} cursor="pointer" onClick={(_bar, idx) => { const r = chartRows[idx]; if (r) setExpanded(r.num); }} />
                <Bar dataKey="Maharashtra" fill="#2d5f78" isAnimationActive={false} radius={[4, 4, 0, 0]} cursor="pointer" onClick={(_bar, idx) => { const r = chartRows[idx]; if (r) setExpanded(r.num); }} />
                <Bar dataKey="India" fill="#b8844c" isAnimationActive={false} radius={[4, 4, 0, 0]} cursor="pointer" onClick={(_bar, idx) => { const r = chartRows[idx]; if (r) setExpanded(r.num); }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="simple-bar-legend">
        <span><i className="leg-nanded" />Nanded</span>
        <span><i className="leg-mh-col" />Maharashtra</span>
        <span><i className="leg-india" />India</span>
        <span className="nfhs-count">{filtered.length} / {NFHS_DOC.indicator_count}</span>
      </div>

      <div className="ind-accordion">
        {filtered.map((ind) => {
          const isOpen = expanded === ind.num;
          const exp = EXPLANATIONS[ind.num];
          const vals = getVals(ind);
          const max = maxFor(ind);
          const tone = getDeltaTone(ind);
          const unitStr = ind.unit === "%" ? "%" : "";
          const outOfHundred =
            ind.unit === "%" && vals.nanded !== null
              ? lang === "en"
                ? `About ${Math.round(vals.nanded)} out of every 100`
                : `१०० पैकी सुमारे ${Math.round(vals.nanded)}`
              : null;

          return (
            <div key={ind.num} className={isOpen ? "ind-item open" : "ind-item"}>
              <button
                type="button"
                className="ind-row-btn"
                aria-expanded={isOpen}
                onClick={() => setExpanded(isOpen ? null : ind.num)}
              >
                <div className="ind-title-col">
                  <div className="ind-title">
                    {exp ? (lang === "en" ? exp.plainEn : exp.plainMr) : ind.label}
                  </div>
                  <div className="ind-sub">
                    {ind.polarity === "higher_better"
                      ? lang === "en" ? "Higher is better" : "जास्त चांगले"
                      : ind.polarity === "lower_better"
                        ? lang === "en" ? "Lower is better" : "कमी चांगले"
                        : lang === "en" ? "Context measure" : "संदर्भ आकडा"}
                    {outOfHundred ? ` · ${outOfHundred}` : ""}
                  </div>
                  {ind.suppressed && (
                    <small className="nfhs-warn">
                      <AlertCircle size={11} /> {lang === "en" ? "Too few survey responses (<25) to show safely — not zero." : "नमुने अपुरे (<२५) — शून्य नाही."}
                    </small>
                  )}
                </div>

                {ind.suppressed ? (
                  <div className="ind-suppressed-cell">Not shown (&lt;25 cases)</div>
                ) : yearMode === "change" ? (
                  <div className="ind-change-cell">
                    <span>{ind.nanded_nfhs4 !== null ? `${ind.nanded_nfhs4}${unitStr}` : "—"}</span>
                    <span>→</span>
                    <strong>{ind.nanded_nfhs5 !== null ? `${ind.nanded_nfhs5}${unitStr}` : "—"}</strong>
                    {ind.delta !== null && (
                      <em className={`verdict-chip ${tone}`}>
                        {ind.delta > 0 ? `+${ind.delta}` : ind.delta}
                        {unitStr === "%" ? " pts" : ""}
                      </em>
                    )}
                  </div>
                ) : (
                  <div className="simple-bars">
                    <div className="sbar-line">
                      <span className="sbar-lbl strong">Nanded</span>
                      <div className="sbar-track">
                        <div className="sbar-fill nanded" style={{ width: `${vals.nanded !== null ? Math.min((vals.nanded / max) * 100, 100) : 0}%` }} />
                      </div>
                      <strong className="sbar-val strong">{vals.nanded !== null ? `${vals.nanded}${unitStr}` : "—"}</strong>
                    </div>
                    <div className="sbar-line">
                      <span className="sbar-lbl">Maharashtra</span>
                      <div className="sbar-track">
                        <div className="sbar-fill mh-bar" style={{ width: `${vals.mh !== null ? Math.min((vals.mh / max) * 100, 100) : 0}%` }} />
                      </div>
                      <span className="sbar-val">{vals.mh !== null ? `${vals.mh}${unitStr}` : "—"}</span>
                    </div>
                    <div className="sbar-line">
                      <span className="sbar-lbl">India</span>
                      <div className="sbar-track">
                        <div className="sbar-fill india-bar" style={{ width: `${vals.india !== null ? Math.min((vals.india / max) * 100, 100) : 0}%` }} />
                      </div>
                      <span className="sbar-val">{vals.india !== null ? `${vals.india}${unitStr}` : "—"}</span>
                    </div>
                  </div>
                )}

                <ChevronDown size={16} className="ind-chev" />
              </button>

              {isOpen && (
                <div className="ind-detail-drawer">
                  <div>
                    <span>{lang === "en" ? "Why this matters" : "हे का महत्त्वाचे आहे"}</span>
                    <p>
                      {exp?.whyEn ??
                        (lang === "en"
                          ? "Tracks population-level health conditions or service access in Nanded district."
                          : "नांदेड जिल्ह्यातील सार्वजनिक आरोग्य स्थिती दर्शवते.")}
                    </p>
                  </div>
                  <div>
                    <span>{lang === "en" ? "Exact survey wording" : "मूळ सर्वेक्षण व्याख्या"}</span>
                    <p>{ind.raw_indicator || ind.label} (Unit: {ind.unit})</p>
                  </div>
                  <div>
                    <span>{lang === "en" ? "Data period & limits" : "कालावधी व मर्यादा"}</span>
                    <p>
                      NFHS-5 (2019–21) &amp; NFHS-4 (2015–16). Secondary CSV mirror pending primary IIPS PDF spot-check.
                      {ind.note_nfhs5 ? ` Note: ${ind.note_nfhs5}` : ""}
                    </p>
                    <a className="text-cta inline-link" href="https://www.nfhsiips.in" target="_blank" rel="noreferrer">
                      Official NFHS portal <ArrowUpRight size={13} />
                    </a>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* NFHS-6 (2023–24) Provisional Nanded Section */}
      <section style={{ marginTop: "36px" }} aria-labelledby="nfhs6-heading">
        <div className="page-header" style={{ marginBottom: "14px" }}>
          <p className="eyebrow">
            {lang === "en"
              ? "PROVISIONAL UPDATE · NFHS-6 (2023–24) · SECONDARY COMPILATION"
              : "तात्पुरते अद्यतन · NFHS-6 (२०२३–२४) · दुय्यम संकलन"}
          </p>
          <h2 id="nfhs6-heading" style={{ fontSize: "1.45rem", margin: "4px 0 8px" }}>
            {lang === "en"
              ? "NFHS-6 (2023–24) vs NFHS-5 shifts in Nanded (93 indicators)"
              : "नांदेडमधील NFHS-6 (२०२३–२४) विरुद्ध NFHS-5 बदल (९३ निर्देशक)"}
          </h2>
          <p className="page-lead">
            {lang === "en"
              ? "Extracted from nabinpatra007/nfhs6-district-data-india — an independent compilation of IIPS PDFs. Not an official primary IIPS release. Rows are matched by indicator definition (never by row number, as NFHS-6 renumbered items and omitted anaemia modules)."
              : "ही स्वतंत्र दुय्यम संकलन फाइल असून अधिकृत IIPS PDF पडताळणी बाकी आहे. NFHS-6 मध्ये अ‍ॅनिमियाचे निर्देशक वगळले आहेत व अनुक्रमांक बदलले आहेत."}
          </p>
        </div>

        <div className="warn-banner" style={{ marginBottom: "14px" }}>
          <AlertCircle size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
          <div>
            <strong>Provisional secondary compilation:</strong> {nfhs6Raw.warning}{" "}
            {insuranceDiscrepancy && (
              <>
                <strong>Discrepancy preserved verbatim (#7 Health Insurance):</strong>{" "}
                {insuranceDiscrepancy.discrepancy_note}
              </>
            )}{" "}
            <a href="https://github.com/nabinpatra007/nfhs6-district-data-india" target="_blank" rel="noreferrer" className="inline-link">
              Source repository <ArrowUpRight size={12} />
            </a> ·{" "}
            <a href="https://raw.githubusercontent.com/SaiSiddhardhaKalla/NFHS/3403a17c5717fe08dc6414980965e5af83209411/pdfs/maharashtra/nanded" target="_blank" rel="noreferrer" className="inline-link">
              Primary IIPS NFHS-5 PDF (6 pp.) <ArrowUpRight size={12} />
            </a>
          </div>
        </div>

        <div className="viz-card">
          <div className="viz-card-head">
            <div>
              <h3>
                {lang === "en"
                  ? "Key Nanded shifts: NFHS-5 (2019–21) → NFHS-6 (2023–24)"
                  : "नांदेडमधील प्रमुख बदल: NFHS-5 → NFHS-6"}
              </h3>
              <p>
                {lang === "en"
                  ? "13 matched percentage indicators from the provisional sheet (4+ ANC jumped +22.2 pts; IFA 180d +24.0 pts; full vaccination fell −6.2 pts; adult sugar & BP rose across both sexes)."
                  : "निवक १३ टक्केवारी निर्देशकांची तुलना (प्राथमिक PDF पडताळणी बाकी)."}
              </p>
            </div>
          </div>
          <div style={{ width: "100%", height: 310 }}>
            <ResponsiveContainer>
              <BarChart data={nfhs6ChartData} margin={{ top: 8, right: 16, left: -8, bottom: 48 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" vertical={false} />
                <XAxis
                  dataKey="short"
                  tick={{ fill: "var(--ed-ink-soft)", fontSize: 10.5 }}
                  interval={0}
                  angle={-28}
                  textAnchor="end"
                  height={64}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis domain={[0, 100]} unit="%" tick={{ fill: "var(--ed-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as {
                      full: string;
                      delta: number | null;
                      "NFHS-5 (2019–21)": number | null;
                      "NFHS-6 (2023–24)": number | null;
                    };
                    return (
                      <div className="recharts-custom-tip">
                        <strong>{row.full}</strong>
                        <div className="tip-row"><span><i style={{ background: "#2d5f78" }} />NFHS-5 (in sheet)</span><b>{row["NFHS-5 (2019–21)"] ?? "—"}%</b></div>
                        <div className="tip-row"><span><i style={{ background: "#b44527" }} />NFHS-6 (provisional)</span><b>{row["NFHS-6 (2023–24)"] ?? "—"}%</b></div>
                        {row.delta !== null && (
                          <div className="tip-hint">Change: {row.delta > 0 ? `+${row.delta}` : row.delta} pct pts</div>
                        )}
                      </div>
                    );
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="NFHS-5 (2019–21)" fill="#2d5f78" isAnimationActive={false} radius={[4, 4, 0, 0]} />
                <Bar dataKey="NFHS-6 (2023–24)" fill="#b44527" isAnimationActive={false} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4-Round Maharashtra & India Trend Picker */}
        <div className="viz-card" style={{ marginTop: "16px" }}>
          <div className="viz-card-head" style={{ flexWrap: "wrap", gap: "10px" }}>
            <div>
              <h3>
                {lang === "en"
                  ? "Maharashtra & India 4-Round Trend (NFHS-3 → NFHS-6)"
                  : "महाराष्ट्र व भारत ४-फेरी कल (NFHS-3 ते NFHS-6)"}
              </h3>
              <p>
                {lang === "en"
                  ? `Harmonized state/national series (74 indicators · Pakhare et al., Zenodo DOI 10.5281/zenodo.20460014). State/India only — not Nanded district.`
                  : "फक्त महाराष्ट्र व भारत पातळीवरील सुसंगत मालिका (नांदेड जिल्हा नाही)."}
              </p>
            </div>
            <select
              className="cat-select"
              aria-label="Select 4-round benchmark indicator"
              value={trendIndicator}
              onChange={(e) => setTrendIndicator(e.target.value)}
              style={{ maxWidth: "360px" }}
            >
              {FOUR_ROUND_ROWS.map((r) => (
                <option key={r.indicator} value={r.indicator}>
                  {r.indicator}
                </option>
              ))}
            </select>
          </div>
          <div style={{ width: "100%", height: 240 }}>
            <ResponsiveContainer>
              <LineChart data={trendSeries} margin={{ top: 8, right: 24, left: -4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" vertical={false} />
                <XAxis dataKey="round" tick={{ fill: "var(--ed-ink-soft)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "var(--ed-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="recharts-custom-tip">
                        <strong>{label} — {activeTrendRow?.indicator}</strong>
                        {payload.map((p, i) => (
                          <div key={i} className="tip-row">
                            <span><i style={{ background: p.color ?? "#1d4d3a" }} />{p.name}</span>
                            <b>{p.value ?? "—"}</b>
                          </div>
                        ))}
                      </div>
                    );
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="Maharashtra" stroke="#1d4d3a" strokeWidth={2.5} dot={{ r: 4 }} isAnimationActive={false} connectNulls />
                <Line type="monotone" dataKey="India" stroke="#b8844c" strokeWidth={2.5} strokeDasharray="5 4" dot={{ r: 4 }} isAnimationActive={false} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="micro-note" style={{ marginTop: "6px", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
            <span>Section: {activeTrendRow?.section} · Null rounds indicate indicator was not collected in that survey round.</span>
            <a href="https://doi.org/10.5281/zenodo.20460014" target="_blank" rel="noreferrer" className="inline-link">
              Zenodo DOI 10.5281/zenodo.20460014 <ArrowUpRight size={12} />
            </a>
          </div>
        </div>

        {/* Searchable Provisional 93-Row Table */}
        <div className="table-card" style={{ marginTop: "16px", padding: "14px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "10px" }}>
            <strong style={{ fontSize: "0.95rem" }}>
              {lang === "en"
                ? `Provisional Nanded NFHS-6 register (${NFHS6_ROWS.length} rows)`
                : `तात्पुरती नांदेड NFHS-6 यादी (${NFHS6_ROWS.length} ओळी)`}
            </strong>
            <label className="nfhs-search" style={{ maxWidth: "300px" }}>
              <Search size={14} />
              <input
                value={nfhs6Query}
                onChange={(e) => setNfhs6Query(e.target.value)}
                placeholder={lang === "en" ? "Filter NFHS-6 rows…" : "ओळी शोधा…"}
              />
            </label>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table className="clean-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Indicator (provisional sheet wording)</th>
                  <th>NFHS-5 (sheet)</th>
                  <th>NFHS-6 (2023–24)</th>
                  <th>Δ pts</th>
                </tr>
              </thead>
              <tbody>
                {nfhs6FilteredRows.map((r) => (
                  <tr key={r.num}>
                    <td><code>{r.num}</code></td>
                    <td>
                      <div>{r.label}</div>
                      {r.discrepancy_note && (
                        <small className="nfhs-warn" style={{ display: "inline-flex", marginTop: "3px" }}>
                          <AlertCircle size={11} /> {r.discrepancy_note}
                        </small>
                      )}
                      {r.small_sample_flag && (
                        <small className="muted-cell" style={{ display: "block" }}>Small-sample / suppressed raw cell (* or —)</small>
                      )}
                    </td>
                    <td>{r.nfhs5_in_nfhs6_sheet ?? r.nfhs5_raw}</td>
                    <td><strong>{r.nfhs6_2023_24 ?? r.nfhs6_raw}</strong></td>
                    <td>
                      {r.delta_pts !== null ? (
                        <span className={`verdict-chip ${r.polarity === "higher_better" ? (r.delta_pts >= 0 ? "good" : "bad") : r.polarity === "lower_better" ? (r.delta_pts <= 0 ? "good" : "bad") : "neutral"}`}>
                          {r.delta_pts > 0 ? `+${r.delta_pts}` : r.delta_pts}
                        </span>
                      ) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!nfhs6Query.trim() && (
            <div style={{ marginTop: "10px", textAlign: "center" }}>
              <div className="ed-toggle-pair" style={{ display: "inline-flex" }}>
                <button type="button" className={showAllNfhs6 ? "active" : ""} onClick={() => setShowAllNfhs6((v) => !v)}>
                  {showAllNfhs6 ? "Show first 20 rows" : `Expand all ${NFHS6_ROWS.length} rows`}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* HeiGIT (Feb 2026) Modeled Road Travel Time to Hospitals */}
      <section style={{ marginTop: "36px" }} aria-labelledby="heigit-heading">
        <div className="page-header" style={{ marginBottom: "14px" }}>
          <p className="eyebrow">
            {lang === "en"
              ? "MODELED ACCESS · HEIGIT / HDX (FEB 2026) · CC BY-SA"
              : "रस्ता प्रवास वेळ · HeiGIT / HDX (फेब्रुवारी २०२६)"}
          </p>
          <h2 id="heigit-heading" style={{ fontSize: "1.4rem", margin: "4px 0 8px" }}>
            {lang === "en"
              ? "Road travel time to OSM-mapped hospitals: Nanded vs peer districts"
              : "OSM रुग्णालयांपर्यंतचा रस्ता प्रवास वेळ: नांदेड विरुद्ध इतर जिल्हे"}
          </h2>
          <p className="page-lead">
            {lang === "en"
              ? "Cumulative share of modeled population (3.78M) reaching a mapped hospital by road within 10 to 120 minutes, compared with neighbouring Marathwada districts and Pune."
              : "१० ते १२० मिनिटांत रस्त्याने रुग्णालयात पोहोचू शकणारी अंदाजित लोकसंख्या (%)."}
          </p>
        </div>

        <div className="warn-banner" style={{ marginBottom: "14px" }}>
          <AlertCircle size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
          <div>
            <strong>OSM-completeness caveat (read before citing):</strong> {heigitRaw.caveat}{" "}
            <a href={heigitRaw.source_url} target="_blank" rel="noreferrer" className="inline-link">
              HDX / HeiGIT dataset <ArrowUpRight size={12} />
            </a>
          </div>
        </div>

        <div className="viz-card">
          <div className="cs-nums-grid" style={{ marginBottom: "14px", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" }}>
            <div><strong>{heigitRaw.nanded_by_minute[2].population_share_pct}%</strong><span>Within 30 min (OSM-mapped)</span></div>
            <div><strong>{heigitRaw.nanded_by_minute[5].population_share_pct}%</strong><span>Within 60 min (OSM-mapped)</span></div>
            <div><strong>{heigitRaw.nanded_by_minute[8].population_share_pct}%</strong><span>Within 90 min (OSM-mapped)</span></div>
            <div><strong>{(heigitRaw.modeled_total_population_2026 / 1e6).toFixed(2)}M</strong><span>Modeled 2026 grid pop.</span></div>
            <div><strong>0 rows</strong><span>Nanded primary-care file</span></div>
          </div>
          <div style={{ width: "100%", height: 290 }}>
            <ResponsiveContainer>
              <LineChart data={heigitRaw.district_comparison_pct} margin={{ top: 8, right: 20, left: -4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ed-line)" vertical={false} />
                <XAxis dataKey="time_min" unit="m" tick={{ fill: "var(--ed-ink-soft)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fill: "var(--ed-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="recharts-custom-tip">
                        <strong>Within {label} min by road</strong>
                        {payload.map((p, i) => (
                          <div key={i} className="tip-row">
                            <span><i style={{ background: p.color ?? "#1d4d3a" }} />{p.name}</span>
                            <b>{p.value ?? "—"}%</b>
                          </div>
                        ))}
                      </div>
                    );
                  }}
                />
                <Legend verticalAlign="top" height={30} wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="Nanded" stroke="#b44527" strokeWidth={3} dot={{ r: 3 }} isAnimationActive={false} connectNulls />
                <Line type="monotone" dataKey="Latur" stroke="#1d4d3a" strokeWidth={2} dot={false} isAnimationActive={false} connectNulls />
                <Line type="monotone" dataKey="Parbhani" stroke="#2d5f78" strokeWidth={2} dot={false} isAnimationActive={false} connectNulls />
                <Line type="monotone" dataKey="Hingoli" stroke="#8c6239" strokeWidth={2} strokeDasharray="4 3" dot={false} isAnimationActive={false} connectNulls />
                <Line type="monotone" dataKey="Yavatmal" stroke="#6d4270" strokeWidth={1.8} strokeDasharray="4 3" dot={false} isAnimationActive={false} connectNulls />
                <Line type="monotone" dataKey="Pune" stroke="#6e7770" strokeWidth={1.8} strokeDasharray="2 3" dot={false} isAnimationActive={false} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="micro-note" style={{ marginTop: "6px", marginBottom: 0 }}>
            Nov 2026 OSM building-polygon check (<code>osm-healthcare-2026-11-27</code>): <code>{heigitRaw.osm_2026_11_27_audit.features_in_nanded_bbox}</code> features inside Nanded bbox (mostly neighbouring Hingoli/Basmath/Nizamabad/Udgir); <strong>{heigitRaw.osm_2026_11_27_audit.nanded_quarantined_rows_rescued}</strong> quarantined rows rescued — confirming OSM under-mapping drives part of the gap.
          </p>
        </div>
      </section>
    </div>
  );
}
