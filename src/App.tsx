import { useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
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
import {
  formatInteger,
  getEventsForVillage,
  getTalukaCensus2011VillagePopSum,
  getVillageByLgd,
  getVillagesForTaluka,
  NANDED_VILLAGES,
  searchVillages,
} from "./lib/villages";
import type { Lang, View } from "./types/atlas";

const text = {
  en: {
    title: "Nanded Healthcare Atlas",
    sub: "Find documented care. Follow reported disease events. Understand where health figures come from.",
    search: "Search village, GP, taluka or LGD code",
    care: "Find care",
    disease: "Explore disease records",
    hospital: "Hospital activity",
    district: "Nanded district",
    eyebrow: "DISTRICT FIELD ATLAS · MAHARASHTRA",
    aside: "16 talukas · 1,588 LGD villages reconciled",
    railTitle: "TALUKA INDEX",
    villageResults: "REVENUE VILLAGES",
    selected: "SELECTED PLACE",
    districtScope: "Maharashtra · LGD 485 · Census 2011: 511",
    talukaScopeSuffix: "taluka · Nanded district",
    villageScopeSuffix: "revenue village",
    areaLabel: "Polygon area (derived)",
    areaUnit: "km²",
    areaNote: "Spheroidal area computed from unsimplified LGD polygon; not a cadastral survey.",
    codesLabel: "Administrative codes",
    gpLabel: "Gram Panchayat",
    blockLabel: "Block",
    altNamesLabel: "SOI / alternate names",
    pop2011Label: "Census 2011 population",
    pop2011Note: "Historical 2011 Census total (t_pop2011); not current population.",
    popMissing: "Not in Census 2011 village join (missing, not zero)",
    reconLabel: "Cross-source reconciliation",
    invalidatedBanner:
      "Flagged as 'village invalidated' in the LGD village source. Retained for historical audit.",
    boundaryStatusTitle: "LGD reference boundaries active",
    boundaryStatusBody:
      "Select any taluka to load its revenue-village polygons progressively (10–50 KB gzipped per taluka). Verified facility points remain queued for Milestone 3.",
    eventPeriodPrefix: "IDSP Week",
    reportedCasesSuffix: "reported cases",
    reportedDeathsSuffix: "deaths",
    samplesLabel: "Serum samples tested",
    positiveSuffix: "positive (not extra cases)",
    treatmentPrefix: "Treatment facility named:",
    testingPrefix: "Testing facility named:",
    sourcePrefix: "IDSP Week",
    eventLocalityNote:
      "Joined to revenue village Ilegaon Patti Bhokar (SOI: Elegaon, LGD 544884, GP ELEGAON (P.B.)). PHC Moghali and GMC Nanded remain unmapped until coordinates are verified.",
    coverageTitle: "LOCAL RECORD COVERAGE",
    coverageText:
      "No verified facility points or PHC/Sub-Centre catchment links are connected yet. Unmerged PHC, RH/CHC/SDH, Sub-Centre and urban facility research exists on separate branches and awaits reconciliation in Milestone 3.",
    coverageDisease:
      "No curated IDSP bulletin event is linked to this geography yet. Absence of a record does not mean zero disease.",
    resetToDistrict: "Back to Nanded district overview",
    backToTaluka: "Back to taluka overview",
    language: "मराठी",
    privacy: "Public sources only · no individual patient records",
    notice:
      "LGD/Bharatmaps reference boundaries active. Facility points remain hidden until coordinate evidence is verified.",
    noMatches: "No matching taluka, village, GP or event ID.",
    eventMatchTag: "event locality",
    districtFactTalukas: "Talukas",
    districtFactVillages: "LGD villages",
    districtFactEvents: "IDSP events",
    talukaVillagesTitle: "VILLAGES IN THIS TALUKA",
    talukaPopLabel: "Census 2011 village sum",
    talukaPopNote: "Sum of matched Census 2011 village polygons only (excludes unjoined towns/wards).",
    filterTalukaVillages: "Filter villages in taluka…",
    villageBadge: "Village",
    footerTagline: "Evidence before inference · नोंदींवर आधारित माहिती",
    footerCutoff: "Research cutoff: 19 Dec 2026",
  },
  mr: {
    title: "नांदेड आरोग्य नकाशा",
    sub: "नोंदवलेल्या आरोग्य सेवा शोधा. रोग घटनांचा मागोवा घ्या. आरोग्य आकडे कुठून आले ते समजून घ्या.",
    search: "गाव, ग्रामपंचायत, तालुका किंवा LGD कोड शोधा",
    care: "आरोग्य सेवा",
    disease: "रोग नोंदी",
    hospital: "रुग्णालयीन कामकाज",
    district: "नांदेड जिल्हा",
    eyebrow: "जिल्हा आरोग्य नकाशा · महाराष्ट्र",
    aside: "१६ तालुके · १,५८८ LGD गावे पडताळलेली",
    railTitle: "तालुका सूची",
    villageResults: "महसूल गावे",
    selected: "निवडलेले ठिकाण",
    districtScope: "महाराष्ट्र · LGD 485 · जनगणना २०११: 511",
    talukaScopeSuffix: "तालुका · नांदेड जिल्हा",
    villageScopeSuffix: "महसूल गाव",
    areaLabel: "क्षेत्रफळ (भौमितिक गणना)",
    areaUnit: "चौ. किमी",
    areaNote: "LGD संदर्भ बहुभुजातून काढलेले गोलाकार क्षेत्रफळ; अधिकृत भूमापन आकडा वेगळा असू शकतो.",
    codesLabel: "प्रशासकीय कोड",
    gpLabel: "ग्रामपंचायत",
    blockLabel: "तालुका / गट",
    altNamesLabel: "SOI / इतर नावे",
    pop2011Label: "जनगणना २०११ लोकसंख्या",
    pop2011Note: "ऐतिहासिक जनगणना २०११ आकडा (t_pop2011); सध्याची लोकसंख्या नाही.",
    popMissing: "जनगणना २०११ गाव जोडणीत नाही (उपलब्ध नाही, शून्य नाही)",
    reconLabel: "स्रोत पडताळणी",
    invalidatedBanner:
      "LGD गाव स्रोतात 'village invalidated' म्हणून चिन्हांकित. ऐतिहासिक पडताळणीसाठी कायम ठेवले आहे.",
    boundaryStatusTitle: "LGD संदर्भ सीमा सक्रिय",
    boundaryStatusBody:
      "कोणताही तालुका निवडल्यावर त्या तालुक्यातील गाव सीमा लोड होतात (प्रत्येकी १०–५० KB gz). आरोग्य केंद्र बिंदू टप्पा ३ मध्ये जोडले जातील.",
    eventPeriodPrefix: "IDSP आठवडा",
    reportedCasesSuffix: "नोंदवलेली प्रकरणे",
    reportedDeathsSuffix: "मृत्यू",
    samplesLabel: "तपासलेले रक्तद्रव नमुने",
    positiveSuffix: "सकारात्मक (अतिरिक्त प्रकरणे नाहीत)",
    treatmentPrefix: "उपचार केंद्र (बुलेटिनमध्ये नोंदवलेले):",
    testingPrefix: "तपासणी प्रयोगशाळा (बुलेटिनमध्ये नोंदवलेली):",
    sourcePrefix: "IDSP आठवडा",
    eventLocalityNote:
      "इलेगाव पट्टी भोकर (SOI: Elegaon, LGD 544884, ग्रामपंचायत ELEGAON (P.B.)) या गाव सीमेशी जोडले. PHC मोगळी व GMC नांदेड पडताळणी बाकी.",
    coverageTitle: "स्थानिक नोंदींची उपलब्धता",
    coverageText:
      "आरोग्य केंद्र बिंदू किंवा PHC/उपकेंद्र जोडणी अद्याप जोडलेली नाही. PHC, RH/CHC/SDH, उपकेंद्र व नागरी संशोधन वेगळ्या शाखांमध्ये उपलब्ध असून टप्पा ३ मध्ये पडताळले जाईल.",
    coverageDisease:
      "या भागासाठी अद्याप कोणतीही IDSP घटना जोडलेली नाही. नोंद नसणे म्हणजे रोग नाही असा अर्थ होत नाही.",
    resetToDistrict: "नांदेड जिल्हा आढाव्याकडे परत जा",
    backToTaluka: "तालुका आढाव्याकडे परत जा",
    language: "English",
    privacy: "केवळ सार्वजनिक स्रोत · वैयक्तिक रुग्ण नोंदी नाहीत",
    notice:
      "LGD/Bharatmaps संदर्भ सीमा सक्रिय आहेत. समन्वय पडताळल्याशिवाय आरोग्य केंद्रांचे बिंदू दाखवले जाणार नाहीत.",
    noMatches: "जुळणारा तालुका, गाव किंवा घटना क्रमांक आढळला नाही.",
    eventMatchTag: "घटना ठिकाण",
    districtFactTalukas: "तालुके",
    districtFactVillages: "LGD गावे",
    districtFactEvents: "IDSP घटना",
    talukaVillagesTitle: "या तालुक्यातील गावे",
    talukaPopLabel: "जनगणना २०११ गाव बेरीज",
    talukaPopNote: "केवळ जोडलेल्या जनगणना २०११ गावांची बेरीज (शहरी वॉर्ड वेगळे आहेत).",
    filterTalukaVillages: "तालुक्यातील गावे शोधा…",
    villageBadge: "गाव",
    footerTagline: "नोंदींवर आधारित माहिती · Evidence before inference",
    footerCutoff: "संशोधन दिनांक: १९ डिसेंबर २०२६",
  },
} as const;

export default function App() {
  const [lang, setLang] = useState<Lang>("en");
  const [view, setView] = useState<View>("care");
  const [query, setQuery] = useState("");
  const [talukaVillageFilter, setTalukaVillageFilter] = useState("");
  const [selectedTaluka, setSelectedTaluka] = useState<string | null>(null);
  const [selectedVillageLgd, setSelectedVillageLgd] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const t = text[lang];
  const foundTalukas = useMemo(() => searchTalukas(query), [query]);
  const foundVillages = useMemo(() => searchVillages(query, 16), [query]);
  const talukaFeature = useMemo(() => findTalukaByName(selectedTaluka), [selectedTaluka]);
  const villageEntry = useMemo(() => getVillageByLgd(selectedVillageLgd), [selectedVillageLgd]);

  const talukaVillages = useMemo(() => {
    if (!talukaFeature) return [];
    const list = getVillagesForTaluka(talukaFeature.properties.subdistrict_lgd_code);
    const q = talukaVillageFilter.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        (v.name_soi?.toLowerCase().includes(q) ?? false) ||
        (v.gp_name?.toLowerCase().includes(q) ?? false) ||
        v.vil_lgd.includes(q)
    );
  }, [talukaFeature, talukaVillageFilter]);

  const activeEvents = useMemo(() => {
    if (villageEntry) return getEventsForVillage(villageEntry.vil_lgd);
    if (talukaFeature) return getEventsForTaluka(talukaFeature.properties.name_en);
    return [];
  }, [villageEntry, talukaFeature]);

  const tabs = [
    ["care", t.care, Cross],
    ["disease", t.disease, Activity],
    ["hospital", t.hospital, BookOpen],
  ] as const;

  const handleSelectDistrict = () => {
    setSelectedTaluka(null);
    setSelectedVillageLgd(null);
    setTalukaVillageFilter("");
    setResetSignal((n) => n + 1);
  };

  const handleSelectTaluka = (nameEn: string | null) => {
    setSelectedTaluka(nameEn);
    setSelectedVillageLgd(null);
    setTalukaVillageFilter("");
    setMenuOpen(false);
  };

  const handleSelectVillage = (vilLgd: string | null) => {
    if (!vilLgd) {
      setSelectedVillageLgd(null);
      return;
    }
    const entry = getVillageByLgd(vilLgd);
    if (!entry) return;
    setSelectedTaluka(entry.taluka);
    setSelectedVillageLgd(entry.vil_lgd);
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

      <nav className="breadcrumbs" aria-label="Geographic hierarchy">
        <span>India</span>
        <ChevronRight size={12} />
        <span>Maharashtra</span>
        <ChevronRight size={12} />
        <button type="button" onClick={handleSelectDistrict} className={!talukaFeature ? "current" : ""}>
          {lang === "en" ? "Nanded" : "नांदेड"}
        </button>
        {talukaFeature && (
          <>
            <ChevronRight size={12} />
            <button
              type="button"
              onClick={() => handleSelectTaluka(talukaFeature.properties.name_en)}
              className={!villageEntry ? "current" : ""}
            >
              {lang === "en" ? talukaFeature.properties.name_en : talukaFeature.properties.name_mr}
            </button>
          </>
        )}
        {villageEntry && (
          <>
            <ChevronRight size={12} />
            <span className="current">{villageEntry.name}</span>
          </>
        )}
      </nav>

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

          <div className="taluka-list">
            {query.trim().length >= 2 && foundVillages.length > 0 && (
              <>
                <div className="rail-title">
                  {t.villageResults}{" "}
                  <span>{foundVillages.length.toString().padStart(2, "0")}</span>
                </div>
                {foundVillages.map((v) => (
                  <button
                    key={`v-${v.vil_lgd}`}
                    type="button"
                    className={
                      villageEntry?.vil_lgd === v.vil_lgd ? "taluka chosen" : "taluka"
                    }
                    onClick={() => {
                      handleSelectVillage(v.vil_lgd);
                      setQuery("");
                    }}
                  >
                    <span className="taluka-label">
                      <span>{v.name}</span>
                      <small className="village-meta">
                        {v.taluka}
                        {v.name_soi && v.name_soi !== v.name ? ` · ${v.name_soi}` : ""}
                      </small>
                    </span>
                    <span className="taluka-code">{v.vil_lgd}</span>
                  </button>
                ))}
              </>
            )}

            <div className="rail-title rail-title-spaced">
              {t.railTitle}{" "}
              <span>{foundTalukas.length.toString().padStart(2, "0")}</span>
            </div>

            {foundTalukas.length === 0 && foundVillages.length === 0 ? (
              <p className="rail-empty">{t.noMatches}</p>
            ) : (
              foundTalukas.map(({ feature, matchedEventLocality }) => {
                const p = feature.properties;
                const isSelected =
                  !villageEntry &&
                  talukaFeature?.properties.subdistrict_lgd_code === p.subdistrict_lgd_code;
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
          view={view}
          selectedTaluka={talukaFeature?.properties.name_en ?? null}
          selectedVillageLgd={villageEntry?.vil_lgd ?? null}
          onSelectTaluka={handleSelectTaluka}
          onSelectVillage={handleSelectVillage}
          resetSignal={resetSignal}
        />

        <aside className="record" aria-live="polite">
          <div>
            <p className="eyebrow">{t.selected}</p>
            {villageEntry ? (
              <>
                <h2>{villageEntry.name}</h2>
                <small>
                  {t.villageScopeSuffix} · {villageEntry.taluka} · {t.district}
                </small>
              </>
            ) : talukaFeature ? (
              <>
                <h2>
                  {lang === "en"
                    ? talukaFeature.properties.name_en
                    : talukaFeature.properties.name_mr}
                </h2>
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

          {villageEntry?.invalidated && (
            <div className="warn-banner">{t.invalidatedBanner}</div>
          )}

          <div className="meta-grid">
            <div>
              <span>{t.codesLabel}</span>
              <strong>
                {villageEntry
                  ? `LGD ${villageEntry.vil_lgd}${villageEntry.vilcode11 ? ` · C11 ${villageEntry.vilcode11}` : ""}`
                  : talukaFeature
                    ? `LGD ${talukaFeature.properties.subdistrict_lgd_code} · ${talukaFeature.properties.subdistrict_census_2011_code}`
                    : `LGD ${districtProps.district_lgd_code} · ${districtProps.district_census_2011_code}`}
              </strong>
            </div>
            <div>
              <span>{t.areaLabel}</span>
              <strong>
                ~
                {formatAreaSqKm(
                  villageEntry
                    ? villageEntry.area_sqkm
                    : talukaFeature
                      ? talukaFeature.properties.area_sqkm_derived_from_geometry
                      : districtProps.area_sqkm_derived_from_geometry,
                  lang
                )}{" "}
                {t.areaUnit}
              </strong>
            </div>
          </div>

          {villageEntry ? (
            <div className="village-detail-grid">
              <div>
                <span>{t.gpLabel}</span>
                <strong>{villageEntry.gp_name ?? "—"}</strong>
              </div>
              <div>
                <span>{t.blockLabel}</span>
                <strong>{villageEntry.block_name ?? "—"}</strong>
              </div>
              <div>
                <span>{t.pop2011Label}</span>
                <strong>
                  {villageEntry.pop_2011 !== null
                    ? formatInteger(villageEntry.pop_2011, lang)
                    : t.popMissing}
                </strong>
                <small>{t.pop2011Note}</small>
              </div>
              {villageEntry.aliases.length > 0 && (
                <div>
                  <span>{t.altNamesLabel}</span>
                  <strong>{villageEntry.aliases.join(" · ")}</strong>
                </div>
              )}
              <div>
                <span>{t.reconLabel}</span>
                <div className="badge-row">
                  <span className="pill ok">LGD</span>
                  <span className={villageEntry.in_c11 ? "pill ok" : "pill miss"}>
                    Census 2011
                  </span>
                  <span className={villageEntry.in_dm ? "pill ok" : "pill miss"}>
                    DataMeet
                  </span>
                </div>
              </div>
            </div>
          ) : talukaFeature ? (
            <div className="district-facts two-col">
              <div>
                <strong>
                  {formatInteger(
                    getVillagesForTaluka(talukaFeature.properties.subdistrict_lgd_code).length,
                    lang
                  )}
                </strong>
                <span>{t.districtFactVillages}</span>
              </div>
              <div>
                <strong>
                  {formatInteger(
                    getTalukaCensus2011VillagePopSum(
                      talukaFeature.properties.subdistrict_lgd_code
                    ),
                    lang
                  )}
                </strong>
                <span>
                  {t.talukaPopLabel}
                  <small>{t.talukaPopNote}</small>
                </span>
              </div>
            </div>
          ) : (
            <div className="district-facts">
              <div>
                <strong>{NANDED_TALUKA_FEATURES.length}</strong>
                <span>{t.districtFactTalukas}</span>
              </div>
              <div>
                <strong>{formatInteger(NANDED_VILLAGES.length, lang)}</strong>
                <span>{t.districtFactVillages}</span>
              </div>
              <div>
                <strong>1</strong>
                <span>{t.districtFactEvents}</span>
              </div>
            </div>
          )}

          {talukaFeature && !villageEntry && (
            <div className="taluka-village-browser">
              <div className="rail-title">
                {t.talukaVillagesTitle} <span>{talukaVillages.length}</span>
              </div>
              <input
                className="inline-filter"
                value={talukaVillageFilter}
                onChange={(e) => setTalukaVillageFilter(e.target.value)}
                placeholder={t.filterTalukaVillages}
                aria-label={t.filterTalukaVillages}
              />
              <div className="village-mini-list">
                {talukaVillages.map((v) => (
                  <button
                    key={v.vil_lgd}
                    type="button"
                    className={v.events.length > 0 ? "village-mini event-row" : "village-mini"}
                    onClick={() => handleSelectVillage(v.vil_lgd)}
                  >
                    <span>
                      {v.name}
                      {v.events.length > 0 && <em className="event-dot-inline" />}
                    </span>
                    <small>{v.pop_2011 !== null ? formatInteger(v.pop_2011, lang) : "—"}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          {(view === "disease" || activeEvents.length > 0) && activeEvents.length > 0 ? (
            activeEvents.map((ev) => {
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
                    <a className="source" href={pdfHref} target="_blank" rel="noreferrer">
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

          {!villageEntry && !talukaFeature && (
            <div className="pending">
              <b>{t.boundaryStatusTitle}</b>
              <p>{t.boundaryStatusBody}</p>
              <p className="micro-note">{t.areaNote}</p>
            </div>
          )}

          {villageEntry && talukaFeature && (
            <button
              type="button"
              className="district-link"
              onClick={() => handleSelectTaluka(talukaFeature.properties.name_en)}
            >
              <span>{t.backToTaluka}</span>
              <ArrowUpRight size={15} />
            </button>
          )}

          {(talukaFeature || villageEntry) && (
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
