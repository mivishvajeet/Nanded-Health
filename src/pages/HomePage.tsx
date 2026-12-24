import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  Download,
  Map as MapIcon,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { DistrictPointCloud } from "../components/DistrictPointCloud";
import { FacilityIcon } from "../components/FacilityIcon";
import { CENSUS_2011_DOC, getTalukaCensus2011 } from "../lib/analytics";
import {
  ANGANWADI_DOC,
  COLLEGES_DOC,
  getAnganwadisForTaluka,
  loadAnganwadiGeoJson,
  type AnganwadiPointProps,
} from "../lib/anganwadis";
import { curatedDiseaseEvents } from "../lib/curatedData";
import {
  CATEGORY_LABELS,
  FACILITIES_DOC,
  getFacilitiesForTaluka,
  getFacilityById,
  searchFacilities,
} from "../lib/facilities";
import { NANDED_TALUKA_FEATURES, searchTalukas } from "../lib/geography";
import { NFHS_DOC, NFHS_INDICATORS } from "../lib/indicators";
import { navigateTo, type AppRoute } from "../lib/router";
import { getVillagesForTaluka, NANDED_VILLAGES, searchVillages } from "../lib/villages";
import sourcesRaw from "../../data/catalog/sources.json";
import type { Lang } from "../types/atlas";

interface HomePageProps {
  lang: Lang;
  theme: "light" | "dark";
}

const SOURCE_COUNT = (sourcesRaw as { sources: unknown[] }).sources.length;
const SPECIMEN_FAC_IDS = ["NIN-20673", "NIN-41860", "NIN-165342", "NIN-123195", "BB2015-1495"];
const SPECIMEN_NFHS_NUMS = [81, 33, 49, 42, 73, 12];

type SortKey = "name" | "facilities" | "anganwadis" | "villages" | "pop" | "events";

function csvCell(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "";
  const s = String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function HomePage({ lang, theme }: HomePageProps) {
  const [query, setQuery] = useState("");
  const [odoVal, setOdoVal] = useState<number>(0);
  const [awcGeo, setAwcGeo] = useState<GeoJSON.FeatureCollection<
    GeoJSON.Point,
    AnganwadiPointProps
  > | null>(null);
  const [civStep, setCivStep] = useState(0);
  const [storyStep, setStoryStep] = useState<0 | 1 | 2 | 3>(0);
  const [specimenTab, setSpecimenTab] = useState<"facilities" | "events" | "nfhs">("facilities");
  const [sortKey, setSortKey] = useState<SortKey>("facilities");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const civRefs = useRef<(HTMLDivElement | null)[]>([]);
  const storyRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Load Anganwadi point cloud immediately after mount so all 4,121 points fill the district right away
  useEffect(() => {
    let alive = true;
    loadAnganwadiGeoJson()
      .then((fc) => {
        if (alive) setAwcGeo(fc);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Scroll-spy for Section 2 ("Start here: anatomy of one record")
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        const vis = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (vis) {
          const idx = Number((vis.target as HTMLElement).dataset.step);
          if (Number.isFinite(idx)) setCivStep(idx);
        }
      },
      { threshold: [0.35, 0.65], rootMargin: "-12% 0px -30% 0px" }
    );
    civRefs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, []);

  // Scroll-spy for Section 3 (Sticky 4-Map Story) — waits for actual scroll so initial render starts at Step 0
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    let userScrolled = false;
    const onScroll = () => {
      userScrolled = true;
    };
    window.addEventListener("scroll", onScroll, { passive: true, once: true });
    const obs = new IntersectionObserver(
      (entries) => {
        if (!userScrolled) return;
        const vis = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (vis) {
          const idx = Number((vis.target as HTMLElement).dataset.story) as 0 | 1 | 2 | 3;
          if (idx >= 0 && idx <= 3) setStoryStep(idx);
        }
      },
      { threshold: [0.35, 0.7], rootMargin: "-15% 0px -30% 0px" }
    );
    storyRefs.current.forEach((el) => el && obs.observe(el));
    return () => {
      window.removeEventListener("scroll", onScroll);
      obs.disconnect();
    };
  }, []);

  // Exact live repository totals
  const mappedColleges = useMemo(
    () => COLLEGES_DOC.colleges.filter((c) => c.map_allowed).length,
    []
  );
  const totalPublished =
    NANDED_VILLAGES.length +
    FACILITIES_DOC.mapped_count +
    ANGANWADI_DOC.verified_in_nanded_talukas +
    NFHS_DOC.indicator_count +
    mappedColleges +
    curatedDiseaseEvents.length;

  const replayOdometer = () => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setOdoVal(totalPublished);
      return;
    }
    const startVal = Math.round(totalPublished * 0.78);
    const startTime = performance.now();
    const duration = 560;
    const tick = (now: number) => {
      const p = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setOdoVal(Math.round(startVal + (totalPublished - startVal) * eased));
      if (p < 1) requestAnimationFrame(tick);
      else setOdoVal(totalPublished);
    };
    requestAnimationFrame(tick);
  };

  // Display exact total immediately on load (never stuck at 821!), replay smoothly on click
  const displayTotal = odoVal > 0 ? odoVal : totalPublished;

  const multiVerified = FACILITIES_DOC.cross_verified_count ?? 0;
  const singleVerified = Math.max(FACILITIES_DOC.mapped_count - multiVerified, 0);
  const quarantined = FACILITIES_DOC.flagged_unmapped_count;
  const auditedTotal = FACILITIES_DOC.mapped_count + quarantined;

  // Inline search hits
  const facHits = useMemo(() => searchFacilities(query, 5), [query]);
  const vilHits = useMemo(() => searchVillages(query, 5), [query]);
  const talHits = useMemo(
    () => (query.trim().length >= 2 ? searchTalukas(query).slice(0, 4) : []),
    [query]
  );
  const hasSearch = query.trim().length >= 2;

  // Specimen records for Section 4
  const specimenFacilities = useMemo(
    () => SPECIMEN_FAC_IDS.map((id) => getFacilityById(id)).filter((r): r is NonNullable<typeof r> => Boolean(r)),
    []
  );
  const specimenNfhs = useMemo(() => {
    const byNum = new Map(NFHS_INDICATORS.map((i) => [i.num, i]));
    return SPECIMEN_NFHS_NUMS.map((n) => byNum.get(n)).filter((r): r is NonNullable<typeof r> => Boolean(r));
  }, []);

  const downloadSampleCsv = () => {
    let header: string[] = [];
    let rows: (string | number | null | undefined)[][] = [];
    let fname = "nanded-atlas-sample.csv";

    if (specimenTab === "facilities") {
      header = ["id", "name", "category", "taluka", "village", "coord_status", "lat", "lon", "beds_reported"];
      rows = specimenFacilities.map((f) => [
        f.id,
        f.name,
        f.category,
        f.spatial_taluka,
        f.village_name,
        f.coord_status,
        f.lat,
        f.lon,
        f.beds_reported,
      ]);
      fname = "nanded-facilities-specimen.csv";
    } else if (specimenTab === "events") {
      header = ["record_id", "year", "week", "disease", "village", "taluka", "cases", "deaths", "samples_tested", "samples_positive", "matched_lgd"];
      rows = curatedDiseaseEvents.map((e) => [
        e.record_id,
        e.reporting.year,
        e.reporting.bulletin_week,
        e.disease.name,
        e.locality.village_as_reported,
        e.locality.taluka_as_reported,
        e.counts.reported_cases,
        e.counts.reported_deaths,
        e.counts.laboratory_samples_tested,
        e.counts.laboratory_samples_positive,
        e.locality.matched_village_lgd_code ?? "",
      ]);
      fname = "nanded-idsp-2025-2026.csv";
    } else {
      header = ["num", "indicator", "nanded_nfhs4", "nanded_nfhs5", "maharashtra_nfhs5", "india_nfhs5", "unit"];
      rows = NFHS_INDICATORS.map((i) => [
        i.num,
        i.label,
        i.nanded_nfhs4,
        i.nanded_nfhs5,
        i.mh_nfhs5_total,
        i.india_nfhs5_total ?? "",
        i.unit,
      ]);
      fname = "nanded-nfhs5-104-indicators.csv";
    }

    const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fname;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Complete 16-Taluka Register (exact live sums!)
  const talukaRows = useMemo(() => {
    const joinedByTaluka = new Map<string, number>();
    for (const ev of curatedDiseaseEvents) {
      if (!ev.locality.matched_village_lgd_code) continue;
      const t = ev.locality.taluka_as_reported.toLowerCase();
      joinedByTaluka.set(t, (joinedByTaluka.get(t) ?? 0) + 1);
    }

    const list = NANDED_TALUKA_FEATURES.map((f) => {
      const p = f.properties;
      const facs = getFacilitiesForTaluka(p.subdistrict_lgd_code);
      const major = facs.filter((r) => r.category !== "subcentre").length;
      const awc = getAnganwadisForTaluka(p.subdistrict_lgd_code)?.anganwadi_count ?? 0;
      const villages = getVillagesForTaluka(p.subdistrict_lgd_code).length;
      const pop = getTalukaCensus2011(p.subdistrict_lgd_code)?.total_pop_2011 ?? 0;
      const events = joinedByTaluka.get(p.name_en.toLowerCase()) ?? 0;
      return {
        code: p.subdistrict_lgd_code,
        nameEn: p.name_en,
        nameMr: p.name_mr,
        facilities: facs.length,
        major,
        anganwadis: awc,
        villages,
        pop,
        events,
      };
    });

    const dir = sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === "name") return a.nameEn.localeCompare(b.nameEn) * dir;
      return (a[sortKey] - b[sortKey]) * dir || a.nameEn.localeCompare(b.nameEn);
    });
  }, [sortKey, sortDir]);

  const maxFac = useMemo(() => Math.max(...talukaRows.map((r) => r.facilities)), [talukaRows]);
  const joinedEventCount = useMemo(
    () => curatedDiseaseEvents.filter((e) => Boolean(e.locality.matched_village_lgd_code)).length,
    []
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  };

  const atlasLinks: { route: AppRoute; en: string; mr: string; meta: string }[] = [
    { route: "map", en: "Interactive Map", mr: "नकाशा", meta: "16 talukas · 1,588 villages" },
    { route: "indicators", en: "Health Indicators", mr: "आरोग्य निर्देशक", meta: "104 NFHS-5 vs MH & India" },
    { route: "facilities", en: "Infrastructure", mr: "आरोग्य सुविधा", meta: `${FACILITIES_DOC.mapped_count} mapped facilities` },
    { route: "diseases", en: "Disease & IDSP", mr: "रोग व निगराणी", meta: `${curatedDiseaseEvents.length} bulletins (2010–26)` },
    { route: "nutrition", en: "Anganwadi & Nutrition", mr: "अंगणवाडी व पोषण", meta: `${ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")} centres` },
    { route: "education", en: "Medical Education", mr: "वैद्यकीय शिक्षण", meta: "GMC, Ayurved, Dental & more" },
    { route: "case-studies", en: "Flagship Case Study", mr: "केस स्टडी", meta: "7 interactive chapters" },
    { route: "resources", en: "Sources Library", mr: "स्रोत लायब्ररी", meta: `${SOURCE_COUNT} catalogued docs` },
    { route: "about", en: "Methodology", mr: "कार्यपद्धती", meta: "Rules, conflicts & limits" },
  ];

  const islapurEvent = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2026/6/191");

  return (
    <div className="nh-home">
      {/* =================================================================
          1. HERO: Split Editorial Headline + Monumental Odometer +
             Real-Coordinate Point-Cloud Map of Nanded District
         ================================================================= */}
      <section className="nh-hero" aria-labelledby="nh-title">
        <div className="nh-hero-text">
          <p className="nh-kicker">
            <span className="nh-deva">नांदेड आरोग्य नकाशा</span>
            <span>· NANDED HEALTH ATLAS</span>
          </p>

          <h1 id="nh-title">
            {lang === "en"
              ? "Every clinic, village, and health bulletin in Nanded — audited and readable."
              : "नांदेडमधील प्रत्येक गाव, आरोग्य केंद्र व अहवाल — पडताळून आणि सोप्या भाषेत."}
          </h1>

          <p className="nh-hero-line">
            {lang === "en"
              ? `Public records from ${SOURCE_COUNT} government sources joined onto 16 talukas and ${NANDED_VILLAGES.length.toLocaleString("en-IN")} revenue villages. Zero invented points. Zero patient data.`
              : `${SOURCE_COUNT} शासकीय स्रोतांमधील माहिती १६ तालुके आणि ${NANDED_VILLAGES.length.toLocaleString("en-IN")} महसूल गावांवर जोडलेली. कोणतेही बनावट बिंदू नाहीत.`}
          </p>

          {/* Monumental Tabular Odometer (exact count immediately; click to replay!) */}
          <button
            type="button"
            className="nh-odo"
            onClick={replayOdometer}
            title={lang === "en" ? "Click to replay count" : "पुन्हा मोजा"}
            aria-label={`${totalPublished.toLocaleString("en-IN")} published public health records`}
          >
            <span>{displayTotal.toLocaleString("en-IN")}</span>
          </button>
          <p className="nh-odo-cap">
            {lang === "en"
              ? "verified public-health records published"
              : "प्रमाणित सार्वजनिक आरोग्य नोंदी प्रकाशित"}
            <button type="button" className="nh-odo-mini-btn" onClick={replayOdometer} aria-label="Replay count animation">
              <RotateCcw size={11} />
            </button>
          </p>
          <p className="nh-odo-sub">
            {NANDED_VILLAGES.length.toLocaleString("en-IN")} villages ·{" "}
            {FACILITIES_DOC.mapped_count} facilities ·{" "}
            {ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")} Anganwadis
            <br />
            {NFHS_DOC.indicator_count} NFHS-5 indicators · {mappedColleges} colleges ·{" "}
            {curatedDiseaseEvents.length} IDSP bulletins
          </p>

          {/* Segmented Audit Bar (exact 100% fill immediately, zero blank tail) */}
          <div className="nh-prog" role="img" aria-label="Facility spatial verification breakdown">
            <i className="p-multi" style={{ width: `${(multiVerified / auditedTotal) * 100}%` }} />
            <i className="p-single" style={{ width: `${(singleVerified / auditedTotal) * 100}%` }} />
            <i className="p-quar" style={{ width: `${(quarantined / auditedTotal) * 100}%` }} />
          </div>
          <dl className="nh-progkey">
            <div>
              <dt><span className="nh-sw multi" />{lang === "en" ? "Multi-source verified" : "दुहेरी पडताळणी"}</dt>
              <dd>{multiVerified}</dd>
            </div>
            <div>
              <dt><span className="nh-sw single" />{lang === "en" ? "Single-source verified" : "एकेरी पडताळणी"}</dt>
              <dd>{singleVerified}</dd>
            </div>
            <div>
              <dt><span className="nh-sw quar" />{lang === "en" ? "Quarantined (not guessed)" : "राखून ठेवलेले"}</dt>
              <dd>{quarantined}</dd>
            </div>
          </dl>

          {/* Crisp Search + Primary CTAs */}
          <div className="nh-hero-search">
            <div className="nh-search-field">
              <Search size={16} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  lang === "en"
                    ? "Find a village, taluka, PHC, hospital or blood bank…"
                    : "गाव, तालुका, PHC, रुग्णालय शोधा…"
                }
                aria-label="Search Nanded Health Atlas"
              />
            </div>
            {hasSearch && (
              <div className="nh-search-drop" role="region" aria-label="Search results">
                {facHits.length === 0 && vilHits.length === 0 && talHits.length === 0 ? (
                  <p className="nh-search-empty">
                    {lang === "en" ? "No matching village, taluka, or facility." : "जुळणारे नाव आढळले नाही."}
                  </p>
                ) : (
                  <>
                    {facHits.map((f) => (
                      <button key={f.id} type="button" onClick={() => navigateTo("map", { facility: f.id })}>
                        <FacilityIcon category={f.category} size={15} />
                        <span>
                          <b>{f.name}</b>
                          <small>{CATEGORY_LABELS[f.category][lang]} · {f.spatial_taluka ?? f.reported_taluka}</small>
                        </span>
                        <ArrowRight size={13} />
                      </button>
                    ))}
                    {vilHits.map((v) => (
                      <button key={v.vil_lgd} type="button" onClick={() => navigateTo("map", { village: v.vil_lgd })}>
                        <span className="nh-tag">VIL</span>
                        <span>
                          <b>{v.name}</b>
                          <small>{v.taluka} · LGD {v.vil_lgd}</small>
                        </span>
                        <ArrowRight size={13} />
                      </button>
                    ))}
                    {talHits.map(({ feature }) => (
                      <button
                        key={feature.properties.subdistrict_lgd_code}
                        type="button"
                        onClick={() => navigateTo("map", { taluka: feature.properties.name_en })}
                      >
                        <span className="nh-tag">TQ</span>
                        <span>
                          <b>{lang === "en" ? feature.properties.name_en : feature.properties.name_mr}</b>
                          <small>LGD {feature.properties.subdistrict_lgd_code}</small>
                        </span>
                        <ArrowRight size={13} />
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="nh-cta">
            <button type="button" className="nh-btn solid" onClick={() => navigateTo("map")}>
              <MapIcon size={15} />
              {lang === "en" ? "Explore interactive map" : "नकाशा उघडा"}
            </button>
            <button type="button" className="nh-btn" onClick={() => navigateTo("case-studies")}>
              {lang === "en" ? "Read project case study" : "केस स्टडी वाचा"}
              <ArrowRight size={14} />
            </button>
          </div>

          <p className="nh-dateline">
            <span>{FACILITIES_DOC.cross_repaired_count} broken pins repaired</span>
            <span>·</span>
            <span>{curatedDiseaseEvents.length} IDSP PDFs read (2010–26)</span>
            <span>·</span>
            <span>{awcGeo ? "4,121 Anganwadi points live" : "streaming 4,121 Anganwadis…"}</span>
          </p>
        </div>

        <div className="nh-hero-map-plate">
          <div className="nh-plate-head">
            <span>FIG. 01 · NANDED DISTRICT · WGS84</span>
            <span>
              {awcGeo
                ? `${(FACILITIES_DOC.mapped_count + ANGANWADI_DOC.verified_in_nanded_talukas).toLocaleString("en-IN")} POINTS LIVE`
                : `${FACILITIES_DOC.mapped_count} FACILITIES`}
            </span>
          </div>
          <div className="nh-hero-map">
            <DistrictPointCloud
              mode="hero"
              theme={theme}
              lang={lang}
              anganwadis={awcGeo}
              onSelectTaluka={(name) => navigateTo("map", { taluka: name })}
              onSelectFacility={(id) => navigateTo("map", { facility: id })}
            />
          </div>
          <div className="nh-plate-foot">
            <div className="nh-hero-key" aria-hidden="true">
              <span><i style={{ background: "#a82a1e" }} />Hospitals</span>
              <span><i style={{ background: "#135f62" }} />SDH / RH</span>
              <span><i style={{ background: "#16593a" }} />PHC / Urban</span>
              <span><i style={{ background: "#2f6e50" }} />Sub-Centres</span>
              <span><i style={{ background: "#c47218" }} />4,121 Anganwadis</span>
            </div>
            <span className="nh-plate-hint">Hover / click to explore</span>
          </div>
        </div>
      </section>

      {/* =================================================================
          2. START HERE: Scroll-Spy Anatomy of One Public-Health Record
             (Sticky Archival Dossier that highlights & stamps as you read)
         ================================================================= */}
      <section className="nh-civics" aria-label="How every record is checked">
        <div className="nh-lines">
          {[
            lang === "en"
              ? "Every figure on this atlas starts inside a raw government PDF, directory, or table."
              : "या नकाशावरील प्रत्येक आकडा मूळ शासकीय PDF किंवा तक्त्यातून येतो.",
            lang === "en"
              ? "We match each village strictly inside its taluka — keeping same-name villages apart and missing polygons unmapped."
              : "प्रत्येक गाव फक्त त्याच्याच तालुक्यात जुळवले जाते — सारख्या नावाची गावे स्वतंत्र राहतात.",
            lang === "en"
              ? "Positive lab samples are never added to case counts. In Islapur, 13 positive sera exceeded 12 reported cases."
              : "सकारात्मक प्रयोगशाळा नमुने कधीही रुग्णसंख्येत मिळवले जात नाहीत.",
            lang === "en"
              ? "When a government pin lands in the wrong district, we repair it with proof — or quarantine it. Never guess."
              : "चुकीचे स्थान पुराव्यासह दुरुस्त केले जाते — किंवा राखून ठेवले जाते. अंदाज लावला जात नाही.",
          ].map((line, i) => (
            <div
              key={i}
              data-step={i}
              ref={(el) => {
                civRefs.current[i] = el;
              }}
              className={civStep === i ? "nh-ln on" : "nh-ln"}
              onClick={() => setCivStep(i)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setCivStep(i)}
            >
              <p>
                {i === 0 && line}
                {i === 1 && (
                  <>
                    We match each village strictly inside its taluka —{" "}
                    <mark className="m-pine">keeping same-name villages apart</mark> and missing polygons unmapped.
                  </>
                )}
                {i === 2 && (
                  <>
                    Positive lab samples are{" "}
                    <mark className="m-clay">never added to case counts</mark>. In Islapur, 13 positive sera exceeded 12 reported cases.
                  </>
                )}
                {i === 3 && (
                  <>
                    When a government pin lands in the wrong district, we{" "}
                    <mark className="m-amber">repair it with proof — or quarantine it</mark>. Never guess.
                  </>
                )}
              </p>
            </div>
          ))}
        </div>

        <div className="nh-boxcol">
          <div className={`nh-dossier ${civStep >= 2 ? "stamped" : ""} ${civStep >= 3 ? "audited" : ""}`}>
            <span className="nh-sr">SPECIMEN · {islapurEvent?.record_id ?? "MH/NAN/2026/6/191"}</span>
            <span className="nh-epic">IDSP W06 · 2026</span>

            <div className="nh-d-body">
              <div className="nh-d-row">
                <small>DISEASE</small>
                <b>Hepatitis A (under surveillance)</b>
              </div>
              <div className={`nh-d-row ${civStep >= 1 ? "hl-pine" : ""}`}>
                <small>LOCALITY · LGD JOIN</small>
                <b>Islapur · Kinwat (4096) · LGD 544338</b>
              </div>
              <div className="nh-d-row">
                <small>BULLETIN CASES / DEATHS</small>
                <b>12 reported cases · 0 deaths</b>
              </div>
              <div className={`nh-d-row ${civStep >= 2 ? "hl-clay" : ""}`}>
                <small>GMC NANDED LAB (IGM ELISA)</small>
                <b>13 positive of 20 serum samples</b>
              </div>
              <div className="nh-d-row">
                <small>SOURCE LOCATOR</small>
                <b>idsp.mohfw.gov.in · PDF pp. 15–16</b>
              </div>
            </div>

            <div className="nh-stamp-box" aria-hidden="true">≠ CASES</div>
            <div className="nh-audit-seal" aria-hidden="true">OK</div>
          </div>

          <p className="nh-boxnote">
            {civStep === 0 && "Raw bulletin table rows mix clinical cases, lab samples, water tests, and village spellings."}
            {civStep === 1 && "Exact join: Islapur → LGD 544338 inside Kinwat (4096). Unresolved names stay unmapped."}
            {civStep === 2 && "13 positive sera > 12 reported cases — proof that lab positivity must never be summed with cases."}
            {civStep === 3 && `${FACILITIES_DOC.cross_repaired_count} broken pins repaired with proof; ${quarantined} uncertain facility rows held off the map.`}
          </p>
          <div className="nh-step-dots" role="group" aria-label="Inspect record check steps">
            {["01 Raw", "02 Join", "03 ≠ Cases", "04 Audit"].map((lbl, idx) => (
              <button
                key={lbl}
                type="button"
                className={civStep === idx ? "active" : ""}
                onClick={() => setCivStep(idx)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          3. FOUR-MAP STICKY STORY: Real Boundaries → Care Footprint →
             Repair Arcs → Village-Joined Outbreaks
         ================================================================= */}
      <div className="nh-why">
        <p className="nh-eyebrow-mono">{lang === "en" ? "SCROLL TO EXPLORE · REAL WGS84 GEOMETRY" : "स्क्रोल करा · मूळ WGS84 नकाशा"}</p>
        <h2 className="nh-big">
          {lang === "en" ? "Nanded district in four verified maps" : "चार प्रमाणित नकाशांमध्ये नांदेड जिल्हा"}
        </h2>
        <p className="nh-lede">
          {lang === "en"
            ? "Every polygon, dot, repair arc, and outbreak ring below is drawn directly from our curated datasets — no decorative stock graphics."
            : "खालील प्रत्येक सीमा, बिंदू आणि दुरुस्ती रेषा थेट पडताळलेल्या डेटामधून काढली आहे."}
        </p>
      </div>

      <section className="nh-story" aria-label="Nanded district in four maps">
        <div className="nh-steps">
          {[
            {
              k: "STEP 01 · ADMINISTRATIVE HIERARCHY",
              h: "One urban hub, 15 rural talukas",
              p: "Census 2011 counted 3,361,292 residents across 16 LGD talukas (4095–4110). Nanded taluka alone holds 63.7% of the district's urban population — shaded in terracotta.",
              fig: "10,532 sq km · 1,588 LGD revenue villages",
            },
            {
              k: "STEP 02 · FULL CARE FOOTPRINT",
              h: `${(FACILITIES_DOC.mapped_count + ANGANWADI_DOC.verified_in_nanded_talukas).toLocaleString("en-IN")} real points on one canvas`,
              p: `${FACILITIES_DOC.mapped_count} healthcare facilities (hospitals, PHCs, Sub-Centres, Urban Centres, blood banks) layered over ${ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")} verified ICDS Anganwadi nutrition centres.`,
              fig: "48 out-of-district Anganwadi geocodes excluded",
            },
            {
              k: "STEP 03 · SPATIAL FORENSICS",
              h: `${FACILITIES_DOC.cross_repaired_count} broken pins pulled back home`,
              p: "Raw NIN 2025 coordinates placed PHC Moghali in Hingoli and RH Umari inside Hadgaon. Dashed vectors show verified cross-repairs using Bharatmaps, LivingAtlas, and OpenStreetMap.",
              fig: `${quarantined} remaining uncertain pins stay quarantined`,
            },
            {
              k: "STEP 04 · DISEASE SURVEILLANCE",
              h: `${joinedEventCount} village-joined IDSP bulletins (2010–26)`,
              p: "Proportional rings mark reported episode counts across 12 talukas — from Digras Kh. (250) and Shimpala (121) to Harbal P.K. (15) and Elegaon (10). Unresolved records stay unmapped.",
              fig: "Episodes ≠ annual incidence · lab positives kept separate",
              link: { label: `Inspect all ${curatedDiseaseEvents.length} IDSP records →`, route: "diseases" as AppRoute },
            },
          ].map((s, idx) => (
            <div
              key={s.k}
              data-story={idx}
              ref={(el) => {
                storyRefs.current[idx] = el;
              }}
              className="nh-step"
            >
              <article
                className={storyStep === idx ? "nh-card active" : "nh-card"}
                onClick={() => setStoryStep(idx as 0 | 1 | 2 | 3)}
              >
                <span className="nh-card-k">{s.k}</span>
                <h3>{s.h}</h3>
                <p>{s.p}</p>
                <div className="nh-card-fig">{s.fig}</div>
                {s.link && (
                  <button
                    type="button"
                    className="nh-card-link"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigateTo(s.link.route);
                    }}
                  >
                    {s.link.label}
                  </button>
                )}
              </article>
            </div>
          ))}
        </div>

        <div className="nh-stage">
          <DistrictPointCloud
            mode="story"
            step={storyStep}
            theme={theme}
            lang={lang}
            anganwadis={awcGeo}
          />
          <div className="nh-stage-label">
            {storyStep === 0 && "01 / 04 · 16 talukas · 1,588 villages"}
            {storyStep === 1 && `02 / 04 · ${(FACILITIES_DOC.mapped_count + ANGANWADI_DOC.verified_in_nanded_talukas).toLocaleString("en-IN")} mapped care points`}
            {storyStep === 2 && `03 / 04 · ${FACILITIES_DOC.cross_repaired_count} repair vectors`}
            {storyStep === 3 && `04 / 04 · ${joinedEventCount} village-joined IDSP bulletins`}
          </div>
          <div className="nh-stage-key" aria-hidden="true">
            {storyStep === 0 && (
              <>
                <span><i style={{ background: "#b44527" }} />Nanded urban hub</span>
                <span><i style={{ background: "rgba(27,77,56,0.35)" }} />15 rural talukas</span>
              </>
            )}
            {storyStep === 1 && (
              <>
                <span><i style={{ background: "#a82a1e" }} />Hospitals</span>
                <span><i style={{ background: "#135f62" }} />SDH / RH</span>
                <span><i style={{ background: "#16593a" }} />PHC / Urban</span>
                <span><i style={{ background: "#2f6e50" }} />Sub-Centres</span>
                <span><i style={{ background: "#c47218" }} />Anganwadis</span>
              </>
            )}
            {storyStep === 2 && (
              <>
                <span><i style={{ background: "#b44527" }} />Faulty raw NIN pin</span>
                <span><i style={{ background: "#16593a" }} />Verified campus</span>
              </>
            )}
            {storyStep === 3 && (
              <>
                <span><i style={{ background: "#a82a1e" }} />Ring size = reported cases (2025–26)</span>
              </>
            )}
          </div>
          <div className="nh-stage-timeline" role="group" aria-label="Switch district map layer">
            {(["Boundaries", "Care Points", "Repairs", "Bulletins"] as const).map((lbl, idx) => (
              <button
                key={lbl}
                type="button"
                className={storyStep === idx ? "on" : ""}
                onClick={() => setStoryStep(idx as 0 | 1 | 2 | 3)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* =================================================================
          4. LOOK INSIDE THE DATA: Specimen Table + Real CSV Download
         ================================================================= */}
      <section className="nh-part">
        <p className="nh-eyebrow-mono">SPECIMEN LEDGER · REAL CURATED ROWS</p>
        <h2 className="nh-big">
          {lang === "en" ? "Inspect the actual data behind the map" : "नकाशामागील प्रत्यक्ष नोंदी पहा"}
        </h2>
        <p className="nh-lede">
          {lang === "en"
            ? "Switch datasets below to inspect live curated rows, exact source tags, and honest null cells (blank means unreported — never zero). Download any extract directly as CSV."
            : "खालील टॅब बदलून प्रत्यक्ष नोंदी पहा आणि CSV स्वरूपात डाउनलोड करा."}
        </p>

        <div className="nh-sbox">
          <div className="nh-sbox-hd">
            <div>
              <b>
                {specimenTab === "facilities" && "nanded-facilities-map.json"}
                {specimenTab === "events" && "data/curated/disease-events/*.json"}
                {specimenTab === "nfhs" && "nfhs5-nanded.json"}
              </b>
              <span>
                {specimenTab === "facilities" && `Showing 5 of ${FACILITIES_DOC.mapped_count} verified sites`}
                {specimenTab === "events" && `Showing 6 of ${curatedDiseaseEvents.length} verified IDSP records`}
                {specimenTab === "nfhs" && `Showing 6 of ${NFHS_DOC.indicator_count} indicators (with MH & India)`}
              </span>
            </div>
            <div className="nh-seg" role="group" aria-label="Specimen dataset">
              <button type="button" aria-pressed={specimenTab === "facilities"} onClick={() => setSpecimenTab("facilities")}>
                Facilities ({FACILITIES_DOC.mapped_count})
              </button>
              <button type="button" aria-pressed={specimenTab === "events"} onClick={() => setSpecimenTab("events")}>
                IDSP ({curatedDiseaseEvents.length})
              </button>
              <button type="button" aria-pressed={specimenTab === "nfhs"} onClick={() => setSpecimenTab("nfhs")}>
                NFHS-5 ({NFHS_DOC.indicator_count})
              </button>
            </div>
          </div>

          <div className="nh-scrollx">
            {specimenTab === "facilities" && (
              <table className="nh-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Facility</th>
                    <th>Taluka</th>
                    <th>Verification</th>
                    <th className="num">Beds</th>
                  </tr>
                </thead>
                <tbody>
                  {specimenFacilities.map((f) => (
                    <tr key={f.id} onClick={() => navigateTo("map", { facility: f.id })}>
                      <td><code>{f.id}</code></td>
                      <td><b>{f.name}</b><small>{f.village_name ?? "—"}</small></td>
                      <td>{f.spatial_taluka}</td>
                      <td>{f.coord_status.replace(/_/g, " ")}</td>
                      <td className="num">
                        {f.beds_reported !== null ? f.beds_reported : <span className="nh-null">not reported</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {specimenTab === "events" && (
              <table className="nh-table">
                <thead>
                  <tr>
                    <th>Event ID</th>
                    <th>Disease · Village</th>
                    <th>Taluka</th>
                    <th className="num">Cases</th>
                    <th className="num">Lab Pos / Tested</th>
                    <th>LGD</th>
                  </tr>
                </thead>
                <tbody>
                  {curatedDiseaseEvents.slice(0, 6).map((e) => (
                    <tr key={e.record_id} onClick={() => navigateTo("diseases")}>
                      <td><code>{e.record_id}</code></td>
                      <td><b>{e.disease.name}</b><small>{e.locality.village_as_reported}</small></td>
                      <td>{e.locality.taluka_as_reported}</td>
                      <td className="num">{e.counts.reported_cases}</td>
                      <td className="num">
                        {e.counts.laboratory_samples_tested !== null ? (
                          <span
                            className={
                              e.counts.laboratory_samples_positive !== null &&
                              e.counts.laboratory_samples_positive > e.counts.reported_cases
                                ? "nh-lab-flag"
                                : ""
                            }
                          >
                            {e.counts.laboratory_samples_positive ?? "—"} / {e.counts.laboratory_samples_tested}
                          </span>
                        ) : (
                          <span className="nh-null">not reported</span>
                        )}
                      </td>
                      <td>{e.locality.matched_village_lgd_code ?? "unmapped"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {specimenTab === "nfhs" && (
              <table className="nh-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Indicator (2019–21)</th>
                    <th className="num">NFHS-4</th>
                    <th className="num">Nanded</th>
                    <th className="num">MH</th>
                    <th className="num">India</th>
                  </tr>
                </thead>
                <tbody>
                  {specimenNfhs.map((i) => (
                    <tr key={i.num} onClick={() => navigateTo("indicators")}>
                      <td><code>{i.num}</code></td>
                      <td><b>{i.label}</b></td>
                      <td className="num">{i.nanded_nfhs4 ?? "—"}%</td>
                      <td className="num"><b>{i.nanded_nfhs5 ?? "—"}%</b></td>
                      <td className="num">{i.mh_nfhs5_total ?? "—"}%</td>
                      <td className="num">{i.india_nfhs5_total ?? "—"}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="nh-sbox-ft">
            <p>
              <ShieldCheck size={14} /> Zero patient-level data. Missing or unreported values stay explicit nulls.
            </p>
            <button type="button" className="nh-btn solid" onClick={downloadSampleCsv}>
              <Download size={14} /> Download CSV
            </button>
          </div>
        </div>
      </section>

      {/* =================================================================
          5. COMPLETE 16-TALUKA REGISTER (ECI-style sortable matrix)
         ================================================================= */}
      <section className="nh-part">
        <p className="nh-eyebrow-mono">DISTRICT REGISTER · ALL 16 SUBDISTRICTS (LGD 4095–4110)</p>
        <h2 className="nh-big">
          {lang === "en" ? "Every taluka, side by side" : "सर्व १६ तालुके एका तक्त्यात"}
        </h2>
        <p className="nh-lede">
          {lang === "en"
            ? "Click any column header to sort, or click any taluka row to open its villages, facilities, and Anganwadis on the live map."
            : "क्रम बदलण्यासाठी स्तंभावर क्लिक करा किंवा थेट नकाशावर उघडण्यासाठी तालुक्यावर क्लिक करा."}
        </p>

        <div className="nh-reg-kpis">
          <div><strong>16</strong><span>Talukas</span></div>
          <div><strong>{NANDED_VILLAGES.length.toLocaleString("en-IN")}</strong><span>LGD Villages</span></div>
          <div><strong>{FACILITIES_DOC.mapped_count}</strong><span>Facilities</span></div>
          <div><strong>{ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")}</strong><span>Anganwadis</span></div>
          <div><strong>{CENSUS_2011_DOC.district_total.toLocaleString("en-IN")}</strong><span>2011 Pop.</span></div>
        </div>

        <div className="nh-scrollx nh-reg-frame">
          <table className="nh-reg">
            <thead>
              <tr>
                <th className="n">#</th>
                <th>
                  <button type="button" onClick={() => toggleSort("name")}>
                    Taluka <ArrowUpDown size={11} />
                  </button>
                </th>
                <th className="num">
                  <button type="button" onClick={() => toggleSort("facilities")}>
                    Facilities <ArrowUpDown size={11} />
                  </button>
                </th>
                <th className="num hide-sm">PHC / Hosp.</th>
                <th className="num">
                  <button type="button" onClick={() => toggleSort("anganwadis")}>
                    Anganwadis <ArrowUpDown size={11} />
                  </button>
                </th>
                <th className="num hide-sm">
                  <button type="button" onClick={() => toggleSort("villages")}>
                    Villages <ArrowUpDown size={11} />
                  </button>
                </th>
                <th className="num hide-sm">
                  <button type="button" onClick={() => toggleSort("pop")}>
                    2011 Pop. <ArrowUpDown size={11} />
                  </button>
                </th>
                <th className="num">
                  <button type="button" onClick={() => toggleSort("events")}>
                    IDSP <ArrowUpDown size={11} />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {talukaRows.map((r, i) => (
                <tr key={r.code} onClick={() => navigateTo("map", { taluka: r.nameEn })}>
                  <td className="n">{i + 1}</td>
                  <td>
                    <span className="nh-tnm">{r.nameEn}</span>
                    <span className="nh-tmr">{r.nameMr} · {r.code}</span>
                  </td>
                  <td className="num">
                    <div className="nh-cell-bar">
                      <b>{r.facilities}</b>
                      <span><i style={{ width: `${(r.facilities / maxFac) * 100}%` }} /></span>
                    </div>
                  </td>
                  <td className="num hide-sm">{r.major}</td>
                  <td className="num">{r.anganwadis.toLocaleString("en-IN")}</td>
                  <td className="num hide-sm">{r.villages}</td>
                  <td className="num hide-sm">{r.pop.toLocaleString("en-IN")}</td>
                  <td className="num">
                    {r.events > 0 ? <span className="nh-ev-pill">{r.events}</span> : <span className="nh-dim">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="n">—</td>
                <td><b>Nanded District Total (16 talukas)</b></td>
                <td className="num"><b>{FACILITIES_DOC.mapped_count}</b></td>
                <td className="num hide-sm"><b>{talukaRows.reduce((a, r) => a + r.major, 0)}</b></td>
                <td className="num"><b>{ANGANWADI_DOC.verified_in_nanded_talukas.toLocaleString("en-IN")}</b></td>
                <td className="num hide-sm"><b>{NANDED_VILLAGES.length.toLocaleString("en-IN")}</b></td>
                <td className="num hide-sm"><b>{CENSUS_2011_DOC.district_total.toLocaleString("en-IN")}</b></td>
                <td className="num"><b>{joinedEventCount} joined*</b></td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="nh-fine">
          * {curatedDiseaseEvents.length - joinedEventCount} of the {curatedDiseaseEvents.length} verified IDSP bulletins have no LGD village polygon (Amarabad Tanda <code>544651</code>, Chainapur Tanda, Amraabad Deglur, and Rahati homonym). Census 2011 totals are historical denominators.
        </p>
      </section>

      {/* =================================================================
          6. SPLIT METHODOLOGY + FULL ATLAS DIRECTORY
         ================================================================= */}
      <section className="nh-part nh-split">
        <div className="nh-side">
          <p className="nh-eyebrow-mono">METHOD &amp; OPEN NAVIGATION</p>
          <h2 className="nh-big">
            {lang === "en" ? "Built to be checked, not just admired" : "केवळ पाहण्यासाठी नाही, पडताळणीसाठी"}
          </h2>
          <p className="nh-lede">
            {lang === "en"
              ? "Every layer keeps its original year, publisher, caveats, and open conflicts visible."
              : "प्रत्येक थराचा मूळ स्रोत, वर्ष आणि मर्यादा स्पष्ट ठेवल्या आहेत."}
          </p>
        </div>

        <div>
          <div className="nh-mth">
            <p>
              <b>Provenance over polish.</b> Missing beds remain blank rather than zero. Conflicting hospital disclosures (~750 vs ~1,080 GMC Nanded beds) stay documented side by side. District survey estimates (NFHS-5) are never distributed onto villages.
            </p>
            <p>
              <b>Keyless, open-source cartography.</b> Interactive maps use OpenFreeMap vector styles with Esri Light/Dark Gray fallback — zero watermarked tiles and zero exposed API keys.
            </p>
            <p>
              <b>Honest open queue.</b> Primary IIPS NFHS-5 PDF spot-checks, ~768 older IDSP bulletins, monthly HMIS OPD/IPD tables, {quarantined} quarantined facility pins, and Marathi press archives remain explicitly queued.
            </p>
          </div>

          <div className="nh-dir-grid">
            {atlasLinks.map((item) => (
              <button key={item.route} type="button" className="nh-dir-link" onClick={() => navigateTo(item.route)}>
                <div>
                  <strong>{lang === "en" ? item.en : item.mr}</strong>
                  <span>{item.meta}</span>
                </div>
                <ArrowUpRight size={15} />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
