import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Building2,
  ChevronRight,
  Cross,
  MapPin,
  Phone,
  Search,
} from "lucide-react";
import { AtlasMap } from "../components/AtlasMap";
import { FacilityIcon } from "../components/FacilityIcon";
import { CENSUS_2011_DOC, getTalukaCensus2011 } from "../lib/analytics";
import { getAnganwadiCountForVillage, getAnganwadisForTaluka } from "../lib/anganwadis";
import { curatedDiseaseEvents } from "../lib/curatedData";
import {
  CATEGORY_LABELS,
  COORD_STATUS_LABELS,
  FACILITIES_DOC,
  getFacilitiesForTaluka,
  getFacilitiesForVillage,
  getFacilityById,
  getMajorHospitals,
  searchFacilities,
} from "../lib/facilities";
import {
  findTalukaByName,
  formatAreaSqKm,
  getEventsForTaluka,
  NANDED_DISTRICT_FEATURE,
  searchTalukas,
} from "../lib/geography";
import { navigateTo } from "../lib/router";
import {
  formatInteger,
  getEventsForVillage,
  getVillageByLgd,
  getVillagesForTaluka,
  NANDED_VILLAGES,
  searchVillages,
} from "../lib/villages";
import type { FacilityCategory, Lang, View } from "../types/atlas";

const MAJOR_HOSPITALS = getMajorHospitals();
const SHORT_CAT: Record<FacilityCategory, string> = {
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

interface MapPageProps {
  lang: Lang;
  theme: "light" | "dark";
  params: URLSearchParams;
}

export function MapPage({ lang, theme, params }: MapPageProps) {
  const [view, setView] = useState<View>("care");
  const [query, setQuery] = useState("");
  const [villageFilter, setVillageFilter] = useState("");
  const [selectedTaluka, setSelectedTaluka] = useState<string | null>(null);
  const [selectedVillageLgd, setSelectedVillageLgd] = useState<string | null>(null);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [awcSignal, setAwcSignal] = useState(0);

  // Sync URL query params (deep links from Home, Facilities, Case Studies, Nutrition!)
  useEffect(() => {
    const f = params.get("facility");
    const v = params.get("village");
    const t = params.get("taluka");
    const awc = params.get("anganwadis");
    if (awc === "1") setAwcSignal((n) => n + 1);
    if (f) {
      const rec = getFacilityById(f);
      if (rec) {
        setSelectedFacilityId(rec.id);
        setSelectedTaluka(rec.spatial_taluka ?? null);
        setSelectedVillageLgd(rec.village_lgd ?? null);
        return;
      }
    }
    if (v) {
      const entry = getVillageByLgd(v);
      if (entry) {
        setSelectedFacilityId(null);
        setSelectedTaluka(entry.taluka);
        setSelectedVillageLgd(entry.vil_lgd);
        if (entry.events.length > 0) setView("disease");
        return;
      }
    }
    if (t) {
      setSelectedFacilityId(null);
      setSelectedVillageLgd(null);
      setSelectedTaluka(t);
    }
  }, [params]);

  const foundTalukas = useMemo(() => searchTalukas(query), [query]);
  const foundVillages = useMemo(() => searchVillages(query, 10), [query]);
  const foundFacilities = useMemo(() => searchFacilities(query, 12), [query]);

  const talukaFeature = useMemo(() => findTalukaByName(selectedTaluka), [selectedTaluka]);
  const villageEntry = useMemo(() => getVillageByLgd(selectedVillageLgd), [selectedVillageLgd]);
  const facilityEntry = useMemo(() => getFacilityById(selectedFacilityId), [selectedFacilityId]);

  const talukaCensus = useMemo(
    () => (talukaFeature ? getTalukaCensus2011(talukaFeature.properties.subdistrict_lgd_code) : null),
    [talukaFeature]
  );

  const talukaFacilities = useMemo(
    () => (talukaFeature ? getFacilitiesForTaluka(talukaFeature.properties.subdistrict_lgd_code) : []),
    [talukaFeature]
  );

  const villageFacilities = useMemo(
    () => (villageEntry ? getFacilitiesForVillage(villageEntry.vil_lgd) : []),
    [villageEntry]
  );

  const talukaVillages = useMemo(() => {
    if (!talukaFeature) return [];
    const list = getVillagesForTaluka(talukaFeature.properties.subdistrict_lgd_code);
    const q = villageFilter.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        (v.gp_name?.toLowerCase().includes(q) ?? false) ||
        v.vil_lgd.includes(q)
    );
  }, [talukaFeature, villageFilter]);

  const activeEvents = useMemo(() => {
    if (view === "disease" && !villageEntry && !talukaFeature && !facilityEntry) return curatedDiseaseEvents;
    if (villageEntry) return getEventsForVillage(villageEntry.vil_lgd);
    if (talukaFeature) return getEventsForTaluka(talukaFeature.properties.name_en);
    return [];
  }, [view, villageEntry, talukaFeature, facilityEntry]);

  const resetDistrict = () => {
    setSelectedTaluka(null);
    setSelectedVillageLgd(null);
    setSelectedFacilityId(null);
    setVillageFilter("");
    setResetSignal((n) => n + 1);
  };

  const selectTaluka = (name: string | null) => {
    setSelectedTaluka(name);
    setSelectedVillageLgd(null);
    setSelectedFacilityId(null);
    setVillageFilter("");
  };

  const selectVillage = (lgd: string | null) => {
    if (!lgd) return setSelectedVillageLgd(null);
    const entry = getVillageByLgd(lgd);
    if (!entry) return;
    setSelectedTaluka(entry.taluka);
    setSelectedVillageLgd(entry.vil_lgd);
    setSelectedFacilityId(null);
  };

  const selectFacility = (id: string | null) => {
    if (!id) return setSelectedFacilityId(null);
    const rec = getFacilityById(id);
    if (!rec) return;
    setSelectedFacilityId(rec.id);
    if (rec.spatial_taluka) setSelectedTaluka(rec.spatial_taluka);
    setSelectedVillageLgd(rec.village_lgd ?? null);
  };

  const tabs = [
    ["care", lang === "en" ? "Care" : "सेवा", Cross],
    ["disease", lang === "en" ? "Events" : "रोग", Activity],
    ["hospital", lang === "en" ? "Summary" : "आढावा", Building2],
  ] as const;

  return (
    <div className="map-page">
      <nav className="breadcrumbs" aria-label="Geographic hierarchy">
        <span>India</span>
        <ChevronRight size={12} />
        <span>Maharashtra</span>
        <ChevronRight size={12} />
        <button type="button" onClick={resetDistrict} className={!talukaFeature && !facilityEntry ? "current" : ""}>
          {lang === "en" ? "Nanded" : "नांदेड"}
        </button>
        {talukaFeature && (
          <>
            <ChevronRight size={12} />
            <button
              type="button"
              onClick={() => selectTaluka(talukaFeature.properties.name_en)}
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
              onClick={() => selectVillage(villageEntry.vil_lgd)}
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

      <section className="workspace map-page-workspace">
        <nav className="rail" aria-label="Explore talukas and search">
          <div className="tabs">
            {tabs.map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                className={view === id ? "active" : ""}
                onClick={() => setView(id)}
              >
                <Icon size={14} />
                {label}
              </button>
            ))}
          </div>

          <label className="search">
            <Search size={15} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === "en" ? "Search hospital, village, taluka…" : "रुग्णालय, गाव, तालुका शोधा…"}
              aria-label="Search map"
            />
          </label>

          <div className="taluka-list">
            {query.trim().length >= 2 && foundFacilities.length > 0 && (
              <>
                <div className="rail-title">{lang === "en" ? "FACILITIES" : "आरोग्य केंद्रे"} <span>{foundFacilities.length}</span></div>
                {foundFacilities.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={facilityEntry?.id === f.id ? "taluka chosen" : "taluka"}
                    onClick={() => { selectFacility(f.id); setQuery(""); }}
                  >
                    <span className="taluka-label">
                      <span className="fac-row-name">
                        <FacilityIcon category={f.category} size={15} />
                        {f.name}
                      </span>
                      <small className="village-meta">{f.spatial_taluka ?? f.reported_taluka}</small>
                    </span>
                  </button>
                ))}
              </>
            )}

            {query.trim().length >= 2 && foundVillages.length > 0 && (
              <>
                <div className="rail-title rail-title-spaced">{lang === "en" ? "VILLAGES" : "गावे"} <span>{foundVillages.length}</span></div>
                {foundVillages.map((v) => (
                  <button
                    key={v.vil_lgd}
                    type="button"
                    className={villageEntry?.vil_lgd === v.vil_lgd ? "taluka chosen" : "taluka"}
                    onClick={() => { selectVillage(v.vil_lgd); setQuery(""); }}
                  >
                    <span className="taluka-label">
                      <span>{v.name}</span>
                      <small className="village-meta">{v.taluka}</small>
                    </span>
                    <span className="taluka-code">{v.vil_lgd}</span>
                  </button>
                ))}
              </>
            )}

            <div className="rail-title rail-title-spaced">
              {lang === "en" ? "TALUKAS" : "तालुके"} <span>{foundTalukas.length}</span>
            </div>
            {foundTalukas.map(({ feature }) => {
              const p = feature.properties;
              const cnt = getFacilitiesForTaluka(p.subdistrict_lgd_code).length;
              const isSel = !villageEntry && !facilityEntry && talukaFeature?.properties.subdistrict_lgd_code === p.subdistrict_lgd_code;
              return (
                <button
                  key={p.subdistrict_lgd_code}
                  type="button"
                  className={isSel ? "taluka chosen" : "taluka"}
                  onClick={() => { selectTaluka(p.name_en); setQuery(""); }}
                >
                  <span className="taluka-label">
                    <span>{lang === "en" ? p.name_en : p.name_mr}</span>
                  </span>
                  <span className="taluka-code">{cnt}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <AtlasMap
          lang={lang}
          theme={theme}
          view={view}
          selectedTaluka={talukaFeature?.properties.name_en ?? null}
          selectedVillageLgd={villageEntry?.vil_lgd ?? null}
          selectedFacilityId={facilityEntry?.id ?? null}
          onSelectTaluka={selectTaluka}
          onSelectVillage={selectVillage}
          onSelectFacility={selectFacility}
          resetSignal={resetSignal}
          showAnganwadisSignal={awcSignal}
        />

        <aside className="record" aria-live="polite">
          {facilityEntry ? (
            <>
              <div className="fac-panel-head">
                <FacilityIcon category={facilityEntry.category} size={34} />
                <div>
                  <p className="eyebrow">{CATEGORY_LABELS[facilityEntry.category][lang]}</p>
                  <h2>{facilityEntry.name}</h2>
                  <small>
                    {facilityEntry.spatial_taluka ?? facilityEntry.reported_taluka ?? "Nanded"}
                    {facilityEntry.village_name ? ` · ${facilityEntry.village_name}` : ""}
                  </small>
                </div>
              </div>

              <div className="badge-row">
                {facilityEntry.repaired && (
                  <span className="pill repaired">
                    {lang === "en" ? "Location repaired" : "स्थान दुरुस्त"}
                  </span>
                )}
                {facilityEntry.cross_verified && (
                  <span className="pill ok">
                    {lang === "en" ? "Cross-verified" : "दुहेरी पडताळणी"}
                  </span>
                )}
                <span className="pill ok">{facilityEntry.edition}</span>
              </div>

              {facilityEntry.repaired && facilityEntry.nin_orig_coord_flagged && (
                <div className="info-banner">
                  {lang === "en"
                    ? "Dashed arc on the map shows where this facility moved from its faulty original NIN coordinate."
                    : "नकाशावरील रेषा मूळ चुकीच्या NIN स्थानावरून दुरुस्त केलेले ठिकाण दाखवते."}
                </div>
              )}

              {facilityEntry.coord_status === "co_located_phc_sc" && (
                <div className="info-banner">
                  {lang === "en"
                    ? "Co-located campus: a PHC and Sub-Centre share this location."
                    : "PHC आणि उपकेंद्र एकाच परिसरात आहेत."}
                </div>
              )}

              <div className="village-detail-grid">
                <div>
                  <span>{lang === "en" ? "Coordinate verification" : "स्थान पडताळणी"}</span>
                  <strong>{COORD_STATUS_LABELS[facilityEntry.coord_status]?.[lang] ?? facilityEntry.coord_status}</strong>
                  <small>{facilityEntry.lat.toFixed(5)}, {facilityEntry.lon.toFixed(5)}</small>
                </div>
                {facilityEntry.address && (
                  <div>
                    <span>{lang === "en" ? "Address" : "पत्ता"}</span>
                    <strong>{facilityEntry.address}{facilityEntry.pincode ? ` · ${facilityEntry.pincode}` : ""}</strong>
                  </div>
                )}
                {facilityEntry.phone && (
                  <div>
                    <span>{lang === "en" ? "Institutional phone" : "दूरध्वनी"}</span>
                    <strong className="phone-row"><Phone size={12} /> {facilityEntry.phone}</strong>
                  </div>
                )}
                {facilityEntry.specialties && (
                  <div>
                    <span>{lang === "en" ? "Documented services" : "नोंदवलेल्या सेवा"}</span>
                    <strong>{facilityEntry.specialties}</strong>
                  </div>
                )}
                <div>
                  <span>{lang === "en" ? "Reported beds" : "नोंदवलेल्या खाटा"}</span>
                  <strong>
                    {facilityEntry.beds_reported !== null
                      ? formatInteger(facilityEntry.beds_reported, lang)
                      : lang === "en" ? "Not reported (unknown ≠ 0)" : "उपलब्ध नाही (शून्य नव्हे)"}
                  </strong>
                </div>
                <div>
                  <span>{lang === "en" ? "Source & reporting edition" : "स्रोत"}</span>
                  <strong>{facilityEntry.source_label}</strong>
                  <small>{facilityEntry.source_type_label} · ID {facilityEntry.id}</small>
                </div>
                {facilityEntry.website && (
                  <a
                    className="source"
                    href={facilityEntry.website.startsWith("http") ? facilityEntry.website : `https://${facilityEntry.website}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <BookOpen size={14} />
                    <span>{lang === "en" ? "Official website" : "संकेतस्थळ"}</span>
                    <ArrowUpRight size={13} />
                  </a>
                )}
              </div>
            </>
          ) : villageEntry ? (
            <>
              <div>
                <p className="eyebrow">{lang === "en" ? "REVENUE VILLAGE" : "महसूल गाव"}</p>
                <h2>{villageEntry.name}</h2>
                <small>{villageEntry.taluka} · LGD {villageEntry.vil_lgd}</small>
              </div>

              <div className="meta-grid">
                <div>
                  <span>{lang === "en" ? "Census 2011 pop." : "लोकसंख्या (२०११)"}</span>
                  <strong>{villageEntry.pop_2011 !== null ? formatInteger(villageEntry.pop_2011, lang) : "—"}</strong>
                </div>
                <div>
                  <span>{lang === "en" ? "Area" : "क्षेत्रफळ"}</span>
                  <strong>~{formatAreaSqKm(villageEntry.area_sqkm, lang)} km²</strong>
                </div>
              </div>

              <div className="village-detail-grid">
                <div>
                  <span>{lang === "en" ? "Gram Panchayat" : "ग्रामपंचायत"}</span>
                  <strong>{villageEntry.gp_name ?? "—"}</strong>
                </div>
                <div>
                  <span>{lang === "en" ? "ICDS Anganwadis (matched)" : "अंगणवाड्या (जुळलेल्या)"}</span>
                  <strong>
                    {getAnganwadiCountForVillage(villageEntry.vil_lgd) > 0
                      ? formatInteger(getAnganwadiCountForVillage(villageEntry.vil_lgd), lang)
                      : "—"}
                  </strong>
                  <small>{lang === "en" ? "Unmatched ≠ zero." : "जुळणी नाही म्हणजे शून्य नाही."}</small>
                </div>
              </div>

              <div className="taluka-village-browser">
                <div className="rail-title">{lang === "en" ? "FACILITIES HERE" : "येथील केंद्रे"} <span>{villageFacilities.length}</span></div>
                {villageFacilities.length === 0 ? (
                  <p className="micro-note">
                    {lang === "en"
                      ? "No mapped hospital/PHC/Sub-Centre falls inside this village polygon."
                      : "या गाव सीमेत कोणतेही केंद्र जोडलेले नाही."}
                  </p>
                ) : (
                  <div className="village-mini-list">
                    {villageFacilities.map((f) => (
                      <button key={f.id} type="button" className="village-mini" onClick={() => selectFacility(f.id)}>
                        <span className="fac-row-name">
                          <FacilityIcon category={f.category} size={15} />
                          {f.name}
                        </span>
                        <small>{SHORT_CAT[f.category]}</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : talukaFeature ? (
            <>
              <div>
                <p className="eyebrow">{lang === "en" ? "TALUKA" : "तालुका"}</p>
                <h2>{lang === "en" ? talukaFeature.properties.name_en : talukaFeature.properties.name_mr}</h2>
                <small>LGD {talukaFeature.properties.subdistrict_lgd_code} · ~{formatAreaSqKm(talukaFeature.properties.area_sqkm_derived_from_geometry, lang)} km²</small>
              </div>

              <div className="district-facts">
                <div>
                  <strong>{formatInteger(talukaFacilities.length, lang)}</strong>
                  <span>{lang === "en" ? "Facilities" : "केंद्रे"}</span>
                </div>
                <div>
                  <strong>{formatInteger(getAnganwadisForTaluka(talukaFeature.properties.subdistrict_lgd_code)?.anganwadi_count ?? 0, lang)}</strong>
                  <span>{lang === "en" ? "Anganwadis" : "अंगणवाड्या"}</span>
                </div>
                <div>
                  <strong>{talukaCensus ? `${Math.round(talukaCensus.total_pop_2011 / 1000)}k` : "—"}</strong>
                  <span>2011 Pop</span>
                </div>
              </div>

              {talukaCensus && (
                <div className="census-card">
                  <div className="census-split">
                    <span>Rural: <b>{formatInteger(talukaCensus.rural_pop_2011, lang)}</b></span>
                    <span>Urban: <b>{formatInteger(talukaCensus.urban_pop_2011, lang)}</b> ({talukaCensus.urban_pct_2011.toFixed(1)}%)</span>
                  </div>
                  <div className="census-bar">
                    <span className="census-rural" style={{ width: `${100 - talukaCensus.urban_pct_2011}%` }} />
                    <span className="census-urban" style={{ width: `${talukaCensus.urban_pct_2011}%` }} />
                  </div>
                </div>
              )}

              <div className="taluka-village-browser">
                <div className="rail-title">{lang === "en" ? "HEALTH FACILITIES" : "आरोग्य केंद्रे"} <span>{talukaFacilities.length}</span></div>
                <div className="village-mini-list">
                  {talukaFacilities.map((f) => (
                    <button key={f.id} type="button" className="village-mini" onClick={() => selectFacility(f.id)}>
                      <span className="fac-row-name"><FacilityIcon category={f.category} size={15} /> {f.name}</span>
                      <small>{SHORT_CAT[f.category]}</small>
                    </button>
                  ))}
                </div>
              </div>

              <div className="taluka-village-browser">
                <div className="rail-title">{lang === "en" ? "VILLAGES" : "गावे"} <span>{talukaVillages.length}</span></div>
                <input
                  className="inline-filter"
                  value={villageFilter}
                  onChange={(e) => setVillageFilter(e.target.value)}
                  placeholder={lang === "en" ? "Filter villages…" : "गावे शोधा…"}
                />
                <div className="village-mini-list">
                  {talukaVillages.map((v) => (
                    <button key={v.vil_lgd} type="button" className={v.events.length ? "village-mini event-row" : "village-mini"} onClick={() => selectVillage(v.vil_lgd)}>
                      <span>{v.name}</span>
                      <small>{v.pop_2011 !== null ? formatInteger(v.pop_2011, lang) : "—"}</small>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="eyebrow">{lang === "en" ? "DISTRICT OVERVIEW" : "जिल्हा आढावा"}</p>
                <h2>{lang === "en" ? "Nanded district" : "नांदेड जिल्हा"}</h2>
                <small>~{formatAreaSqKm(NANDED_DISTRICT_FEATURE.properties.area_sqkm_derived_from_geometry, lang)} km² · 16 talukas</small>
              </div>
              <div className="district-facts">
                <div><strong>{FACILITIES_DOC.mapped_count}</strong><span>{lang === "en" ? "Facilities" : "केंद्रे"}</span></div>
                <div><strong>{formatInteger(NANDED_VILLAGES.length, lang)}</strong><span>{lang === "en" ? "Villages" : "गावे"}</span></div>
                <div><strong>{Math.round(CENSUS_2011_DOC.district_total / 1000)}k</strong><span>2011 Pop</span></div>
              </div>

              <div className="taluka-village-browser">
                <div className="rail-title">{lang === "en" ? "MAJOR HOSPITALS & BLOOD BANKS" : "प्रमुख रुग्णालये व रक्तपेढ्या"}</div>
                <div className="village-mini-list tall">
                  {MAJOR_HOSPITALS.map((f) => (
                    <button key={f.id} type="button" className="village-mini" onClick={() => selectFacility(f.id)}>
                      <span className="fac-row-name"><FacilityIcon category={f.category} size={15} /> {f.name}</span>
                      <small>{f.spatial_taluka}</small>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeEvents.map((ev) => {
            const pdfHref = ev.source_evidence[0]?.url;
            const labSummary =
              ev.counts.laboratory_samples_tested !== null
                ? `${ev.counts.laboratory_samples_tested} samples tested (${
                    ev.counts.laboratory_samples_positive !== null
                      ? `${ev.counts.laboratory_samples_positive} positive — not extra cases`
                      : "result not reported"
                  })`
                : "No lab sample count reported";
            return (
              <article key={ev.record_id} className="event">
                <p className="eyebrow">
                  IDSP Week {ev.reporting.bulletin_week}, {ev.reporting.year}
                </p>
                <h3>
                  {ev.disease.name} · {ev.locality.village_as_reported}
                </h3>
                <strong>{ev.counts.reported_cases} reported cases</strong>
                <p>
                  {ev.counts.reported_deaths} deaths · {labSummary}
                </p>
                <div className="badge-row">
                  <button
                    type="button"
                    className="mini-cta"
                    onClick={() => navigateTo(ev.record_id === "MH/NAN/2025/33/1525" ? "case-studies" : "diseases")}
                  >
                    <MapPin size={12} />{" "}
                    {ev.record_id === "MH/NAN/2025/33/1525"
                      ? lang === "en" ? "Open case study" : "केस स्टडी पहा"
                      : lang === "en" ? "All IDSP records" : "सर्व नोंदी पहा"}
                  </button>
                  {pdfHref && (
                    <a href={pdfHref} target="_blank" rel="noreferrer" className="mini-cta">
                      PDF <ArrowUpRight size={11} />
                    </a>
                  )}
                </div>
              </article>
            );
          })}

          {(talukaFeature || villageEntry || facilityEntry) && (
            <button type="button" className="district-link" onClick={resetDistrict}>
              <span>{lang === "en" ? "Back to Nanded overview" : "संपूर्ण जिल्हा पहा"}</span>
              <ArrowUpRight size={14} />
            </button>
          )}
        </aside>
      </section>
    </div>
  );
}
