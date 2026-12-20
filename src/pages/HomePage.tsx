import { useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  Baby,
  BarChart3,
  BookOpen,
  Building2,
  GraduationCap,
  Map as MapIcon,
  Search,
  ShieldCheck,
} from "lucide-react";
import { AtlasMap } from "../components/AtlasMap";
import { FacilityIcon } from "../components/FacilityIcon";
import { ANGANWADI_DOC } from "../lib/anganwadis";
import { curatedDiseaseEvents } from "../lib/curatedData";
import { CATEGORY_LABELS, FACILITIES_DOC, searchFacilities } from "../lib/facilities";
import { searchTalukas } from "../lib/geography";
import { NFHS_INDICATORS } from "../lib/indicators";
import { navigateTo } from "../lib/router";
import { NANDED_VILLAGES, searchVillages } from "../lib/villages";
import sourcesRaw from "../../data/catalog/sources.json";
import type { Lang } from "../types/atlas";

interface HomePageProps {
  lang: Lang;
  theme: "light" | "dark";
}

const SOURCE_COUNT = (sourcesRaw as { sources: unknown[] }).sources.length;

const SNAPSHOT_ITEMS = [
  {
    num: 81,
    titleEn: "Young children with anaemia",
    titleMr: "लहान मुलांमधील अ‍ॅनिमिया",
    period: "2019–21 · Ages 6–59 months",
    goodIfHigher: false,
  },
  {
    num: 33,
    titleEn: "Mothers with 4+ check-ups",
    titleMr: "४+ गरोदरपण तपासण्या",
    period: "2019–21 · Antenatal visits",
    goodIfHigher: true,
  },
  {
    num: 49,
    titleEn: "Fully vaccinated toddlers",
    titleMr: "पूर्ण लसीकरण (१–२ वर्षे)",
    period: "2019–21 · Ages 12–23 months",
    goodIfHigher: true,
  },
  {
    num: 12,
    titleEn: "Homes with health insurance",
    titleMr: "आरोग्य विमा असलेली कुटुंबे",
    period: "2019–21 · Household survey",
    goodIfHigher: true,
  },
];

export function HomePage({ lang, theme }: HomePageProps) {
  const [query, setQuery] = useState("");
  const indMap = useMemo(() => new Map(NFHS_INDICATORS.map((i) => [i.num, i])), []);

  const facHits = useMemo(() => searchFacilities(query, 5), [query]);
  const vilHits = useMemo(() => searchVillages(query, 5), [query]);
  const talHits = useMemo(() => (query.trim().length >= 2 ? searchTalukas(query).slice(0, 4) : []), [query]);
  const hasSearch = query.trim().length >= 2;

  const topics = [
    {
      route: "facilities" as const,
      Icon: Building2,
      titleEn: "Healthcare Infrastructure",
      titleMr: "आरोग्य सुविधा",
      descEn: `${FACILITIES_DOC.mapped_count} mapped hospitals, PHCs, CHCs, Sub-Centres, Urban Centres & blood banks.`,
      descMr: `${FACILITIES_DOC.mapped_count} पडताळलेली रुग्णालये, PHC, उपकेंद्रे व रक्तपेढ्या.`,
    },
    {
      route: "indicators" as const,
      Icon: BarChart3,
      titleEn: "Health Indicators",
      titleMr: "आरोग्य निर्देशक",
      descEn: "Compare Nanded against Maharashtra and India across 104 official survey indicators.",
      descMr: "१०४ अधिकृत निर्देशकांवर नांदेड, महाराष्ट्र व भारताची तुलना.",
    },
    {
      route: "diseases" as const,
      Icon: Activity,
      titleEn: "Disease & Surveillance",
      titleMr: "रोग व निगराणी",
      descEn: `${curatedDiseaseEvents.length} verified IDSP outbreak records (2025–26) with case vs lab sample counts separated.`,
      descMr: `२०२५–२६ मधील ${curatedDiseaseEvents.length} प्रमाणित IDSP उद्रेक नोंदी व प्रयोगशाळा माहिती.`,
    },
    {
      route: "nutrition" as const,
      Icon: Baby,
      titleEn: "Anganwadi & Nutrition",
      titleMr: "अंगणवाडी व पोषण",
      descEn: `${ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")} verified ICDS Anganwadis and child nutrition outcomes.`,
      descMr: `${ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")} अंगणवाड्या आणि बालपोषण स्थिती.`,
    },
    {
      route: "education" as const,
      Icon: GraduationCap,
      titleEn: "Medical Education",
      titleMr: "वैद्यकीय शिक्षण",
      descEn: "Government & private medical, ayurveda, dental, physiotherapy & pharmacy institutions.",
      descMr: "शासकीय व खाजगी वैद्यकीय, आयुर्वेद, दंत व फार्मसी महाविद्यालये.",
    },
    {
      route: "case-studies" as const,
      Icon: BookOpen,
      titleEn: "Case Studies",
      titleMr: "केस स्टडी",
      descEn: "Deep, evidence-backed stories with interactive timelines, maps, and limitations.",
      descMr: "सखोल पुराव्यांवर आधारित परस्परसंवादी कथा व टाइमलाइन.",
    },
  ];

  return (
    <div className="home-page">
      {/* 1. Calm, Purposeful Hero with Prominent Search */}
      <section className="home-hero">
        <p className="eyebrow">
          {lang === "en" ? "PUBLIC HEALTH INFORMATION PLATFORM · MAHARASHTRA" : "सार्वजनिक आरोग्य माहिती व्यासपीठ · महाराष्ट्र"}
        </p>
        <h1>
          {lang === "en"
            ? "Understand healthcare across every taluka and village of Nanded."
            : "नांदेडमधील प्रत्येक तालुका व गावातील आरोग्य व्यवस्था सोप्या भाषेत समजून घ्या."}
        </h1>
        <p className="home-lead">
          {lang === "en"
            ? `Explore ${FACILITIES_DOC.mapped_count} verified health facilities, ${ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")} Anganwadis, ${NANDED_VILLAGES.length.toLocaleString("en-IN")} revenue villages, and official health surveys — built for citizens, students, journalists, and policymakers.`
            : `${FACILITIES_DOC.mapped_count} पडताळलेली आरोग्य केंद्रे, ${ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")} अंगणवाड्या, ${NANDED_VILLAGES.length.toLocaleString("en-IN")} महसूल गावे आणि अधिकृत आरोग्य सर्वेक्षण — नागरिक, विद्यार्थी, पत्रकार व धोरणकर्त्यांसाठी.`}
        </p>

        <div className="home-search-wrap">
          <div className="home-search-box">
            <Search size={18} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === "en"
                  ? "Find a village, taluka, hospital, PHC or blood bank…"
                  : "गाव, तालुका, रुग्णालय, PHC किंवा रक्तपेढी शोधा…"
              }
              aria-label="Search Nanded Health Atlas"
            />
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigateTo("map")}
            >
              <MapIcon size={15} />
              {lang === "en" ? "Explore Map" : "नकाशा पहा"}
            </button>
          </div>

          {hasSearch && (
            <div className="home-search-results" role="region" aria-label="Search results">
              {facHits.length === 0 && vilHits.length === 0 && talHits.length === 0 ? (
                <p className="hs-empty">
                  {lang === "en" ? "No matching village, taluka, or facility found." : "जुळणारे नाव आढळले नाही."}
                </p>
              ) : (
                <>
                  {facHits.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => navigateTo("map", { facility: f.id })}
                    >
                      <FacilityIcon category={f.category} size={16} />
                      <span>
                        <b>{f.name}</b>
                        <small>{CATEGORY_LABELS[f.category][lang]} · {f.spatial_taluka ?? f.reported_taluka}</small>
                      </span>
                      <ArrowRight size={14} />
                    </button>
                  ))}
                  {vilHits.map((v) => (
                    <button
                      key={v.vil_lgd}
                      type="button"
                      onClick={() => navigateTo("map", { village: v.vil_lgd })}
                    >
                      <span className="hs-tag">Village</span>
                      <span>
                        <b>{v.name}</b>
                        <small>{v.taluka} · LGD {v.vil_lgd}</small>
                      </span>
                      <ArrowRight size={14} />
                    </button>
                  ))}
                  {talHits.map(({ feature }) => (
                    <button
                      key={feature.properties.subdistrict_lgd_code}
                      type="button"
                      onClick={() => navigateTo("map", { taluka: feature.properties.name_en })}
                    >
                      <span className="hs-tag">Taluka</span>
                      <span>
                        <b>{lang === "en" ? feature.properties.name_en : feature.properties.name_mr}</b>
                        <small>LGD {feature.properties.subdistrict_lgd_code}</small>
                      </span>
                      <ArrowRight size={14} />
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 2. Clean Interactive Map Preview */}
      <section className="home-map-section">
        <div className="section-head-row">
          <div>
            <p className="eyebrow">{lang === "en" ? "INTERACTIVE MAP PREVIEW" : "नकाशा आढावा"}</p>
            <h2>{lang === "en" ? "Nanded district across 16 talukas" : "१६ तालुक्यांमधील नांदेड जिल्हा"}</h2>
          </div>
          <button type="button" className="text-cta" onClick={() => navigateTo("map")}>
            {lang === "en" ? "Open full map workspace" : "संपूर्ण नकाशा उघडा"} <ArrowRight size={14} />
          </button>
        </div>
        <div className="home-map-frame">
          <AtlasMap
            lang={lang}
            theme={theme}
            view="care"
            selectedTaluka={null}
            selectedVillageLgd={null}
            selectedFacilityId={null}
            onSelectTaluka={(name) => name && navigateTo("map", { taluka: name })}
            onSelectVillage={(lgd) => lgd && navigateTo("map", { village: lgd })}
            onSelectFacility={(id) => id && navigateTo("map", { facility: id })}
            resetSignal={0}
            compact
          />
        </div>
      </section>

      {/* 3. Calm 4-Indicator District Health Snapshot */}
      <section className="home-section">
        <div className="section-head-row">
          <div>
            <p className="eyebrow">{lang === "en" ? "DISTRICT HEALTH SNAPSHOT · NFHS-5 (2019–21)" : "आरोग्य स्थिती · NFHS-5 (२०१९–२१)"}</p>
            <h2>{lang === "en" ? "Four numbers worth knowing first" : "प्रथम समजून घेण्याजोगे चार आकडे"}</h2>
          </div>
          <button type="button" className="text-cta" onClick={() => navigateTo("indicators")}>
            {lang === "en" ? "Compare all 104 indicators" : "सर्व १०४ निर्देशक पहा"} <ArrowRight size={14} />
          </button>
        </div>

        <div className="snapshot-grid">
          {SNAPSHOT_ITEMS.map((item) => {
            const ind = indMap.get(item.num);
            if (!ind || ind.nanded_nfhs5 === null) return null;
            const n = Math.round(ind.nanded_nfhs5);
            return (
              <button
                key={item.num}
                type="button"
                className="snapshot-card"
                onClick={() => navigateTo("indicators")}
              >
                <span className="snap-period">{item.period}</span>
                <h3>{lang === "en" ? item.titleEn : item.titleMr}</h3>
                <div className="snap-value">
                  <strong>{ind.nanded_nfhs5}%</strong>
                  <span>{lang === "en" ? `About ${n} out of 100` : `१०० पैकी सुमारे ${n}`}</span>
                </div>
                <div className="snap-compare">
                  {ind.mh_nfhs5_total !== null && <span>MH: {ind.mh_nfhs5_total}%</span>}
                  {ind.india_nfhs5_total !== null && <span>India: {ind.india_nfhs5_total}%</span>}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Explore Health Information Directory */}
      <section className="home-section">
        <div className="section-head-row">
          <div>
            <p className="eyebrow">{lang === "en" ? "EXPLORE BY TOPIC" : "विषयानुसार पहा"}</p>
            <h2>{lang === "en" ? "What would you like to understand?" : "तुम्हाला काय पहायचे आहे?"}</h2>
          </div>
        </div>
        <div className="topic-grid">
          {topics.map(({ route, Icon, titleEn, titleMr, descEn, descMr }) => (
            <button key={route} type="button" className="topic-card" onClick={() => navigateTo(route)}>
              <div className="topic-icon">
                <Icon size={20} />
              </div>
              <div>
                <h3>{lang === "en" ? titleEn : titleMr}</h3>
                <p>{lang === "en" ? descEn : descMr}</p>
              </div>
              <ArrowRight size={15} className="topic-arrow" />
            </button>
          ))}
        </div>
      </section>

      {/* 5. Featured Case Study Teaser */}
      <section className="home-feature-story">
        <div>
          <p className="eyebrow">{lang === "en" ? "FEATURED CASE STUDY · IDSP WEEK 33, 2025" : "निवडक केस स्टडी · IDSP आठवडा ३३, २०२५"}</p>
          <h2>
            {lang === "en"
              ? "Finding the right Elegaon: inside a documented Chikungunya report in Bhokar"
              : "योग्य एलगावचा शोध: भोकरमधील चिकुनगुनिया नोंदीचा अभ्यास"}
          </h2>
          <p>
            {lang === "en"
              ? "Nanded has three similarly named villages. Read how Gram Panchayat matching, repaired PHC Moghali coordinates, and careful case-vs-sample counting turn a single bulletin row into an accurate public record."
              : "नांदेडमध्ये सारख्या नावाची तीन गावे आहेत. ग्रामपंचायत जुळणी, PHC मोगळीचे दुरुस्त स्थान आणि रुग्ण विरुद्ध नमुना फरक कसा अचूक ठरतो हे पहा."}
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => navigateTo("case-studies")}
          >
            {lang === "en" ? "Read the full case study" : "संपूर्ण केस स्टडी वाचा"} <ArrowRight size={15} />
          </button>
        </div>
        <div className="feature-story-stats">
          <div><strong>10</strong><span>{lang === "en" ? "reported cases" : "नोंदवलेली प्रकरणे"}</span></div>
          <div><strong>0</strong><span>{lang === "en" ? "deaths reported" : "नोंदवलेले मृत्यू"}</span></div>
          <div><strong>6 / 6</strong><span>{lang === "en" ? "lab samples positive (not extra cases)" : "सकारात्मक नमुने (अतिरिक्त रुग्ण नाहीत)"}</span></div>
        </div>
      </section>

      {/* 6. Brief Data Transparency Link (no cluttered catalogue on Home!) */}
      <section className="home-transparency">
        <ShieldCheck size={22} />
        <div>
          <h3>{lang === "en" ? "Evidence first — every number traced to its source" : "प्रत्येक आकडा मूळ स्रोताशी जोडलेला"}</h3>
          <p>
            {lang === "en"
              ? `Built from ${SOURCE_COUNT} catalogued government reports, Census tables, and spatial registers. Missing values are never replaced with zero, and uncertain locations stay quarantined.`
              : `${SOURCE_COUNT} नोंदवलेल्या शासकीय अहवाल व नकाशांमधून तयार. उपलब्ध नसलेली माहिती शून्य म्हणून दाखवली जात नाही.`}
          </p>
        </div>
        <div className="transparency-actions">
          <button type="button" className="text-cta" onClick={() => navigateTo("resources")}>
            {lang === "en" ? "Browse Sources & Resources" : "स्रोत लायब्ररी पहा"} <ArrowRight size={14} />
          </button>
          <button type="button" className="text-cta muted" onClick={() => navigateTo("about")}>
            {lang === "en" ? "About & Methodology" : "कार्यपद्धती"}
          </button>
        </div>
      </section>
    </div>
  );
}
