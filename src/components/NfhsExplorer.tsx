import { useMemo, useState } from "react";
import { AlertCircle, Search } from "lucide-react";
import {
  getDeltaTone,
  NFHS_DOC,
  NFHS_GROUP_META,
  NFHS_INDICATORS,
} from "../lib/indicators";
import type { Lang, NfhsGroup, NfhsIndicator } from "../types/atlas";

interface NfhsExplorerProps {
  lang: Lang;
}

const text = {
  en: {
    eyebrow: "DISTRICT HEALTH SURVEY · NFHS-5 vs NFHS-4",
    title: "Nanded district health indicators vs Maharashtra",
    sub: "104 indicators from NFHS-5 (2019–21) compared with NFHS-4 (2015–16) and Maharashtra state average. District survey estimates only — never downscaled to talukas or villages.",
    search: "Filter indicators (e.g., anaemia, ANC, diabetes)…",
    legendN4: "NFHS-4 (2015–16)",
    legendN5: "NFHS-5 (2019–21)",
    legendMh: "Maharashtra NFHS-5",
    suppressed: "Suppressed (<25 unweighted cases — not zero)",
    sourceNote:
      "Source: pratapvardhan/NFHS-5 CSV transcription of official IIPS/MoHFW District Fact Sheets (secondary mirror; spot-check against primary PDF). NFHS-6 district PDF retrieval pending.",
    noMatches: "No indicators match that filter.",
  },
  mr: {
    eyebrow: "जिल्हा आरोग्य सर्वेक्षण · NFHS-5 विरुद्ध NFHS-4",
    title: "नांदेड जिल्हा आरोग्य निर्देशक विरुद्ध महाराष्ट्र",
    sub: "NFHS-5 (2019–21) मधील १०४ निर्देशक, NFHS-4 (2015–16) आणि महाराष्ट्र सरासरीसह. हे जिल्हा-स्तरीय अंदाज आहेत — तालुका किंवा गावासाठी वापरू नयेत.",
    search: "निर्देशक शोधा (उदा. अ‍ॅनिमिया, ANC, साखर)…",
    legendN4: "NFHS-4 (२०१५–१६)",
    legendN5: "NFHS-5 (२०१९–२१)",
    legendMh: "महाराष्ट्र NFHS-5",
    suppressed: "गोपनीय/अपर्याप्त नमुने (<२५ प्रकरणे — शून्य नाही)",
    sourceNote:
      "स्रोत: IIPS/MoHFW अधिकृत जिल्हा माहितीपत्रकांचे CSV रूपांतरण (pratapvardhan/NFHS-5). मूळ PDF तपासणी व NFHS-6 प्रतीक्षेत.",
    noMatches: "जुळणारा निर्देशक आढळला नाही.",
  },
} as const;

export function NfhsExplorer({ lang }: NfhsExplorerProps) {
  const [group, setGroup] = useState<NfhsGroup>("nutrition_anaemia");
  const [query, setQuery] = useState("");
  const t = text[lang];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NFHS_INDICATORS.filter((ind) => {
      if (group !== "all" && ind.group !== group) return false;
      if (q && !ind.label.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [group, query]);

  const maxForRow = (ind: NfhsIndicator) => (ind.unit === "%" ? 100 : Math.max(1000, ind.nanded_nfhs5 ?? 0, ind.nanded_nfhs4 ?? 0, ind.mh_nfhs5_total ?? 0));

  return (
    <section className="nfhs-band" aria-label={t.title}>
      <div className="analytics-head">
        <div>
          <p className="eyebrow">{t.eyebrow}</p>
          <h2>{t.title}</h2>
        </div>
        <p className="analytics-sub">{t.sub}</p>
      </div>

      <div className="nfhs-controls">
        <div className="nfhs-tabs" role="tablist" aria-label="NFHS indicator categories">
          {NFHS_GROUP_META.map((g) => (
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

      <div className="nfhs-legend">
        <span><i className="dot-n4" />{t.legendN4}</span>
        <span><i className="dot-n5" />{t.legendN5}</span>
        <span><i className="tick-mh" />{t.legendMh}</span>
        <span className="nfhs-count">{filtered.length} / {NFHS_DOC.indicator_count}</span>
      </div>

      <div className="nfhs-table">
        {filtered.length === 0 ? (
          <p className="rail-empty">{t.noMatches}</p>
        ) : (
          filtered.map((ind) => {
            const max = maxForRow(ind);
            const pct4 = ind.nanded_nfhs4 !== null ? Math.min((ind.nanded_nfhs4 / max) * 100, 100) : null;
            const pct5 = ind.nanded_nfhs5 !== null ? Math.min((ind.nanded_nfhs5 / max) * 100, 100) : null;
            const pctMh = ind.mh_nfhs5_total !== null ? Math.min((ind.mh_nfhs5_total / max) * 100, 100) : null;
            const tone = getDeltaTone(ind);
            const smallSample = Boolean(ind.note_nfhs5 && ind.note_nfhs5.includes("25-49"));

            return (
              <div key={`${ind.num}-${ind.label}`} className="nfhs-row">
                <div className="nfhs-label">
                  <span className="nfhs-num">#{ind.num}</span>
                  <div>
                    <div className="nfhs-name">{ind.label}</div>
                    {ind.suppressed && (
                      <small className="nfhs-warn">
                        <AlertCircle size={10} /> {t.suppressed}
                      </small>
                    )}
                    {!ind.suppressed && smallSample && (
                      <small className="nfhs-warn">
                        <AlertCircle size={10} /> {ind.note_nfhs5}
                      </small>
                    )}
                  </div>
                </div>

                <div className="nfhs-dumbbell" aria-hidden="true">
                  <div className="db-axis" />
                  {pct4 !== null && pct5 !== null && (
                    <div
                      className={`db-connector ${tone}`}
                      style={{
                        left: `${Math.min(pct4, pct5)}%`,
                        width: `${Math.abs(pct5 - pct4)}%`,
                      }}
                    />
                  )}
                  {pctMh !== null && (
                    <div
                      className="db-mh"
                      style={{ left: `${pctMh}%` }}
                      title={`Maharashtra NFHS-5: ${ind.mh_nfhs5_total}${ind.unit === "%" ? "%" : ""}`}
                    />
                  )}
                  {pct4 !== null && (
                    <div
                      className="db-n4"
                      style={{ left: `${pct4}%` }}
                      title={`Nanded NFHS-4: ${ind.nanded_nfhs4}${ind.unit === "%" ? "%" : ""}`}
                    />
                  )}
                  {pct5 !== null && (
                    <div
                      className={`db-n5 ${tone}`}
                      style={{ left: `${pct5}%` }}
                      title={`Nanded NFHS-5: ${ind.nanded_nfhs5}${ind.unit === "%" ? "%" : ""}`}
                    />
                  )}
                </div>

                <div className="nfhs-vals">
                  <strong className="v5">
                    {ind.nanded_nfhs5 !== null
                      ? `${ind.nanded_nfhs5}${ind.unit === "%" ? "%" : ""}`
                      : "—"}
                  </strong>
                  <span className="v4">
                    {ind.nanded_nfhs4 !== null
                      ? `${ind.nanded_nfhs4}${ind.unit === "%" ? "%" : ""}`
                      : "n/a"}
                  </span>
                  <span className="vmh">
                    {ind.mh_nfhs5_total !== null
                      ? `MH ${ind.mh_nfhs5_total}${ind.unit === "%" ? "%" : ""}`
                      : "—"}
                  </span>
                  {ind.delta !== null && (
                    <em className={`delta-chip ${tone}`}>
                      {ind.delta > 0 ? `+${ind.delta}` : ind.delta}
                    </em>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
      <p className="chart-footnote nfhs-foot">{t.sourceNote}</p>
    </section>
  );
}
