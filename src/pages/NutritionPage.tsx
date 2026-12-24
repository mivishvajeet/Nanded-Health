import { useMemo } from "react";
import { ArrowRight, MapPin } from "lucide-react";
import { ANGANWADI_DOC, getAnganwadisForTaluka } from "../lib/anganwadis";
import { NANDED_TALUKA_FEATURES } from "../lib/geography";
import { NFHS_INDICATORS } from "../lib/indicators";
import { navigateTo } from "../lib/router";
import { formatInteger } from "../lib/villages";
import type { Lang } from "../types/atlas";

const NUTRITION_NUMS = [73, 74, 81, 84, 33, 49];

export function NutritionPage({ lang }: { lang: Lang }) {
  const rows = useMemo(
    () =>
      NANDED_TALUKA_FEATURES.map((f) => {
        const p = f.properties;
        const awc = getAnganwadisForTaluka(p.subdistrict_lgd_code);
        return {
          code: p.subdistrict_lgd_code,
          name: lang === "en" ? p.name_en : p.name_mr,
          nameEn: p.name_en,
          count: awc?.anganwadi_count ?? 0,
          mini: awc?.mini_count ?? 0,
          sectors: awc?.sector_count ?? 0,
        };
      }).sort((a, b) => b.count - a.count),
    [lang]
  );

  const max = Math.max(...rows.map((r) => r.count), 1);
  const indMap = useMemo(() => new Map(NFHS_INDICATORS.map((i) => [i.num, i])), []);

  return (
    <div className="page-container">
      <div className="page-header">
        <p className="eyebrow">{lang === "en" ? "ANGANWADI & NUTRITION" : "अंगणवाडी व पोषण"}</p>
        <h1>
          {lang === "en"
            ? `${ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")} Anganwadi centres across 16 talukas`
            : `१६ तालुक्यांमधील ${ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")} अंगणवाडी केंद्रे`}
        </h1>
        <p className="page-lead">
          {lang === "en"
            ? "PM GatiShakti / ICDS Anganwadi counts verified inside Nanded boundaries (48 out-of-district geocodes excluded). Click any taluka bar to explore clustered Anganwadi icons on the map."
            : "PM GatiShakti / ICDS अंतर्गत पडताळलेल्या अंगणवाड्या. कोणत्याही तालुक्यावर क्लिक करून नकाशावर पहा."}
        </p>
        <button type="button" className="btn-primary" onClick={() => navigateTo("map", { anganwadis: "1" })}>
          <MapPin size={15} /> {lang === "en" ? "View all 4,121 on interactive map" : "नकाशावर सर्व ४,१२१ पहा"}
        </button>
      </div>

      <div className="two-panel-grid">
        <div className="chart-card">
          <div className="chart-card-head">
            <h3>{lang === "en" ? "Anganwadis by taluka" : "तालुक्यानुसार अंगणवाड्या"}</h3>
          </div>
          <div className="taluka-bars">
            {rows.map((r) => (
              <button
                key={r.code}
                type="button"
                className="bar-row"
                onClick={() => navigateTo("map", { taluka: r.nameEn, anganwadis: "1" })}
              >
                <span className="bar-label">{r.name}</span>
                <span className="bar-track">
                  <span className="bar-fill awc" style={{ width: `${(r.count / max) * 100}%` }} />
                </span>
                <span className="bar-value">{formatInteger(r.count, lang)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-card-head">
            <h3>{lang === "en" ? "Key child & maternal nutrition indicators (NFHS-5)" : "प्रमुख पोषण व माता निर्देशक (NFHS-5)"}</h3>
          </div>
          <div className="nut-list">
            {NUTRITION_NUMS.map((num) => {
              const ind = indMap.get(num);
              if (!ind || ind.nanded_nfhs5 === null) return null;
              return (
                <div key={num} className="nut-item">
                  <span>{ind.label}</span>
                  <div>
                    <strong>{ind.nanded_nfhs5}%</strong>
                    <small>MH {ind.mh_nfhs5_total}% · IN {ind.india_nfhs5_total}%</small>
                  </div>
                </div>
              );
            })}
          </div>
          <button type="button" className="text-cta" onClick={() => navigateTo("indicators")}>
            Compare all 104 indicators <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
