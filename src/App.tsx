import { useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Cross,
  Languages,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
} from "lucide-react";
import { AtlasMap } from "./components/AtlasMap";
import {
  findTalukaByName,
  formatAreaSqKm,
  getEventsForTaluka,
  NANDED_DISTRICT_FEATURE,
  NANDED_TALUKA_FEATURES,
  searchTalukas,
} from "./lib/geography";
import type { Lang, View } from "./types/atlas";

const text = {
  en: {
    title: "Nanded Healthcare Atlas",
    sub: "Find documented care. Follow reported disease events. Understand where health figures come from.",
    search: "Search taluka, LGD code or event locality",
    care: "Find care",
    disease: "Explore disease records",
    hospital: "Hospital activity",
    district: "Nanded district",
    eyebrow: "DISTRICT FIELD ATLAS · MAHARASHTRA",
    aside: "16 talukas · LGD boundaries verified",
    railTitle: "TALUKA INDEX",
    selected: "SELECTED PLACE",
    districtOverview: "District overview",
    districtScope: "Maharashtra · LGD 485 · Census 2011: 511",
    talukaScopeSuffix: "taluka · Nanded district",
    areaLabel: "Polygon area (derived)",
    areaUnit: "km²",
    areaNote: "Spheroidal area computed from unsimplified LGD reference polygon; not a cadastral survey.",
    codesLabel: "Administrative codes",
    boundaryStatusTitle: "LGD reference boundary connected",
    boundaryStatusBody:
      "District and 16 taluka polygons are active. Revenue-village polygons and verified facility points are queued for Milestones 2 and 3.",
    eventPeriodPrefix: "IDSP Week",
    reportedCasesSuffix: "reported cases",
    reportedDeathsSuffix: "deaths",
    samplesLabel: "Serum samples tested",
    positiveSuffix: "positive (not extra cases)",
    treatmentPrefix: "Treatment facility named:",
    testingPrefix: "Testing facility named:",
    sourcePrefix: "IDSP Week",
    eventLocalityNote: "Event locality geometry join pending; no unverified pin is plotted.",
    coverageTitle: "LOCAL RECORD COVERAGE",
    coverageText:
      "No verified village-level facility or service record is connected in Milestone 1. Unmerged PHC, RH/CHC/SDH, Sub-Centre and urban facility research exists on separate branches and awaits reconciliation in Milestone 3.",
    coverageDisease:
      "No curated IDSP bulletin event is linked to this taluka yet. Absence of a record does not mean zero disease.",
    resetToDistrict: "View Nanded district overview",
    language: "मराठी",
    privacy: "Public sources only · no individual patient records",
    notice:
      "LGD/Bharatmaps reference boundaries are active. Facility points remain hidden until coordinate evidence is verified.",
    noMatches: "No matching taluka or curated event locality.",
    eventMatchTag: "event locality",
    districtFactTalukas: "Talukas mapped",
    districtFactEvents: "Curated IDSP events",
    districtFactFacilities: "Mapped facilities",
    pendingVerification: "Pending coord. verification",
    footerTagline: "Evidence before inference · नोंदींवर आधारित माहिती",
    footerCutoff: "Research cutoff: 19 Dec 2026",
  },
  mr: {
    title: "नांदेड आरोग्य नकाशा",
    sub: "नोंदवलेल्या आरोग्य सेवा शोधा. रोग घटनांचा मागोवा घ्या. आरोग्य आकडे कुठून आले ते समजून घ्या.",
    search: "तालुका, LGD कोड किंवा घटना ठिकाण शोधा",
    care: "आरोग्य सेवा",
    disease: "रोग नोंदी",
    hospital: "रुग्णालयीन कामकाज",
    district: "नांदेड जिल्हा",
    eyebrow: "जिल्हा आरोग्य नकाशा · महाराष्ट्र",
    aside: "१६ तालुके · LGD सीमा जोडलेल्या",
    railTitle: "तालुका सूची",
    selected: "निवडलेले ठिकाण",
    districtOverview: "जिल्हा आढावा",
    districtScope: "महाराष्ट्र · LGD 485 · जनगणना २०११: 511",
    talukaScopeSuffix: "तालुका · नांदेड जिल्हा",
    areaLabel: "क्षेत्रफळ (भौमितिक गणना)",
    areaUnit: "चौ. किमी",
    areaNote: "LGD संदर्भ बहुभुजातून काढलेले गोलाकार क्षेत्रफळ; अधिकृत भूमापन आकडा वेगळा असू शकतो.",
    codesLabel: "प्रशासकीय कोड",
    boundaryStatusTitle: "LGD संदर्भ सीमा सक्रिय",
    boundaryStatusBody:
      "जिल्हा आणि १६ तालुका सीमा नकाशावर सक्रिय आहेत. महसूल गाव सीमा आणि प्रमाणित आरोग्य केंद्र बिंदू पुढील टप्प्यात जोडले जातील.",
    eventPeriodPrefix: "IDSP आठवडा",
    reportedCasesSuffix: "नोंदवलेली प्रकरणे",
    reportedDeathsSuffix: "मृत्यू",
    samplesLabel: "तपासलेले रक्तद्रव नमुने",
    positiveSuffix: "सकारात्मक (अतिरिक्त प्रकरणे नाहीत)",
    treatmentPrefix: "उपचार केंद्र (बुलेटिनमध्ये नोंदवलेले):",
    testingPrefix: "तपासणी प्रयोगशाळा (बुलेटिनमध्ये नोंदवलेली):",
    sourcePrefix: "IDSP आठवडा",
    eventLocalityNote: "घटना ठिकाणाची गाव-सीमा जोडणी बाकी; अंदाजे बिंदू दाखवलेला नाही.",
    coverageTitle: "स्थानिक नोंदींची उपलब्धता",
    coverageText:
      "पहिल्या टप्प्यात आरोग्य केंद्रांच्या प्रमाणित नोंदी जोडलेल्या नाहीत. PHC, RH/CHC/SDH, उपकेंद्र आणि नागरी केंद्रांचे संशोधन वेगळ्या शाखांमध्ये उपलब्ध असून टप्पा ३ मध्ये पडताळले जाईल.",
    coverageDisease:
      "या तालुक्यासाठी अद्याप कोणतीही IDSP घटना जोडलेली नाही. नोंद नसणे म्हणजे रोग नाही असा अर्थ होत नाही.",
    resetToDistrict: "नांदेड जिल्हा आढावा पहा",
    language: "English",
    privacy: "केवळ सार्वजनिक स्रोत · वैयक्तिक रुग्ण नोंदी नाहीत",
    notice:
      "LGD/Bharatmaps संदर्भ सीमा सक्रिय आहेत. समन्वय पडताळल्याशिवाय आरोग्य केंद्रांचे बिंदू दाखवले जाणार नाहीत.",
    noMatches: "जुळणारा तालुका किंवा घटना ठिकाण आढळले नाही.",
    eventMatchTag: "घटना ठिकाण",
    districtFactTalukas: "जोडलेले तालुके",
    districtFactEvents: "IDSP घटना नोंदी",
    districtFactFacilities: "नकाशावरील केंद्रे",
    pendingVerification: "समन्वय पडताळणी बाकी",
    footerTagline: "नोंदींवर आधारित माहिती · Evidence before inference",
    footerCutoff: "संशोधन दिनांक: १९ डिसेंबर २०२६",
  },
} as const;

export default function App() {
  const [lang, setLang] = useState<Lang>("en");
  const [view, setView] = useState<View>("care");
  const [query, setQuery] = useState("");
  const [selectedTaluka, setSelectedTaluka] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const t = text[lang];
  const found = useMemo(() => searchTalukas(query), [query]);
  const talukaFeature = useMemo(() => findTalukaByName(selectedTaluka), [selectedTaluka]);
  const talukaEvents = useMemo(
    () => (talukaFeature ? getEventsForTaluka(talukaFeature.properties.name_en) : []),
    [talukaFeature]
  );

  const tabs = [
    ["care", t.care, Cross],
    ["disease", t.disease, Activity],
    ["hospital", t.hospital, BookOpen],
  ] as const;

  const handleSelectDistrict = () => {
    setSelectedTaluka(null);
    setResetSignal((n) => n + 1);
  };

  const handleSelectTaluka = (nameEn: string | null) => {
    setSelectedTaluka(nameEn);
    setMenuOpen(false);
  };

  const districtProps = NANDED_DISTRICT_FEATURE.properties;

  return (
    <main className="shell">
      <header>
        <button type="button" className="brand" onClick={handleSelectDistrict}>
          <span className="mark">
            <Cross size={18} />
          </span>
          <span>
            <b>{t.title}</b>
            <small>{t.eyebrow}</small>
          </span>
        </button>
        <div className="actions">
          <button type="button" className="district" onClick={handleSelectDistrict}>
            <MapPin size={14} />
            {t.district}
          </button>
          <button
            type="button"
            className="lang"
            onClick={() => setLang(lang === "en" ? "mr" : "en")}
          >
            <Languages size={16} />
            {t.language}
          </button>
          <button
            type="button"
            className="menu"
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <Menu size={20} />
          </button>
        </div>
      </header>

      <section className="intro">
        <div>
          <p className="eyebrow">{t.eyebrow}</p>
          <h1>{t.title}</h1>
          <p>{t.sub}</p>
        </div>
        <aside>{t.aside}</aside>
      </section>

      <section className="workspace">
        <nav className={menuOpen ? "rail show" : "rail"} aria-label={t.railTitle}>
          <div className="tabs">
            {tabs.map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                className={view === id ? "active" : ""}
                onClick={() => {
                  setView(id);
                  setMenuOpen(false);
                }}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
          </div>

          <label className="search">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search}
              aria-label={t.search}
            />
          </label>

          <div className="rail-title">
            {t.railTitle}{" "}
            <span>{found.length.toString().padStart(2, "0")}</span>
          </div>

          <div className="taluka-list">
            {found.length === 0 ? (
              <p className="rail-empty">{t.noMatches}</p>
            ) : (
              found.map(({ feature, matchedEventLocality }) => {
                const p = feature.properties;
                const isSelected = talukaFeature?.properties.subdistrict_lgd_code === p.subdistrict_lgd_code;
                return (
                  <button
                    key={p.subdistrict_lgd_code}
                    type="button"
                    className={isSelected ? "taluka chosen" : "taluka"}
                    onClick={() => {
                      handleSelectTaluka(p.name_en);
                      setQuery("");
                    }}
                  >
                    <span className="taluka-label">
                      <span>{lang === "en" ? p.name_en : p.name_mr}</span>
                      {matchedEventLocality && (
                        <small className="match-tag">
                          {matchedEventLocality} · {t.eventMatchTag}
                        </small>
                      )}
                    </span>
                    <span className="taluka-code">{p.subdistrict_lgd_code}</span>
                  </button>
                );
              })
            )}
          </div>

          <div className="privacy">
            <ShieldCheck size={15} />
            <span>{t.privacy}</span>
          </div>
        </nav>

        <AtlasMap
          lang={lang}
          selectedTaluka={talukaFeature?.properties.name_en ?? null}
          onSelectTaluka={handleSelectTaluka}
          resetSignal={resetSignal}
        />

        <aside className="record" aria-live="polite">
          <div>
            <p className="eyebrow">{t.selected}</p>
            {talukaFeature ? (
              <>
                <h2>{lang === "en" ? talukaFeature.properties.name_en : talukaFeature.properties.name_mr}</h2>
                <small>
                  {lang === "en"
                    ? `${talukaFeature.properties.name_mr} · ${talukaFeature.properties.name_en} ${t.talukaScopeSuffix}`
                    : `${talukaFeature.properties.name_en} · ${t.talukaScopeSuffix}`}
                </small>
              </>
            ) : (
              <>
                <h2>{t.district}</h2>
                <small>{t.districtScope}</small>
              </>
            )}
          </div>

          <div className="meta-grid">
            <div>
              <span>{t.codesLabel}</span>
              <strong>
                {talukaFeature
                  ? `LGD ${talukaFeature.properties.subdistrict_lgd_code} · ${talukaFeature.properties.subdistrict_census_2011_code}`
                  : `LGD ${districtProps.district_lgd_code} · ${districtProps.district_census_2011_code}`}
              </strong>
            </div>
            <div>
              <span>{t.areaLabel}</span>
              <strong>
                ~
                {formatAreaSqKm(
                  talukaFeature
                    ? talukaFeature.properties.area_sqkm_derived_from_geometry
                    : districtProps.area_sqkm_derived_from_geometry,
                  lang
                )}{" "}
                {t.areaUnit}
              </strong>
            </div>
          </div>

          {!talukaFeature && (
            <div className="district-facts">
              <div>
                <strong>{NANDED_TALUKA_FEATURES.length}</strong>
                <span>{t.districtFactTalukas}</span>
              </div>
              <div>
                <strong>1</strong>
                <span>{t.districtFactEvents}</span>
              </div>
              <div>
                <strong className="muted-val">0</strong>
                <span>
                  {t.districtFactFacilities}
                  <small>{t.pendingVerification}</small>
                </span>
              </div>
            </div>
          )}

          <div className="pending">
            <b>{t.boundaryStatusTitle}</b>
            <p>{t.boundaryStatusBody}</p>
            <p className="micro-note">{t.areaNote}</p>
          </div>

          {view === "disease" && talukaEvents.length > 0 ? (
            talukaEvents.map((ev) => {
              const treatment = ev.facility_roles.find((f) => f.role === "treatment");
              const lab = ev.facility_roles.find((f) => f.role === "laboratory_testing");
              const evidence = ev.source_evidence[0];
              const pdfHref = evidence
                ? `${evidence.url}#page=25`
                : "https://idsp.mohfw.gov.in/";
              return (
                <article key={ev.record_id} className="event">
                  <p className="eyebrow">
                    {t.eventPeriodPrefix} {ev.reporting.bulletin_week}, {ev.reporting.year} ·{" "}
                    {ev.reporting.event_id}
                  </p>
                  <h3>
                    {ev.disease.name} · {ev.locality.village_as_reported},{" "}
                    {ev.locality.taluka_as_reported}
                  </h3>
                  <strong>
                    {ev.counts.reported_cases} {t.reportedCasesSuffix}
                  </strong>
                  <p>
                    {ev.counts.reported_deaths} {t.reportedDeathsSuffix} · {t.samplesLabel}:{" "}
                    {ev.counts.laboratory_samples_tested} ({ev.counts.laboratory_samples_positive}{" "}
                    {t.positiveSuffix})
                  </p>
                  {treatment && (
                    <p>
                      {t.treatmentPrefix} <b>{treatment.facility_name_as_reported}</b>
                    </p>
                  )}
                  {lab && (
                    <p>
                      {t.testingPrefix} <b>{lab.facility_name_as_reported}</b>
                    </p>
                  )}
                  <p>{t.eventLocalityNote}</p>
                  {evidence && (
                    <a
                      className="source"
                      href={pdfHref}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <BookOpen size={15} />
                      <span>
                        {t.sourcePrefix} {ev.reporting.bulletin_week}, {ev.reporting.year} ·{" "}
                        {evidence.locator}
                      </span>
                      <ArrowUpRight size={13} />
                    </a>
                  )}
                </article>
              );
            })
          ) : (
            <article className="coverage">
              <p className="eyebrow">{t.coverageTitle}</p>
              <p>{view === "disease" ? t.coverageDisease : t.coverageText}</p>
            </article>
          )}

          {talukaFeature && (
            <button type="button" className="district-link" onClick={handleSelectDistrict}>
              <span>{t.resetToDistrict}</span>
              <ArrowUpRight size={15} />
            </button>
          )}

          <p className="note">{t.notice}</p>
        </aside>
      </section>

      <footer>
        <span>NANDED HEALTHCARE ATLAS</span>
        <span>{t.footerTagline}</span>
        <span>{t.footerCutoff}</span>
      </footer>
    </main>
  );
}
