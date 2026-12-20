import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, MinusCircle, Search, TrendingDown, TrendingUp } from "lucide-react";
import { getDeltaTone, NFHS_DOC, NFHS_INDICATORS } from "../lib/indicators";
import type { Lang, NfhsIndicator } from "../types/atlas";

interface NfhsExplorerProps {
  lang: Lang;
}

type SimpleTab =
  | "highlights"
  | "needs_attention"
  | "getting_better"
  | "maternal_care"
  | "nutrition_anaemia"
  | "immunisation_child_health"
  | "ncd_screening_risk"
  | "household_insurance"
  | "all";

interface StoryCardConfig {
  num: number;
  titleEn: string;
  titleMr: string;
  shortEn: string;
  shortMr: string;
}

const STORY_CARDS: StoryCardConfig[] = [
  {
    num: 81,
    titleEn: "Young kids with anaemia",
    titleMr: "लहान मुलांमधील अ‍ॅनिमिया",
    shortEn: "low iron in blood (6–59 months)",
    shortMr: "६–५९ महिने वयातील मुले",
  },
  {
    num: 33,
    titleEn: "4+ pregnancy check-ups",
    titleMr: "किमान ४ गरोदरपण तपासण्या",
    shortEn: "mothers getting full antenatal visits",
    shortMr: "संपूर्ण प्रसूतीपूर्व तपासणी",
  },
  {
    num: 49,
    titleEn: "Fully vaccinated toddlers",
    titleMr: "पूर्ण लसीकरण झालेली मुले",
    shortEn: "age 12–23 months",
    shortMr: "१२–२३ महिने वय",
  },
  {
    num: 42,
    titleEn: "Safe hospital births",
    titleMr: "रुग्णालयातील सुरक्षित प्रसूती",
    shortEn: "babies delivered in a facility",
    shortMr: "संस्थात्मक प्रसूती प्रमाण",
  },
  {
    num: 84,
    titleEn: "Women with anaemia",
    titleMr: "महिलांमधील अ‍ॅनिमिया",
    shortEn: "ages 15–49",
    shortMr: "वय १५–४९ वर्षे",
  },
  {
    num: 12,
    titleEn: "Families with health insurance",
    titleMr: "आरोग्य विमा असलेली कुटुंबे",
    shortEn: "any household member covered",
    shortMr: "किमान एक सदस्य विमाधारक",
  },
];

// Friendly one-line labels for key indicators so citizens don't need to decode survey jargon
const PLAIN_TITLES: Record<number, { en: string; mr: string }> = {
  12: { en: "Households with any health insurance", mr: "आरोग्य विमा असलेली कुटुंबे" },
  33: { en: "Mothers with 4+ pregnancy check-ups", mr: "किमान ४ प्रसूतीपूर्व तपासण्या" },
  42: { en: "Babies born in a hospital or clinic", mr: "रुग्णालयात झालेली प्रसूती" },
  43: { en: "Babies born in a government hospital", mr: "शासकीय रुग्णालयात प्रसूती" },
  49: { en: "Toddlers (1–2 yrs) fully vaccinated", mr: "पूर्ण लसीकरण झालेली बालके" },
  73: { en: "Children under 5 too short for age (stunted)", mr: "उंची कमी असलेली बालके (Stunting)" },
  74: { en: "Children under 5 too thin for height (wasted)", mr: "वजन कमी असलेली बालके (Wasting)" },
  81: { en: "Young children (6–59 mo) with anaemia", mr: "लहान मुलांमधील अ‍ॅनिमिया" },
  84: { en: "Women (15–49 yrs) with anaemia", mr: "महिलांमधील अ‍ॅनिमिया" },
  88: { en: "Women with high blood sugar (or on medicine)", mr: "महिलांमधील उच्च रक्तातील साखर" },
  91: { en: "Men with high blood sugar (or on medicine)", mr: "पुरुषांमधील उच्च रक्तातील साखर" },
  94: { en: "Women with high blood pressure (or on medicine)", mr: "महिलांमधील उच्च रक्तदाब" },
  97: { en: "Men with high blood pressure (or on medicine)", mr: "पुरुषांमधील उच्च रक्तदाब" },
  102: { en: "Men (15+) using any tobacco", mr: "तंबाखू वापरणारे पुरुष (१५+)" },
};

const TABS: { id: SimpleTab; en: string; mr: string }[] = [
  { id: "needs_attention", en: "Needs attention", mr: "तातडीने लक्ष देण्याची गरज" },
  { id: "getting_better", en: "Getting better", mr: "चांगली सुधारणा" },
  { id: "maternal_care", en: "Mothers & births", mr: "माता व प्रसूती" },
  { id: "nutrition_anaemia", en: "Nutrition & anaemia", mr: "पोषण व अ‍ॅनिमिया" },
  { id: "immunisation_child_health", en: "Vaccines", mr: "लसीकरण" },
  { id: "ncd_screening_risk", en: "Sugar & BP", mr: "साखर व रक्तदाब" },
  { id: "household_insurance", en: "Homes & water", mr: "पाणी व विमा" },
  { id: "all", en: "All 104", mr: "सर्व १०४" },
];

const ui = {
  en: {
    eyebrow: "DISTRICT HEALTH REPORT CARD · NFHS-5 SURVEY (2019–21)",
    title: "How healthy is Nanded compared to Maharashtra?",
    sub: "Simple picture from the official national family health survey. Each row compares Nanded's older 2015–16 numbers, newer 2019–21 numbers, and the Maharashtra average. District-wide picture only — not split by village.",
    outOfTen: "out of 10",
    outOfHundred: "out of 100",
    prevLabel: "2015–16",
    nowLabel: "Nanded 2019–21",
    mhLabel: "Maharashtra",
    goodBadge: "Getting better",
    badBadge: "Got worse",
    sameBadge: "About the same",
    beatsMh: "Better than MH",
    behindMh: "Behind MH",
    search: "Search (e.g., anaemia, vaccine, sugar, toilet)…",
    suppressed: "Too few people surveyed to show safely (not zero).",
    sourceFoot:
      "Data: NFHS-5 (2019–21) vs NFHS-4 (2015–16) District Fact Sheet mirror (pratapvardhan/NFHS-5 CSV of IIPS/MoHFW sheets; primary PDF spot-check & NFHS-6 pending).",
    empty: "No health indicators match that search.",
    fromPrev: "from 2015–16",
  },
  mr: {
    eyebrow: "जिल्हा आरोग्य अहवाल · NFHS-5 सर्वेक्षण (२०१९–२१)",
    title: "महाराष्ट्राच्या तुलनेत नांदेडची आरोग्य स्थिती",
    sub: "अधिकृत कुटुंब आरोग्य सर्वेक्षणातून सोपा आढावा. प्रत्येक ओळ २०१५–१६, २०१९–२१ (नांदेड) आणि महाराष्ट्र सरासरीची सरळ तुलना दाखवते.",
    outOfTen: "१० पैकी",
    outOfHundred: "१०० पैकी",
    prevLabel: "२०१५–१६",
    nowLabel: "नांदेड २०१९–२१",
    mhLabel: "महाराष्ट्र",
    goodBadge: "सुधारणा झाली",
    badBadge: "स्थिती खालावली",
    sameBadge: "स्थिर",
    beatsMh: "महाराष्ट्रापेक्षा चांगले",
    behindMh: "महाराष्ट्रापेक्षा मागे",
    search: "शोधा (उदा. अ‍ॅनिमिया, लस, साखर, पाणी)…",
    suppressed: "सुरक्षितरीत्या दाखवण्यासाठी नमुने अपुरे (<२५ प्रकरणे; शून्य नाही).",
    sourceFoot:
      "स्रोत: NFHS-5 (२०१९–२१) विरुद्ध NFHS-4 (२०१५–१६) जिल्हा माहितीपत्रकाचे CSV रूपांतरण (मूळ PDF तपासणी व NFHS-6 प्रतीक्षेत).",
    empty: "जुळणारा निर्देशक आढळला नाही.",
    fromPrev: "२०१५–१६ पासून",
  },
} as const;

function getMhComparison(ind: NfhsIndicator): "better" | "worse" | null {
  if (ind.nanded_nfhs5 === null || ind.mh_nfhs5_total === null || ind.polarity === "neutral") {
    return null;
  }
  const diff = ind.nanded_nfhs5 - ind.mh_nfhs5_total;
  if (Math.abs(diff) < 1.5) return null;
  if (ind.polarity === "higher_better") return diff > 0 ? "better" : "worse";
  return diff < 0 ? "better" : "worse";
}

function TenPersonStrip({ value, tone }: { value: number; tone: "good" | "bad" | "neutral" }) {
  const filled = Math.round(Math.max(0, Math.min(100, value)) / 10);
  return (
    <div className="ten-strip" aria-hidden="true">
      {Array.from({ length: 10 }).map((_, idx) => (
        <span
          key={idx}
          className={idx < filled ? `ten-pip filled ${tone}` : "ten-pip"}
        />
      ))}
    </div>
  );
}

export function NfhsExplorer({ lang }: NfhsExplorerProps) {
  const [tab, setTab] = useState<SimpleTab>("needs_attention");
  const [query, setQuery] = useState("");
  const t = ui[lang];

  const byNum = useMemo(
    () => new Map(NFHS_INDICATORS.map((i) => [i.num, i])),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NFHS_INDICATORS.filter((ind) => {
      if (q) {
        const plain = PLAIN_TITLES[ind.num];
        const hay = `${ind.label} ${plain?.en ?? ""} ${plain?.mr ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (tab === "all") return true;
      if (tab === "needs_attention") {
        const tone = getDeltaTone(ind);
        const mhCmp = getMhComparison(ind);
        return (tone === "bad" && Math.abs(ind.delta ?? 0) >= 3) || (mhCmp === "worse" && ind.nanded_nfhs5 !== null);
      }
      if (tab === "getting_better") {
        return getDeltaTone(ind) === "good" && Math.abs(ind.delta ?? 0) >= 4;
      }
      return ind.group === tab;
    }).sort((a, b) => {
      if (tab === "needs_attention" || tab === "getting_better") {
        return Math.abs(b.delta ?? 0) - Math.abs(a.delta ?? 0);
      }
      return a.num - b.num;
    });
  }, [tab, query]);

  return (
    <section className="nfhs-band" aria-label={t.title}>
      <div className="analytics-head">
        <div>
          <p className="eyebrow">{t.eyebrow}</p>
          <h2>{t.title}</h2>
        </div>
        <p className="analytics-sub">{t.sub}</p>
      </div>

      {/* 6 At-a-Glance "Out of 10" Visual Story Cards */}
      <div className="story-grid">
        {STORY_CARDS.map((card) => {
          const ind = byNum.get(card.num);
          if (!ind || ind.nanded_nfhs5 === null) return null;
          const val = ind.nanded_nfhs5;
          const tenVal = Math.round(val / 10);
          const tone =
            card.num === 12
              ? "bad"
              : getDeltaTone(ind) === "neutral"
                ? getMhComparison(ind) === "worse"
                  ? "bad"
                  : "good"
                : getDeltaTone(ind);
          const mhCmp = getMhComparison(ind);
          return (
            <article key={card.num} className={`story-card ${tone}`}>
              <div className="story-top">
                <span className="story-title">{lang === "en" ? card.titleEn : card.titleMr}</span>
                <span className={`story-pill ${tone}`}>
                  {tone === "good" ? (
                    <><TrendingUp size={11} /> {t.goodBadge}</>
                  ) : (
                    <><TrendingDown size={11} /> {t.badBadge}</>
                  )}
                </span>
              </div>
              <div className="story-big">
                <strong>{Math.round(val)}%</strong>
                <span>
                  ≈ {tenVal} {t.outOfTen}
                </span>
              </div>
              <TenPersonStrip value={val} tone={tone} />
              <div className="story-meta">
                <span>{lang === "en" ? card.shortEn : card.shortMr}</span>
                <span>
                  {ind.nanded_nfhs4 !== null && (
                    <>
                      {t.prevLabel}: <b>{Math.round(ind.nanded_nfhs4)}%</b> ·{" "}
                    </>
                  )}
                  {ind.mh_nfhs5_total !== null && (
                    <>
                      MH: <b>{Math.round(ind.mh_nfhs5_total)}%</b>
                    </>
                  )}
                </span>
                {mhCmp && (
                  <em className={`mh-flag ${mhCmp}`}>
                    {mhCmp === "better" ? t.beatsMh : t.behindMh}
                  </em>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Simple citizen tabs + search */}
      <div className="nfhs-controls">
        <div className="nfhs-tabs" role="tablist" aria-label="Health report card topics">
          {TABS.map((tb) => (
            <button
              key={tb.id}
              type="button"
              role="tab"
              aria-selected={tab === tb.id}
              className={tab === tb.id ? "active" : ""}
              onClick={() => setTab(tb.id)}
            >
              {lang === "en" ? tb.en : tb.mr}
            </button>
          ))}
        </div>
        <label className="nfhs-search">
          <Search size={14} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
            aria-label={t.search}
          />
        </label>
      </div>

      {/* Clear human-readable legend */}
      <div className="simple-bar-legend">
        <span><i className="leg-prev" />{t.prevLabel}</span>
        <span><i className="leg-now-good" />{t.nowLabel} ({t.goodBadge})</span>
        <span><i className="leg-now-bad" />{t.nowLabel} ({t.badBadge})</span>
        <span><i className="leg-mh" />{t.mhLabel}</span>
        <span className="nfhs-count">{filtered.length} / {NFHS_DOC.indicator_count}</span>
      </div>

      {/* Clean side-by-side 3-bar comparison rows */}
      <div className="simple-nfhs-list">
        {filtered.length === 0 ? (
          <p className="rail-empty">{t.empty}</p>
        ) : (
          filtered.map((ind) => {
            const tone = getDeltaTone(ind);
            const mhCmp = getMhComparison(ind);
            const max =
              ind.unit === "%"
                ? 100
                : Math.max(
                    1000,
                    ind.nanded_nfhs5 ?? 0,
                    ind.nanded_nfhs4 ?? 0,
                    ind.mh_nfhs5_total ?? 0
                  );
            const plain = PLAIN_TITLES[ind.num];
            const pct = (v: number | null) =>
              v === null ? 0 : Math.min((v / max) * 100, 100);

            return (
              <div key={`${ind.num}-${ind.label}`} className="simple-row">
                <div className="simple-row-info">
                  <div className="simple-title">
                    {plain ? (lang === "en" ? plain.en : plain.mr) : ind.label}
                  </div>
                  {plain && <div className="simple-raw">{ind.label}</div>}
                  {ind.suppressed && (
                    <small className="nfhs-warn">
                      <AlertCircle size={11} /> {t.suppressed}
                    </small>
                  )}
                  {!ind.suppressed && ind.note_nfhs5 && ind.note_nfhs5.includes("25-49") && (
                    <small className="nfhs-warn">
                      <AlertCircle size={11} /> {ind.note_nfhs5}
                    </small>
                  )}
                </div>

                {ind.suppressed ? (
                  <div className="simple-bars-suppressed">—</div>
                ) : (
                  <div className="simple-bars">
                    <div className="sbar-line">
                      <span className="sbar-lbl">{t.prevLabel}</span>
                      <div className="sbar-track">
                        <div className="sbar-fill prev" style={{ width: `${pct(ind.nanded_nfhs4)}%` }} />
                      </div>
                      <span className="sbar-val">
                        {ind.nanded_nfhs4 !== null
                          ? `${ind.nanded_nfhs4}${ind.unit === "%" ? "%" : ""}`
                          : "—"}
                      </span>
                    </div>
                    <div className="sbar-line">
                      <span className="sbar-lbl strong">{t.nowLabel}</span>
                      <div className="sbar-track">
                        <div
                          className={`sbar-fill now ${tone}`}
                          style={{ width: `${pct(ind.nanded_nfhs5)}%` }}
                        />
                      </div>
                      <strong className="sbar-val strong">
                        {ind.nanded_nfhs5 !== null
                          ? `${ind.nanded_nfhs5}${ind.unit === "%" ? "%" : ""}`
                          : "—"}
                      </strong>
                    </div>
                    <div className="sbar-line">
                      <span className="sbar-lbl">{t.mhLabel}</span>
                      <div className="sbar-track">
                        <div className="sbar-fill mh" style={{ width: `${pct(ind.mh_nfhs5_total)}%` }} />
                      </div>
                      <span className="sbar-val">
                        {ind.mh_nfhs5_total !== null
                          ? `${ind.mh_nfhs5_total}${ind.unit === "%" ? "%" : ""}`
                          : "—"}
                      </span>
                    </div>
                  </div>
                )}

                <div className="simple-verdict">
                  {ind.delta !== null && (
                    <span className={`verdict-chip ${tone}`}>
                      {tone === "good" ? (
                        <CheckCircle2 size={11} />
                      ) : tone === "bad" ? (
                        <AlertCircle size={11} />
                      ) : (
                        <MinusCircle size={11} />
                      )}
                      {ind.delta > 0 ? `+${ind.delta}` : ind.delta}
                    </span>
                  )}
                  {mhCmp && (
                    <small className={`mh-flag ${mhCmp}`}>
                      {mhCmp === "better" ? t.beatsMh : t.behindMh}
                    </small>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <p className="chart-footnote nfhs-foot">{t.sourceFoot}</p>
    </section>
  );
}
