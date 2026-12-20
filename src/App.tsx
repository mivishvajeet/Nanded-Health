import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Building2,
  ChevronRight,
  Cross,
  Languages,
  MapPin,
  Menu,
  Moon,
  Phone,
  Search,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { AtlasMap } from "./components/AtlasMap";
import { CaseStudySection } from "./components/CaseStudySection";
import { DataCharts } from "./components/DataCharts";
import { FacilityIcon } from "./components/FacilityIcon";
import { CountUp } from "./components/MotionPrimitives";
import { NfhsExplorer } from "./components/NfhsExplorer";
import { SourcePipelineSection } from "./components/SourcePipelineSection";
import { CENSUS_2011_DOC, getTalukaCensus2011 } from "./lib/analytics";
import {
  ANGANWADI_DOC,
  COLLEGES_DOC,
  getAnganwadiCountForVillage,
  getAnganwadisForTaluka,
} from "./lib/anganwadis";
import { curatedDiseaseEvents } from "./lib/curatedData";
import {
  CATEGORY_LABELS,
  COORD_STATUS_LABELS,
  FACILITIES_DOC,
  getFacilitiesForTaluka,
  getFacilitiesForVillage,
  getFacilityById,
  getMajorHospitals,
  searchFacilities,
} from "./lib/facilities";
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
  getVillageByLgd,
  getVillagesForTaluka,
  NANDED_VILLAGES,
  searchVillages,
} from "./lib/villages";
import { buildAnganwadiIconSvg } from "./lib/mapIcons";
import type { FacilityCategory, Lang, View } from "./types/atlas";

const AWC_PILL_SRC = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  buildAnganwadiIconSvg(26)
)}`;

const MAJOR_HOSPITALS = getMajorHospitals();
const RHS_BASELINE = FACILITIES_DOC.official_baseline_rhs_2022_23;
const BRANCH_COUNTS = FACILITIES_DOC.branch_register_counts;
const MAPPED_COUNT = FACILITIES_DOC.mapped_count;
const REPAIRED_COUNT = FACILITIES_DOC.cross_repaired_count ?? 0;
const VERIFIED_COUNT = FACILITIES_DOC.cross_verified_count ?? 0;
const QUARANTINED_COUNT = FACILITIES_DOC.flagged_unmapped_count;
const DUPS_REMOVED =
  (FACILITIES_DOC.bharatmaps_duplicates_removed ?? 0) +
  (FACILITIES_DOC.nin_duplicates_removed ?? 0);

const SHORT_CATEGORY: Record<FacilityCategory, string> = {
  medical_college: "GMC",
  district_hospital: "DH",
  women_hospital: "WH",
  sdh: "SDH",
  chc_rh: "CHC/RH",
  phc: "PHC",
  urban_centre: "UHC",
  subcentre: "SC",
  blood_bank: "BB",
  directory_hospital: "NHP",
  other: "ADM",
};

const text = {
  en: {
    title: "Nanded Healthcare Atlas",
    sub: `Explore ${MAPPED_COUNT} hospitals, PHCs, clinics & blood banks, ${ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")} Anganwadis, 1,588 villages, and Nanded's simple health report card.`,
    search: "Search hospital, PHC, village, taluka or code",
    care: "Find care",
    disease: "Disease records",
    hospital: "Infrastructure & baseline",
    district: "Nanded district",
    eyebrow: "DISTRICT FIELD ATLAS · MAHARASHTRA",
    aside: `${MAPPED_COUNT} health icons · ${ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")} Anganwadis · 16 talukas`,
    railTitle: "TALUKA INDEX",
    facResults: "HEALTH FACILITIES",
    villageResults: "REVENUE VILLAGES",
    selected: "SELECTED",
    districtScope: "Maharashtra · LGD 485 · Census 2011: 511",
    talukaScopeSuffix: "taluka · Nanded district",
    villageScopeSuffix: "revenue village",
    areaLabel: "Polygon area",
    areaUnit: "km²",
    codesLabel: "Codes",
    gpLabel: "Gram Panchayat",
    blockLabel: "Block",
    altNamesLabel: "SOI / alternate names",
    pop2011Label: "Census 2011 population",
    pop2011Note: "Historical 2011 total (t_pop2011); not current population.",
    popMissing: "Not in Census 2011 join (missing, not zero)",
    reconLabel: "Cross-source reconciliation",
    invalidatedBanner:
      "Flagged as 'village invalidated' in the LGD village source. Retained for historical audit.",
    eventPeriodPrefix: "IDSP Week",
    reportedCasesSuffix: "reported cases",
    reportedDeathsSuffix: "deaths",
    samplesLabel: "Serum samples tested",
    positiveSuffix: "positive (not extra cases)",
    treatmentPrefix: "Treatment facility named:",
    testingPrefix: "Testing facility named:",
    sourcePrefix: "IDSP Week",
    eventLocalityNote:
      "Matched to revenue village Ilegaon Patti Bhokar (SOI: Elegaon, LGD 544884, GP ELEGAON (P.B.)). PHC Moghali (NIN-41860) is now cross-repaired via Bharatmaps into this same village; its broken Hingoli NIN coordinate is preserved in the audit log.",
    coverageDisease:
      "No curated IDSP bulletin event is linked to this geography yet. Absence of a record does not mean zero disease.",
    resetToDistrict: "Back to Nanded district overview",
    backToTaluka: "Back to taluka overview",
    language: "मराठी",
    privacy: "Public sources only · no individual patient records",
    notice:
      `${QUARANTINED_COUNT} unresolved coordinate anomalies (incl. RH Umari) stay quarantined in data/reports/facility-reconciliation.json — never plotted blindly.`,
    noMatches: "No matching facility, village, taluka, GP or event ID.",
    eventMatchTag: "event locality",
    districtFactTalukas: "Talukas",
    districtFactVillages: "LGD villages",
    districtFactFacilities: "Mapped facilities",
    talukaFacilitiesTitle: "MAPPED FACILITIES HERE",
    talukaVillagesTitle: "REVENUE VILLAGES",
    villageFacilitiesTitle: "FACILITIES IN THIS VILLAGE",
    majorHospitalsTitle: "MAJOR GOVERNMENT HOSPITALS & BLOOD BANKS",
    baselineTitle: "OFFICIAL BASELINE vs v2 MAPPED DATA",
    baselineNote:
      "MoHFW Health Dynamics 2022–23 (p. 104, as of 31 Mar 2023) vs cross-repaired v2 pins (NIN 2025 + Bharatmaps + LivingAtlas) vs historical branch registers. Different editions are never merged silently.",
    quarantinedTitle: "COORDINATE QUALITY & REPAIR AUDIT",
    quarantinedBody:
      `${REPAIRED_COUNT} broken NIN coordinates were cross-repaired (${VERIFIED_COUNT} multi-source verified) and ${DUPS_REMOVED} duplicates removed. ${QUARANTINED_COUNT} rows stay quarantined (28 non-Nanded taluka in bbox, 38 taluka mismatches incl. RH Umari, 24 outside district).`,
    jumpElegaon: "Zoom to Elegaon (Bhokar)",
    talukaPopLabel: "2011 Total",
    talukaPopBreakdownTitle: "CENSUS 2011 POPULATION (VERIFIED PCA)",
    ruralLabel: "Rural",
    urbanLabel: "Urban",
    townsLabel: "Census 2011 towns / ULBs",
    talukaPopNote: "Historical 2011 totals summing exactly to 3,361,292 (2,447,394 rural + 913,898 urban).",
    filterTalukaVillages: "Filter villages…",
    addressLabel: "Address",
    phoneLabel: "Institutional phone",
    websiteLabel: "Website",
    bedsLabel: "Beds reported",
    bedsNotReported: "Not reported (source 0/null ≠ zero beds)",
    coordLabel: "Coordinate evidence",
    sourceLabel: "Source",
    rawSourceNameLabel: "Original source spelling",
    repairedBadge: "Cross-repaired coordinate",
    repairedNote: "Broken NIN 2025 coordinate replaced using verified secondary source. Original NIN point:",
    crossVerifiedBadge: "Cross-verified",
    coLocatedNote: "Co-located campus: a PHC and Sub-Centre legitimately share this coordinate.",
    sharedWarning: "Multiple unrelated entries share this exact coordinate (likely street/area geocode).",
    hoursLabel: "Reported hours",
    specialtiesLabel: "Specialties",
    anganwadiLabel: "ICDS Anganwadi centres",
    anganwadiNote: "PM GatiShakti / ICDS matched count (unmatched ≠ zero).",
    collegesTitle: "MEDICAL & HEALTH COLLEGES (AISHE 2020)",
    collegesNote: "University affiliation does not imply government ownership.",
    noFacInVillage: "No mapped NIN/NHP/Bharatmaps facility point falls inside this revenue-village polygon.",
    noFacInTaluka: "No mapped facility passed taluka-containment checks here yet.",
    footerTagline: "Evidence before inference · नोंदींवर आधारित माहिती",
    footerCutoff: "Research cutoff: 20 Dec 2026",
  },
  mr: {
    title: "नांदेड आरोग्य नकाशा",
    sub: `१६ तालुक्यांमधील ${MAPPED_COUNT} दुरुस्त व पडताळलेली आरोग्य केंद्रे, १,५८८ LGD महसूल गावे, अधिकृत जनगणना २०११ (३३.६१ लाख), १०४ NFHS-5 निर्देशक आणि रोग घटना नोंदी.`,
    search: "रुग्णालय, PHC, गाव, तालुका किंवा कोड शोधा",
    care: "आरोग्य सेवा",
    disease: "रोग नोंदी",
    hospital: "पायाभूत सुविधा व तुलना",
    district: "नांदेड जिल्हा",
    eyebrow: "जिल्हा आरोग्य नकाशा · महाराष्ट्र",
    aside: `${MAPPED_COUNT} केंद्रे · ${REPAIRED_COUNT} दुरुस्त · १,५८८ गावे · १६ तालुके`,
    railTitle: "तालुका सूची",
    facResults: "आरोग्य केंद्रे",
    villageResults: "महसूल गावे",
    selected: "निवडलेले",
    districtScope: "महाराष्ट्र · LGD 485 · जनगणना २०११: 511",
    talukaScopeSuffix: "तालुका · नांदेड जिल्हा",
    villageScopeSuffix: "महसूल गाव",
    areaLabel: "क्षेत्रफळ",
    areaUnit: "चौ. किमी",
    codesLabel: "कोड",
    gpLabel: "ग्रामपंचायत",
    blockLabel: "तालुका / गट",
    altNamesLabel: "SOI / इतर नावे",
    pop2011Label: "जनगणना २०११ लोकसंख्या",
    pop2011Note: "ऐतिहासिक २०११ आकडा (t_pop2011); सध्याची लोकसंख्या नाही.",
    popMissing: "जनगणना २०११ जोडणीत नाही (उपलब्ध नाही, शून्य नाही)",
    reconLabel: "स्रोत पडताळणी",
    invalidatedBanner:
      "LGD गाव स्रोतात 'village invalidated' म्हणून चिन्हांकित. ऐतिहासिक नोंदीसाठी कायम ठेवले आहे.",
    eventPeriodPrefix: "IDSP आठवडा",
    reportedCasesSuffix: "नोंदवलेली प्रकरणे",
    reportedDeathsSuffix: "मृत्यू",
    samplesLabel: "तपासलेले रक्तद्रव नमुने",
    positiveSuffix: "सकारात्मक (अतिरिक्त प्रकरणे नाहीत)",
    treatmentPrefix: "उपचार केंद्र:",
    testingPrefix: "तपासणी प्रयोगशाळा:",
    sourcePrefix: "IDSP आठवडा",
    eventLocalityNote:
      "इलेगाव पट्टी भोकर (SOI: Elegaon, LGD 544884) या सीमेशी जोडले. PHC मोगळी (NIN-41860) चे चुकीचे हिंगोलीतील स्थान Bharatmaps द्वारे याच गावात दुरुस्त केले आहे.",
    coverageDisease:
      "या भागासाठी अद्याप कोणतीही IDSP घटना जोडलेली नाही. नोंद नसणे म्हणजे रोग नाही असे नाही.",
    resetToDistrict: "नांदेड जिल्हा आढाव्याकडे परत जा",
    backToTaluka: "तालुका आढाव्याकडे परत जा",
    language: "English",
    privacy: "केवळ सार्वजनिक स्रोत · वैयक्तिक रुग्ण नोंदी नाहीत",
    notice:
      `${QUARANTINED_COUNT} अनिश्चित समन्वय त्रुटी (RH उमरीसह) data/reports/facility-reconciliation.json मध्ये वेगळ्या ठेवल्या आहेत.`,
    noMatches: "जुळणारे केंद्र, गाव, तालुका किंवा घटना आढळली नाही.",
    eventMatchTag: "घटना ठिकाण",
    districtFactTalukas: "तालुके",
    districtFactVillages: "LGD गावे",
    districtFactFacilities: "नकाशावरील केंद्रे",
    talukaFacilitiesTitle: "येथील पडताळलेली आरोग्य केंद्रे",
    talukaVillagesTitle: "महसूल गावे",
    villageFacilitiesTitle: "या गावातील आरोग्य केंद्रे",
    majorHospitalsTitle: "प्रमुख शासकीय रुग्णालये व रक्तपेढ्या",
    baselineTitle: "अधिकृत आकडेवारी विरुद्ध v2 नकाशा",
    baselineNote:
      "MoHFW Health Dynamics 2022–23 (पृष्ठ १०४) विरुद्ध v2 दुरुस्त नकाशावरील केंद्रे व ऐतिहासिक नोंदी.",
    quarantinedTitle: "समन्वय गुणवत्ता व दुरुस्ती अहवाल",
    quarantinedBody:
      `${REPAIRED_COUNT} त्रुटीपूर्ण NIN स्थाने दुरुस्त केली (${VERIFIED_COUNT} दुहेरी पडताळलेली) व ${DUPS_REMOVED} डुप्लिकेट वगळले. ${QUARANTINED_COUNT} नोंदी अजूनही वेगळ्या ठेवल्या आहेत (२८ बाहेरील तालुके, ३८ तालुका विसंगती, २४ जिल्ह्याबाहेर).`,
    jumpElegaon: "एलगाव (भोकर) पहा",
    talukaPopLabel: "२०११ एकूण",
    talukaPopBreakdownTitle: "जनगणना २०११ लोकसंख्या (पडताळलेले PCA)",
    ruralLabel: "ग्रामीण",
    urbanLabel: "शहरी",
    townsLabel: "जनगणना २०११ शहरे / नागरी संस्था",
    talukaPopNote: "जिल्हा बेरीज ३३,६१,२९२ (२४,४७,३९४ ग्रामीण + ९,१३,८९८ शहरी).",
    filterTalukaVillages: "गावे शोधा…",
    addressLabel: "पत्ता",
    phoneLabel: "संस्थात्मक दूरध्वनी",
    websiteLabel: "संकेतस्थळ",
    bedsLabel: "नोंदवलेल्या खाटा",
    bedsNotReported: "नोंद उपलब्ध नाही (शून्य खाटा नाहीत)",
    coordLabel: "स्थान पडताळणी",
    sourceLabel: "स्रोत",
    rawSourceNameLabel: "मूळ स्रोतातील नाव",
    repairedBadge: "दुरुस्त केलेले स्थान",
    repairedNote: "त्रुटीपूर्ण NIN 2025 स्थान इतर प्रमाणित स्रोतावरून दुरुस्त केले. मूळ NIN स्थान:",
    crossVerifiedBadge: "दुहेरी पडताळलेले",
    coLocatedNote: "एकत्रित परिसर: PHC आणि उपकेंद्र अधिकृतरीत्या एकाच ठिकाणी आहेत.",
    sharedWarning: "अनेक स्वतंत्र नोंदींचे स्थान एकच आहे (अंदाजे परिसर स्थान).",
    hoursLabel: "वेळ",
    specialtiesLabel: "विशेष सेवा",
    anganwadiLabel: "ICDS अंगणवाडी केंद्रे",
    anganwadiNote: "PM GatiShakti / ICDS पडताळलेली संख्या.",
    collegesTitle: "वैद्यकीय व आरोग्य महाविद्यालये (AISHE 2020)",
    collegesNote: "विद्यापीठ संलग्नता म्हणजे शासकीय मालकी नव्हे.",
    noFacInVillage: "या गाव सीमेत कोणताही पडताळलेला बिंदू आढळला नाही.",
    noFacInTaluka: "या तालुक्यात अद्याप पडताळलेला बिंदू उपलब्ध नाही.",
    footerTagline: "नोंदींवर आधारित माहिती · Evidence before inference",
    footerCutoff: "संशोधन दिनांक: २० डिसेंबर २०२६",
  },
} as const;

export default function App() {
  const [lang, setLang] = useState<Lang>("en");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [view, setView] = useState<View>("care");
  const [query, setQuery] = useState("");
  const [talukaVillageFilter, setTalukaVillageFilter] = useState("");
  const [selectedTaluka, setSelectedTaluka] = useState<string | null>(null);
  const [selectedVillageLgd, setSelectedVillageLgd] = useState<string | null>(null);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [showAwcSignal, setShowAwcSignal] = useState(0);
  const workspaceRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const scrollToMap = () => {
    workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const t = text[lang];
  const foundTalukas = useMemo(() => searchTalukas(query), [query]);
  const foundVillages = useMemo(() => searchVillages(query, 12), [query]);
  const foundFacilities = useMemo(() => searchFacilities(query, 14), [query]);

  const talukaFeature = useMemo(() => findTalukaByName(selectedTaluka), [selectedTaluka]);
  const villageEntry = useMemo(() => getVillageByLgd(selectedVillageLgd), [selectedVillageLgd]);
  const facilityEntry = useMemo(() => getFacilityById(selectedFacilityId), [selectedFacilityId]);

  const talukaFacilities = useMemo(
    () =>
      talukaFeature
        ? getFacilitiesForTaluka(talukaFeature.properties.subdistrict_lgd_code)
        : [],
    [talukaFeature]
  );

  const villageFacilities = useMemo(
    () => (villageEntry ? getFacilitiesForVillage(villageEntry.vil_lgd) : []),
    [villageEntry]
  );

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
    if (view === "disease" && !villageEntry && !talukaFeature && !facilityEntry) {
      return curatedDiseaseEvents;
    }
    if (villageEntry) return getEventsForVillage(villageEntry.vil_lgd);
    if (talukaFeature) return getEventsForTaluka(talukaFeature.properties.name_en);
    return [];
  }, [view, villageEntry, talukaFeature, facilityEntry]);

  const tabs = [
    ["care", t.care, Cross],
    ["disease", t.disease, Activity],
    ["hospital", t.hospital, Building2],
  ] as const;

  const handleSelectDistrict = () => {
    setSelectedTaluka(null);
    setSelectedVillageLgd(null);
    setSelectedFacilityId(null);
    setTalukaVillageFilter("");
    setResetSignal((n) => n + 1);
  };

  const handleSelectTaluka = (nameEn: string | null) => {
    setSelectedTaluka(nameEn);
    setSelectedVillageLgd(null);
    setSelectedFacilityId(null);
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
    setSelectedFacilityId(null);
    setMenuOpen(false);
  };

  const handleSelectFacility = (facilityId: string | null) => {
    if (!facilityId) {
      setSelectedFacilityId(null);
      return;
    }
    const rec = getFacilityById(facilityId);
    if (!rec) return;
    setSelectedFacilityId(rec.id);
    if (rec.spatial_taluka) setSelectedTaluka(rec.spatial_taluka);
    setSelectedVillageLgd(rec.village_lgd ?? null);
    setMenuOpen(false);
  };

  const districtProps = NANDED_DISTRICT_FEATURE.properties;
  const catCounts = FACILITIES_DOC.category_counts;
  const talukaCensus = useMemo(
    () =>
      talukaFeature
        ? getTalukaCensus2011(talukaFeature.properties.subdistrict_lgd_code)
        : null,
    [talukaFeature]
  );

  const renderEventCard = (ev: (typeof curatedDiseaseEvents)[number]) => {
    const treatment = ev.facility_roles.find((f) => f.role === "treatment");
    const lab = ev.facility_roles.find((f) => f.role === "laboratory_testing");
    const evidence = ev.source_evidence[0];
    const pdfHref = evidence ? `${evidence.url}#page=25` : "https://idsp.mohfw.gov.in/";
    return (
      <article key={ev.record_id} className="event">
        <p className="eyebrow">
          {t.eventPeriodPrefix} {ev.reporting.bulletin_week}, {ev.reporting.year} ·{" "}
          {ev.reporting.event_id}
        </p>
        <h3>
          {ev.disease.name} · {ev.locality.village_as_reported}, {ev.locality.taluka_as_reported}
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
        <div className="event-actions">
          <button
            type="button"
            className="mini-cta"
            onClick={() => handleSelectVillage(ev.locality.matched_village_lgd_code ?? "544884")}
          >
            <MapPin size={12} />
            {t.jumpElegaon}
          </button>
          {evidence && (
            <a className="source" href={pdfHref} target="_blank" rel="noreferrer">
              <BookOpen size={14} />
              <span>
                {t.sourcePrefix} {ev.reporting.bulletin_week}, {ev.reporting.year} ·{" "}
                {evidence.locator}
              </span>
              <ArrowUpRight size={13} />
            </a>
          )}
        </div>
      </article>
    );
  };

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
        <nav className="top-jump-nav" aria-label="Atlas sections">
          <button type="button" onClick={scrollToMap}>
            {lang === "en" ? "Map" : "नकाशा"}
          </button>
          <button
            type="button"
            onClick={() => document.getElementById("taluka-compare")?.scrollIntoView({ behavior: "smooth" })}
          >
            {lang === "en" ? "Talukas" : "तालुके"}
          </button>
          <button
            type="button"
            onClick={() => document.getElementById("health-report-card")?.scrollIntoView({ behavior: "smooth" })}
          >
            {lang === "en" ? "Health Report" : "आरोग्य अहवाल"}
          </button>
          <button
            type="button"
            onClick={() => document.getElementById("case-study")?.scrollIntoView({ behavior: "smooth" })}
          >
            {lang === "en" ? "Case Study" : "केस स्टडी"}
          </button>
          <button
            type="button"
            onClick={() => document.getElementById("data-sources")?.scrollIntoView({ behavior: "smooth" })}
          >
            {lang === "en" ? "Sources" : "स्रोत"}
          </button>
        </nav>
        <div className="actions">
          <button type="button" className="district" onClick={handleSelectDistrict}>
            <MapPin size={14} />
            {t.district}
          </button>
          <button
            type="button"
            className="lang"
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            title={theme === "light" ? "Dark theme" : "Light theme"}
            onClick={() => setTheme((prev) => (prev === "light" ? "dark" : "light"))}
          >
            {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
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
          <div className="quick-jump-strip" role="group" aria-label="Quick shortcuts">
            <button
              type="button"
              onClick={() => {
                setView("care");
                handleSelectFacility(MAJOR_HOSPITALS.find((h) => h.category === "medical_college")?.id ?? null);
                scrollToMap();
              }}
            >
              <FacilityIcon category="medical_college" size={13} /> GMC Nanded
            </button>
            <button
              type="button"
              onClick={() => {
                setView("care");
                handleSelectFacility(MAJOR_HOSPITALS.find((h) => h.category === "blood_bank")?.id ?? null);
                scrollToMap();
              }}
            >
              <FacilityIcon category="blood_bank" size={13} /> {lang === "en" ? "Blood Banks" : "रक्तपेढ्या"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAwcSignal((n) => n + 1);
                scrollToMap();
              }}
            >
              <img src={AWC_PILL_SRC} alt="" width={13} height={13} className="fac-svg-icon" />{" "}
              {lang === "en" ? "4,121 Anganwadis" : "४,१२१ अंगणवाड्या"}
            </button>
            <button
              type="button"
              onClick={() => {
                handleSelectFacility("NIN-41860");
                scrollToMap();
              }}
            >
              ★ {lang === "en" ? "PHC Moghali Fix Arc" : "PHC मोगळी दुरुस्ती"}
            </button>
            <button
              type="button"
              onClick={() => {
                setView("disease");
                handleSelectVillage("544884");
                scrollToMap();
              }}
            >
              ● {lang === "en" ? "Elegaon Outbreak" : "एलगाव उद्रेक"}
            </button>
            <button
              type="button"
              onClick={() => document.getElementById("health-report-card")?.scrollIntoView({ behavior: "smooth" })}
            >
              {lang === "en" ? "Child Anaemia (76%)" : "बाल अ‍ॅनिमिया (७६%)"}
            </button>
          </div>
        </div>
        <aside className="hero-kpis">
          <div><strong><CountUp value={MAPPED_COUNT} /></strong><span>{lang === "en" ? "Health icons" : "आरोग्य केंद्रे"}</span></div>
          <div><strong><CountUp value={ANGANWADI_DOC.verified_in_nanded_talukas} /></strong><span>{lang === "en" ? "Anganwadis" : "अंगणवाड्या"}</span></div>
          <div><strong><CountUp value={NANDED_VILLAGES.length} /></strong><span>{lang === "en" ? "Villages" : "गावे"}</span></div>
        </aside>
      </section>

      <nav className="breadcrumbs" aria-label="Geographic hierarchy">
        <span>India</span>
        <ChevronRight size={12} />
        <span>Maharashtra</span>
        <ChevronRight size={12} />
        <button
          type="button"
          onClick={handleSelectDistrict}
          className={!talukaFeature && !facilityEntry ? "current" : ""}
        >
          {lang === "en" ? "Nanded" : "नांदेड"}
        </button>
        {talukaFeature && (
          <>
            <ChevronRight size={12} />
            <button
              type="button"
              onClick={() => handleSelectTaluka(talukaFeature.properties.name_en)}
              className={!villageEntry && !facilityEntry ? "current" : ""}
            >
              {lang === "en" ? talukaFeature.properties.name_en : talukaFeature.properties.name_mr}
            </button>
          </>
        )}
        {villageEntry && (
          <>
            <ChevronRight size={12} />
            <button
              type="button"
              onClick={() => handleSelectVillage(villageEntry.vil_lgd)}
              className={!facilityEntry ? "current" : ""}
            >
              {villageEntry.name}
            </button>
          </>
        )}
        {facilityEntry && (
          <>
            <ChevronRight size={12} />
            <span className="current">{facilityEntry.name}</span>
          </>
        )}
      </nav>

      <section ref={workspaceRef} className="workspace">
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
                <Icon size={16} />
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
            {query.trim().length >= 2 && foundFacilities.length > 0 && (
              <>
                <div className="rail-title">
                  {t.facResults} <span>{foundFacilities.length.toString().padStart(2, "0")}</span>
                </div>
                {foundFacilities.map((f) => (
                  <button
                    key={`f-${f.id}`}
                    type="button"
                    className={facilityEntry?.id === f.id ? "taluka chosen" : "taluka"}
                    onClick={() => {
                      handleSelectFacility(f.id);
                      setQuery("");
                    }}
                  >
                    <span className="taluka-label">
                      <span className="fac-row-name">
                        <FacilityIcon category={f.category} size={15} />
                        {f.name}
                      </span>
                      <small className="village-meta">
                        {CATEGORY_LABELS[f.category][lang]} · {f.spatial_taluka ?? f.reported_taluka}
                      </small>
                    </span>
                  </button>
                ))}
              </>
            )}

            {query.trim().length >= 2 && foundVillages.length > 0 && (
              <>
                <div className="rail-title rail-title-spaced">
                  {t.villageResults}{" "}
                  <span>{foundVillages.length.toString().padStart(2, "0")}</span>
                </div>
                {foundVillages.map((v) => (
                  <button
                    key={`v-${v.vil_lgd}`}
                    type="button"
                    className={
                      !facilityEntry && villageEntry?.vil_lgd === v.vil_lgd
                        ? "taluka chosen"
                        : "taluka"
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
              {t.railTitle} <span>{foundTalukas.length.toString().padStart(2, "0")}</span>
            </div>

            {foundTalukas.length === 0 &&
            foundVillages.length === 0 &&
            foundFacilities.length === 0 ? (
              <p className="rail-empty">{t.noMatches}</p>
            ) : (
              foundTalukas.map(({ feature, matchedEventLocality }) => {
                const p = feature.properties;
                const facCount = getFacilitiesForTaluka(p.subdistrict_lgd_code).length;
                const isSelected =
                  !villageEntry &&
                  !facilityEntry &&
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
                    <span className="taluka-code">{facCount} fac</span>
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
          theme={theme}
          view={view}
          selectedTaluka={talukaFeature?.properties.name_en ?? null}
          selectedVillageLgd={villageEntry?.vil_lgd ?? null}
          selectedFacilityId={facilityEntry?.id ?? null}
          onSelectTaluka={handleSelectTaluka}
          onSelectVillage={handleSelectVillage}
          onSelectFacility={handleSelectFacility}
          resetSignal={resetSignal}
          showAnganwadisSignal={showAwcSignal}
        />

        <aside className="record" aria-live="polite">
          {/* FACILITY DETAIL PANEL */}
          {facilityEntry ? (
            <>
              <div className="fac-panel-head">
                <FacilityIcon category={facilityEntry.category} size={34} />
                <div>
                  <p className="eyebrow">{CATEGORY_LABELS[facilityEntry.category][lang]}</p>
                  <h2>{facilityEntry.name}</h2>
                  <small>
                    {facilityEntry.spatial_taluka ?? facilityEntry.reported_taluka ?? "Nanded"}
                    {facilityEntry.village_name ? ` · ${facilityEntry.village_name}` : ""} ·{" "}
                    {t.district}
                  </small>
                </div>
              </div>

              {(facilityEntry.repaired || facilityEntry.cross_verified) && (
                <div className="badge-row">
                  {facilityEntry.repaired && (
                    <span className="pill repaired">★ {t.repairedBadge}</span>
                  )}
                  {facilityEntry.cross_verified && (
                    <span className="pill ok">{t.crossVerifiedBadge}</span>
                  )}
                </div>
              )}

              {facilityEntry.repaired && facilityEntry.nin_orig_coord_flagged && (
                <div className="info-banner">
                  {t.repairedNote}{" "}
                  <code>
                    {facilityEntry.nin_orig_coord_flagged[1].toFixed(5)},{" "}
                    {facilityEntry.nin_orig_coord_flagged[0].toFixed(5)}
                  </code>
                </div>
              )}

              {facilityEntry.coord_status === "co_located_phc_sc" ? (
                <div className="info-banner">{t.coLocatedNote}</div>
              ) : (
                facilityEntry.shared_coord_count > 1 && (
                  <div className="warn-banner">{t.sharedWarning}</div>
                )
              )}

              <div className="village-detail-grid">
                {facilityEntry.source_name_raw &&
                  facilityEntry.source_name_raw !== facilityEntry.name && (
                    <div>
                      <span>{t.rawSourceNameLabel}</span>
                      <strong>{facilityEntry.source_name_raw}</strong>
                    </div>
                  )}
                <div>
                  <span>{t.coordLabel}</span>
                  <strong>
                    {COORD_STATUS_LABELS[facilityEntry.coord_status]?.[lang] ??
                      facilityEntry.coord_status}
                  </strong>
                  <small>
                    {facilityEntry.lat.toFixed(5)}, {facilityEntry.lon.toFixed(5)} (WGS84)
                  </small>
                </div>
                {facilityEntry.address && (
                  <div>
                    <span>{t.addressLabel}</span>
                    <strong>
                      {facilityEntry.address}
                      {facilityEntry.pincode ? ` · ${facilityEntry.pincode}` : ""}
                    </strong>
                  </div>
                )}
                {facilityEntry.phone && (
                  <div>
                    <span>{t.phoneLabel}</span>
                    <strong className="phone-row">
                      <Phone size={12} /> {facilityEntry.phone}
                    </strong>
                  </div>
                )}
                {facilityEntry.service_time && (
                  <div>
                    <span>{t.hoursLabel}</span>
                    <strong>{facilityEntry.service_time}</strong>
                  </div>
                )}
                {facilityEntry.specialties && (
                  <div>
                    <span>{t.specialtiesLabel}</span>
                    <strong>{facilityEntry.specialties}</strong>
                  </div>
                )}
                <div>
                  <span>{t.bedsLabel}</span>
                  <strong>
                    {facilityEntry.beds_reported !== null
                      ? formatInteger(facilityEntry.beds_reported, lang)
                      : t.bedsNotReported}
                  </strong>
                </div>
                <div>
                  <span>{t.sourceLabel}</span>
                  <strong>{facilityEntry.source_label}</strong>
                  <small>
                    {facilityEntry.source_type_label} · ID {facilityEntry.id}
                  </small>
                </div>
                {facilityEntry.website && (
                  <a
                    className="source"
                    href={
                      facilityEntry.website.startsWith("http")
                        ? facilityEntry.website
                        : `https://${facilityEntry.website}`
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    <BookOpen size={14} />
                    <span>{t.websiteLabel}</span>
                    <ArrowUpRight size={13} />
                  </a>
                )}
              </div>
            </>
          ) : villageEntry ? (
            /* VILLAGE DETAIL PANEL */
            <>
              <div>
                <p className="eyebrow">{t.selected}</p>
                <h2>{villageEntry.name}</h2>
                <small>
                  {t.villageScopeSuffix} · {villageEntry.taluka} · {t.district}
                </small>
              </div>

              {villageEntry.invalidated && (
                <div className="warn-banner">{t.invalidatedBanner}</div>
              )}

              <div className="meta-grid">
                <div>
                  <span>{t.codesLabel}</span>
                  <strong>
                    LGD {villageEntry.vil_lgd}
                    {villageEntry.vilcode11 ? ` · C11 ${villageEntry.vilcode11}` : ""}
                  </strong>
                </div>
                <div>
                  <span>{t.areaLabel}</span>
                  <strong>
                    ~{formatAreaSqKm(villageEntry.area_sqkm, lang)} {t.areaUnit}
                  </strong>
                </div>
              </div>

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
                <div>
                  <span>{t.anganwadiLabel}</span>
                  <strong>
                    {getAnganwadiCountForVillage(villageEntry.vil_lgd) > 0
                      ? formatInteger(getAnganwadiCountForVillage(villageEntry.vil_lgd), lang)
                      : "—"}
                  </strong>
                  <small>{t.anganwadiNote}</small>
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

              <div className="taluka-village-browser">
                <div className="rail-title">
                  {t.villageFacilitiesTitle} <span>{villageFacilities.length}</span>
                </div>
                {villageFacilities.length === 0 ? (
                  <p className="micro-note">{t.noFacInVillage}</p>
                ) : (
                  <div className="village-mini-list">
                    {villageFacilities.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className="village-mini"
                        onClick={() => handleSelectFacility(f.id)}
                      >
                        <span className="fac-row-name">
                          <FacilityIcon category={f.category} size={15} />
                          {f.name}
                        </span>
                        <small>{CATEGORY_LABELS[f.category].en.split(" ")[0]}</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : talukaFeature ? (
            /* TALUKA DETAIL PANEL */
            <>
              <div>
                <p className="eyebrow">{t.selected}</p>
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
              </div>

              <div className="district-facts">
                <div>
                  <strong>{formatInteger(talukaFacilities.length, lang)}</strong>
                  <span>{t.districtFactFacilities}</span>
                </div>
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
                    {talukaCensus
                      ? `${formatInteger(Math.round(talukaCensus.total_pop_2011 / 1000), lang)}k`
                      : "—"}
                  </strong>
                  <span>{t.talukaPopLabel}</span>
                </div>
              </div>

              {talukaCensus && (
                <div className="census-card">
                  <div className="rail-title">{t.talukaPopBreakdownTitle}</div>
                  <div className="census-split">
                    <span>
                      {t.ruralLabel}:{" "}
                      <b>{formatInteger(talukaCensus.rural_pop_2011, lang)}</b>
                    </span>
                    <span>
                      {t.urbanLabel}:{" "}
                      <b>{formatInteger(talukaCensus.urban_pop_2011, lang)}</b> (
                      {talukaCensus.urban_pct_2011.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="census-bar" aria-hidden="true">
                    <span
                      className="census-rural"
                      style={{ width: `${100 - talukaCensus.urban_pct_2011}%` }}
                    />
                    <span
                      className="census-urban"
                      style={{ width: `${talukaCensus.urban_pct_2011}%` }}
                    />
                  </div>
                  {talukaCensus.towns_2011.length > 0 && (
                    <small className="micro-note">
                      {t.townsLabel}:{" "}
                      {talukaCensus.towns_2011
                        .map((tw) => `${tw.name} (${formatInteger(tw.pop_2011, lang)})`)
                        .join(" · ")}
                    </small>
                  )}
                  <small className="micro-note">
                    {t.anganwadiLabel}:{" "}
                    <b>
                      {formatInteger(
                        getAnganwadisForTaluka(talukaFeature.properties.subdistrict_lgd_code)
                          ?.anganwadi_count ?? 0,
                        lang
                      )}
                    </b>{" "}
                    ({t.talukaPopNote})
                  </small>
                </div>
              )}

              <div className="taluka-village-browser">
                <div className="rail-title">
                  {t.talukaFacilitiesTitle} <span>{talukaFacilities.length}</span>
                </div>
                {talukaFacilities.length === 0 ? (
                  <p className="micro-note">{t.noFacInTaluka}</p>
                ) : (
                  <div className="village-mini-list">
                    {talukaFacilities.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className="village-mini"
                        onClick={() => handleSelectFacility(f.id)}
                      >
                        <span className="fac-row-name">
                          <FacilityIcon category={f.category} size={15} />
                          {f.name}
                        </span>
                        <small>{SHORT_CATEGORY[f.category]}</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>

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
            </>
          ) : (
            /* DISTRICT OVERVIEW — HEALTHCARE DATA FRONT & CENTER */
            <>
              <div>
                <p className="eyebrow">{t.selected}</p>
                <h2>{t.district}</h2>
                <small>{t.districtScope}</small>
              </div>

              <div className="district-facts">
                <div>
                  <strong>{formatInteger(FACILITIES_DOC.mapped_count, lang)}</strong>
                  <span>{t.districtFactFacilities}</span>
                </div>
                <div>
                  <strong>{formatInteger(NANDED_VILLAGES.length, lang)}</strong>
                  <span>{t.districtFactVillages}</span>
                </div>
                <div>
                  <strong>
                    {formatInteger(Math.round(CENSUS_2011_DOC.district_total / 1000), lang)}k
                  </strong>
                  <span>{t.talukaPopLabel}</span>
                </div>
              </div>

              {view === "hospital" ? (
                <>
                  <div className="baseline-card">
                    <div className="rail-title">{t.baselineTitle}</div>
                    <table className="baseline-table">
                      <thead>
                        <tr>
                          <th>Type</th>
                          <th>RHS 22-23</th>
                          <th>Mapped</th>
                          <th>Branch reg.</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>Medical College</td>
                          <td>{RHS_BASELINE.medical_colleges}</td>
                          <td>{catCounts.medical_college ?? 0}</td>
                          <td>—</td>
                        </tr>
                        <tr>
                          <td>District Hosp.</td>
                          <td>{RHS_BASELINE.district_hospitals}</td>
                          <td>{catCounts.district_hospital ?? 0}</td>
                          <td>—</td>
                        </tr>
                        <tr>
                          <td>Women Hosp.</td>
                          <td>—</td>
                          <td>{catCounts.women_hospital ?? 0}</td>
                          <td>—</td>
                        </tr>
                        <tr>
                          <td>SDH</td>
                          <td>{RHS_BASELINE.sdhs}</td>
                          <td>{catCounts.sdh ?? 0}</td>
                          <td>4</td>
                        </tr>
                        <tr>
                          <td>CHC / RH</td>
                          <td>{RHS_BASELINE.chcs_total}</td>
                          <td>{catCounts.chc_rh ?? 0}</td>
                          <td>{BRANCH_COUNTS.rh_chc_sdh_named}*</td>
                        </tr>
                        <tr>
                          <td>PHC (rural)</td>
                          <td>{RHS_BASELINE.phcs_rural}</td>
                          <td>{catCounts.phc ?? 0}</td>
                          <td>{BRANCH_COUNTS.phcs_legacy_named}</td>
                        </tr>
                        <tr>
                          <td>Urban centres</td>
                          <td>{RHS_BASELINE.phcs_urban + RHS_BASELINE.chcs_urban}</td>
                          <td>{catCounts.urban_centre ?? 0}</td>
                          <td>{BRANCH_COUNTS.urban_nwcmc_named}</td>
                        </tr>
                        <tr>
                          <td>Sub-Centres</td>
                          <td>{RHS_BASELINE.subcentres}</td>
                          <td>{catCounts.subcentre ?? 0}</td>
                          <td>{BRANCH_COUNTS.subcentres_cho_vacancy_named}</td>
                        </tr>
                        <tr>
                          <td>Blood Banks</td>
                          <td>—</td>
                          <td>{catCounts.blood_bank ?? 0}</td>
                          <td>2015 dir.</td>
                        </tr>
                        <tr>
                          <td>NHP Directory</td>
                          <td>—</td>
                          <td>{catCounts.directory_hospital ?? 0}</td>
                          <td>private/mixed</td>
                        </tr>
                      </tbody>
                    </table>
                    <p className="micro-note">{t.baselineNote}</p>
                  </div>

                  <div className="warn-banner">
                    <b>{t.quarantinedTitle}</b>
                    <div>{t.quarantinedBody}</div>
                  </div>

                  <div className="baseline-card">
                    <div className="rail-title">{t.collegesTitle}</div>
                    <div className="village-mini-list">
                      {COLLEGES_DOC.colleges.map((c) => (
                        <div key={c.aishe_code} className="college-mini">
                          <strong>{c.name}</strong>
                          <small>
                            {c.discipline} · {c.ownership.replace(/_/g, " ")} ·{" "}
                            {c.map_allowed ? c.taluka : "coord flagged"}
                          </small>
                        </div>
                      ))}
                    </div>
                    <p className="micro-note">{t.collegesNote}</p>
                  </div>
                </>
              ) : view === "disease" ? null : (
                <>
                  <div className="taluka-village-browser">
                    <div className="rail-title">
                      {t.majorHospitalsTitle} <span>{MAJOR_HOSPITALS.length}</span>
                    </div>
                    <div className="village-mini-list tall">
                      {MAJOR_HOSPITALS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          className="village-mini"
                          onClick={() => handleSelectFacility(f.id)}
                        >
                          <span className="fac-row-name">
                            <FacilityIcon category={f.category} size={15} />
                            {f.name}
                          </span>
                          <small>{f.spatial_taluka}</small>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pending">
                    <b>{t.quarantinedTitle}</b>
                    <p>{t.quarantinedBody}</p>
                    <p className="micro-note">
                      Branch registers integrated: {BRANCH_COUNTS.phcs_legacy_named} legacy PHCs ·{" "}
                      {BRANCH_COUNTS.subcentres_cho_vacancy_named} Sub-Centres ·{" "}
                      {BRANCH_COUNTS.rh_chc_sdh_named} RH/SDH · {BRANCH_COUNTS.urban_nwcmc_named}{" "}
                      NWCMC urban.
                    </p>
                  </div>
                </>
              )}
            </>
          )}

          {/* Disease Event Cards (always visible in Disease tab & when inspecting Bhokar/Elegaon) */}
          {activeEvents.length > 0 && (view === "disease" || villageEntry || talukaFeature) && (
            activeEvents.map(renderEventCard)
          )}

          {view === "disease" && activeEvents.length === 0 && (
            <article className="coverage">
              <p>{t.coverageDisease}</p>
            </article>
          )}

          {facilityEntry && villageEntry && (
            <button
              type="button"
              className="district-link"
              onClick={() => handleSelectVillage(villageEntry.vil_lgd)}
            >
              <span>{villageEntry.name}</span>
              <ArrowUpRight size={15} />
            </button>
          )}

          {(villageEntry || facilityEntry) && talukaFeature && (
            <button
              type="button"
              className="district-link"
              onClick={() => handleSelectTaluka(talukaFeature.properties.name_en)}
            >
              <span>{t.backToTaluka}</span>
              <ArrowUpRight size={15} />
            </button>
          )}

          {(talukaFeature || villageEntry || facilityEntry) && (
            <button type="button" className="district-link" onClick={handleSelectDistrict}>
              <span>{t.resetToDistrict}</span>
              <ArrowUpRight size={15} />
            </button>
          )}

          <p className="note">
            {t.notice} District area ~
            {formatAreaSqKm(districtProps.area_sqkm_derived_from_geometry, lang)} {t.areaUnit}.
          </p>
        </aside>
      </section>

      <div id="taluka-compare">
        <DataCharts
          lang={lang}
          selectedTaluka={talukaFeature?.properties.name_en ?? null}
          onSelectTaluka={(name) => {
            handleSelectTaluka(name);
            scrollToMap();
          }}
          onJumpElegaon={() => {
            setView("disease");
            handleSelectVillage("544884");
            scrollToMap();
          }}
        />
      </div>

      <div id="health-report-card">
        <NfhsExplorer lang={lang} />
      </div>

      <CaseStudySection
        lang={lang}
        onJumpTaluka={(name) => {
          handleSelectTaluka(name);
          scrollToMap();
        }}
        onJumpFacility={(id) => {
          handleSelectFacility(id);
          scrollToMap();
        }}
        onJumpElegaon={() => {
          setView("disease");
          handleSelectVillage("544884");
          scrollToMap();
        }}
        onShowAnganwadis={() => {
          setShowAwcSignal((n) => n + 1);
          scrollToMap();
        }}
      />

      <SourcePipelineSection lang={lang} />

      <footer>
        <span>NANDED HEALTHCARE ATLAS</span>
        <span>{t.footerTagline}</span>
        <span>{t.footerCutoff}</span>
      </footer>
    </main>
  );
}
