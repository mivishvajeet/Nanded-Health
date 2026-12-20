import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { curatedDiseaseEvents } from "../lib/curatedData";
import { FACILITIES_DOC, getFacilityById } from "../lib/facilities";
import { NANDED_TALUKA_FEATURES } from "../lib/geography";
import { navigateTo } from "../lib/router";
import type { BoundaryGeometry, Lang } from "../types/atlas";

interface CaseStudiesPageProps {
  lang: Lang;
}

type StudyId = "elegaon" | "coordinates";

const VB_W = 460;
const VB_H = 440;
const MIN_LON = 76.92;
const MAX_LON = 78.42;
const MIN_LAT = 18.23;
const MAX_LAT = 19.97;
const COS_LAT = Math.cos((19.1 * Math.PI) / 180);

function project(lon: number, lat: number): [number, number] {
  const spanX = (MAX_LON - MIN_LON) * COS_LAT;
  const spanY = MAX_LAT - MIN_LAT;
  const scale = Math.min((VB_W - 40) / spanX, (VB_H - 40) / spanY);
  const offX = (VB_W - spanX * scale) / 2;
  const offY = (VB_H - spanY * scale) / 2;
  return [
    Math.round((offX + (lon - MIN_LON) * COS_LAT * scale) * 10) / 10,
    Math.round((offY + (MAX_LAT - lat) * scale) * 10) / 10,
  ];
}

function geomToPath(geom: BoundaryGeometry): string {
  const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  const parts: string[] = [];
  for (const poly of polys) {
    for (const ring of poly) {
      ring.forEach(([lon, lat], idx) => {
        const [x, y] = project(lon, lat);
        parts.push(`${idx === 0 ? "M" : "L"}${x},${y}`);
      });
      parts.push("Z");
    }
  }
  return parts.join(" ");
}

const HOMONYMS = [
  { lgd: "544664", name: "Elegaon (Ardhapur)", lon: 77.386, lat: 19.245, status: "excluded", note: "Different taluka (Ardhapur 4099); does not match bulletin's Bhokar GP." },
  { lgd: "544967", name: "Elegaon (Dharmabad)", lon: 77.905, lat: 18.882, status: "excluded", note: "Different taluka (Dharmabad 4104); excluded after GP check." },
  { lgd: "544884", name: "Ilegaon Patti Bhokar", lon: 77.7127, lat: 19.1095, status: "match", note: "Exact match: Bhokar 4102, Survey of India alias 'Elegaon', GP ELEGAON (P.B.), adjacent to Moghali (544885)." },
] as const;

const ELEGAON_TIMELINE = [
  { date: "Aug 2025 (start)", title: "Cases reported in bulletin", detail: "IDSP Week 33 records onset of suspected fever/joint-pain cases in village Elegaon under Sub-Centre / PHC Moghali, Bhokar taluka." },
  { date: "Aug 2025 (lab)", title: "6 serum samples tested", detail: "Samples sent for Chikungunya IgM ELISA testing. All 6 returned positive. These confirm exposure but are NOT counted as 6 extra patients." },
  { date: "Aug 2025 (response)", title: "Local response documented", detail: "Case management, vector-control activities, and community awareness actions were recorded in the weekly summary." },
  { date: "Dec 2026 (audit)", title: "Village & PHC reconciliation", detail: "Matched to LGD 544884 (Ilegaon Patti Bhokar) and paired with cross-repaired PHC Moghali (NIN-41860, previously misplaced in Hingoli)." },
];

const REPAIRS = ["NIN-41860", "NIN-42443", "NIN-168254", "NIN-94402"] as const;

export function CaseStudiesPage({ lang }: CaseStudiesPageProps) {
  const [study, setStudy] = useState<StudyId>("elegaon");
  const [timelineIdx, setTimelineIdx] = useState(0);
  const [selectedHomonym, setSelectedHomonym] = useState("544884");
  const [coordView, setCoordView] = useState<"before" | "after">("after");

  const ev = curatedDiseaseEvents[0];
  const pdfHref = ev.source_evidence[0] ? `${ev.source_evidence[0].url}#page=25` : "https://idsp.mohfw.gov.in/";

  const talukaPaths = useMemo(
    () =>
      NANDED_TALUKA_FEATURES.map((f) => ({
        code: f.properties.subdistrict_lgd_code,
        name: f.properties.name_en,
        d: geomToPath(f.geometry),
      })),
    []
  );

  const repairRecords = useMemo(
    () =>
      REPAIRS.map((id) => getFacilityById(id)).filter(
        (r): r is NonNullable<typeof r> => Boolean(r && r.nin_orig_coord_flagged)
      ),
    []
  );

  const activeHomonym = HOMONYMS.find((h) => h.lgd === selectedHomonym) ?? HOMONYMS[2];

  return (
    <div className="page-container">
      <div className="page-header">
        <p className="eyebrow">{lang === "en" ? "CASE STUDIES · EVIDENCE-BACKED STORIES" : "केस स्टडी · पुराव्यांवर आधारित कथा"}</p>
        <h1>{lang === "en" ? "Closer looks at Nanded’s public health records" : "नांदेडच्या आरोग्य नोंदींचा सखोल अभ्यास"}</h1>
        <p className="page-lead">
          {lang === "en"
            ? "Each story walks through the situation, location, timeline, evidence, response, limitations, and primary government source. Historical events are never presented as current outbreaks."
            : "प्रत्येक केस स्टडीमध्ये परिस्थिती, ठिकाण, टाइमलाइन, पुरावे, प्रतिसाद, मर्यादा आणि मूळ शासकीय स्रोत दिले आहेत."}
        </p>

        <div className="story-selector" role="tablist">
          <button type="button" role="tab" aria-selected={study === "elegaon"} className={study === "elegaon" ? "active" : ""} onClick={() => setStudy("elegaon")}>
            01 · Elegaon Chikungunya (Week 33, 2025)
          </button>
          <button type="button" role="tab" aria-selected={study === "coordinates"} className={study === "coordinates" ? "active" : ""} onClick={() => setStudy("coordinates")}>
            02 · Repairing 110 Broken Facility Locations
          </button>
        </div>
      </div>

      {study === "elegaon" ? (
        <article className="editorial-story">
          <div className="story-disclaimer">
            {lang === "en"
              ? "Historical surveillance record (August 2025, IDSP Week 33). This is NOT a live or active outbreak notice."
              : "ऐतिहासिक नोंद (ऑगस्ट २०२५, IDSP आठवडा ३३). हा सध्याचा सक्रिय उद्रेक नाही."}
          </div>

          {/* 1. Situation */}
          <section className="cs-block">
            <span className="cs-step-label">1. THE SITUATION</span>
            <h2>Chikungunya event reported in Elegaon, Bhokar taluka</h2>
            <p>
              In Week 33 of 2025, the Integrated Disease Surveillance Programme (IDSP) weekly bulletin documented a localized cluster of 10 Chikungunya cases under event ID <code>{ev.reporting.event_id}</code> in village Elegaon, Bhokar taluka, Nanded district. Six serum samples were tested and returned positive by IgM ELISA, with zero reported deaths.
            </p>
          </section>

          {/* 2. Location (interactive homonym disambiguation) */}
          <section className="cs-block cs-split">
            <div>
              <span className="cs-step-label">2. THE LOCATION</span>
              <h3>Disambiguating three similar village names</h3>
              <p>
                Nanded contains three revenue villages with similar spellings. Click a marker or button below to see why Gram Panchayat records identify <b>Ilegaon Patti Bhokar (LGD 544884)</b> as the documented village.
              </p>
              <div className="homonym-btns">
                {HOMONYMS.map((h) => (
                  <button
                    key={h.lgd}
                    type="button"
                    className={selectedHomonym === h.lgd ? (h.status === "match" ? "hm-btn match active" : "hm-btn active") : "hm-btn"}
                    onClick={() => setSelectedHomonym(h.lgd)}
                  >
                    {h.name}
                  </button>
                ))}
              </div>
              <div className="hm-detail">
                <strong>{activeHomonym.name} · LGD {activeHomonym.lgd}</strong>
                <p>{activeHomonym.note}</p>
                <div className="hm-actions">
                  <button type="button" className="mini-cta" onClick={() => navigateTo("map", { village: "544884" })}>
                    <MapPin size={12} /> Open Elegaon on map
                  </button>
                  <button type="button" className="text-cta" onClick={() => navigateTo("map", { facility: "NIN-41860" })}>
                    Inspect repaired PHC Moghali <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </div>

            <div className="cs-figure">
              <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="cs-map-svg" role="img" aria-label="Nanded talukas showing Elegaon homonym check">
                {talukaPaths.map((tp) => (
                  <path
                    key={tp.code}
                    d={tp.d}
                    fill={tp.code === "4102" ? "var(--accent-soft)" : "var(--cs-muted)"}
                    stroke="var(--cs-stroke)"
                    strokeWidth="1.2"
                  />
                ))}
                {HOMONYMS.map((h) => {
                  const [x, y] = project(h.lon, h.lat);
                  const isSel = selectedHomonym === h.lgd;
                  return (
                    <g key={h.lgd} onClick={() => setSelectedHomonym(h.lgd)} style={{ cursor: "pointer" }}>
                      <circle
                        cx={x}
                        cy={y}
                        r={isSel ? 8.5 : 5.5}
                        fill={h.status === "match" ? "#b64728" : "#6b7068"}
                        stroke="#fff"
                        strokeWidth="2"
                      />
                      <text x={x + 11} y={y + 4} className={isSel ? "cs-map-label strong" : "cs-map-label"}>
                        {h.name.split(" ")[0]} ({h.lgd.slice(-3)})
                      </text>
                    </g>
                  );
                })}
              </svg>
              <figcaption>Click any dot to compare the three LGD village candidates against the Bhokar bulletin record.</figcaption>
            </div>
          </section>

          {/* 3. Interactive Timeline */}
          <section className="cs-block">
            <span className="cs-step-label">3. THE TIMELINE</span>
            <p className="cs-sub">Select a stage to inspect what happened at that point.</p>
            <div className="timeline-steps">
              {ELEGAON_TIMELINE.map((step, i) => (
                <button
                  key={step.date}
                  type="button"
                  className={timelineIdx === i ? "tl-btn active" : "tl-btn"}
                  onClick={() => setTimelineIdx(i)}
                >
                  <span>{step.date}</span>
                  <strong>{step.title}</strong>
                </button>
              ))}
            </div>
            <div className="tl-detail">{ELEGAON_TIMELINE[timelineIdx].detail}</div>
          </section>

          {/* 4 & 5. Evidence + Numbers */}
          <div className="cs-two-col">
            <section className="cs-block">
              <span className="cs-step-label">4. THE EVIDENCE</span>
              <p>
                Primary record: <b>IDSP Weekly Outbreak Bulletin, Week 33, 2025</b> (printed table locator: <code>{ev.source_evidence[0]?.locator}</code>). Naming PHC Moghali as the local reporting/treatment unit and GMC Nanded as the reference testing laboratory aligns directly with Bhokar taluka’s verified administrative boundary.
              </p>
            </section>
            <section className="cs-block">
              <span className="cs-step-label">5. THE NUMBERS</span>
              <div className="cs-nums-grid">
                <div><strong>{ev.counts.reported_cases}</strong><span>Reported cases</span></div>
                <div><strong>{ev.counts.reported_deaths}</strong><span>Deaths</span></div>
                <div><strong>{ev.counts.laboratory_samples_tested}</strong><span>Samples tested</span></div>
                <div><strong>{ev.counts.laboratory_samples_positive}</strong><span>IgM ELISA positive*</span></div>
              </div>
              <small className="cs-sub">*Positive laboratory samples are NOT added on top of the 10 reported cases.</small>
            </section>
          </div>

          {/* 6 & 7. Response + Context */}
          <div className="cs-two-col">
            <section className="cs-block">
              <span className="cs-step-label">6. THE RESPONSE</span>
              <p>
                As summarized in the bulletin, local health teams conducted house-to-house fever surveillance, sample collection for laboratory testing, symptomatic case management, vector-control activities, and community awareness.
              </p>
            </section>
            <section className="cs-block">
              <span className="cs-step-label">7. PUBLIC HEALTH CONTEXT</span>
              <p>
                Accurate village-level disambiguation keeps surveillance maps truthful. Misplacing this event into Ardhapur or Dharmabad — or plotting PHC Moghali at its faulty NIN Hingoli coordinate — would direct attention and resources to the wrong taluka.
              </p>
            </section>
          </div>

          {/* 8. Limitations */}
          <section className="cs-block cs-limits">
            <span className="cs-step-label">8. WHAT IS NOT KNOWN (LIMITATIONS)</span>
            <ul>
              <li>No denominator of households or total residents tested is published in the weekly summary, so an exact community attack rate cannot be calculated.</li>
              <li>This summary does not report post-Week-33 follow-up weeks or confirm whether transmission continued afterward.</li>
              <li>No individual patient data (age/sex line lists) are included or published here.</li>
            </ul>
          </section>

          {/* 9. Sources */}
          <section className="cs-block">
            <span className="cs-step-label">9. SOURCES</span>
            <div className="cs-sources">
              <a href={pdfHref} target="_blank" rel="noreferrer" className="source">
                <span>IDSP Weekly Outbreak Bulletin — Week 33, 2025 ({ev.source_evidence[0]?.locator})</span>
                <ArrowUpRight size={14} />
              </a>
              <button type="button" className="source source-btn" onClick={() => navigateTo("resources")}>
                <span>Full LGD Village Register &amp; NIN/Bharatmaps audit records (Resources Library)</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </section>
        </article>
      ) : (
        /* Case Study 2: Coordinate Repair Detective Story */
        <article className="editorial-story">
          <section className="cs-block cs-split">
            <div>
              <span className="cs-step-label">THE SITUATION &amp; EVIDENCE</span>
              <h2>Why raw government pins hid entire talukas</h2>
              <p>
                When raw <code>NIN 2025</code> health facility points were checked against official LGD taluka boundaries, entire talukas appeared nearly empty — Hadgaon had only 2 valid pins and Bhokar just 1. Several clinics shared placeholder points in Loha or Deglur, and PHC Moghali landed in Hingoli district.
              </p>
              <div className="segmented" role="group" aria-label="Compare before and after repair">
                <button type="button" className={coordView === "before" ? "active" : ""} onClick={() => setCoordView("before")}>
                  Before (faulty NIN pins)
                </button>
                <button type="button" className={coordView === "after" ? "active" : ""} onClick={() => setCoordView("after")}>
                  After (repaired locations)
                </button>
              </div>
              <div className="cs-nums-grid cs-nums-top">
                <div><strong>{FACILITIES_DOC.cross_repaired_count}</strong><span>Pins repaired</span></div>
                <div><strong>{FACILITIES_DOC.cross_verified_count}</strong><span>Cross-verified</span></div>
                <div><strong>{FACILITIES_DOC.flagged_unmapped_count}</strong><span>Still quarantined</span></div>
                <div><strong>18</strong><span>Duplicates removed</span></div>
              </div>
              <button type="button" className="mini-cta" onClick={() => navigateTo("map", { facility: "NIN-41860" })}>
                <MapPin size={12} /> Inspect PHC Moghali arc on live map
              </button>
            </div>

            <div className="cs-figure">
              <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="cs-map-svg" role="img" aria-label="Before and after facility coordinate repair">
                {talukaPaths.map((tp) => (
                  <path key={tp.code} d={tp.d} fill="var(--cs-muted)" stroke="var(--cs-stroke)" strokeWidth="1.1" />
                ))}
                {repairRecords.map((r) => {
                  const [ox, oy] = project(r.nin_orig_coord_flagged![0], r.nin_orig_coord_flagged![1]);
                  const [tx, ty] = project(r.lon, r.lat);
                  const cx = coordView === "before" ? ox : tx;
                  const cy = coordView === "before" ? oy : ty;
                  return (
                    <g key={r.id}>
                      {coordView === "after" && (
                        <line x1={ox} y1={oy} x2={tx} y2={ty} stroke="#b64728" strokeWidth="1.6" strokeDasharray="4 4" opacity="0.65" />
                      )}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={6.5}
                        fill={coordView === "before" ? "#b63426" : "#2f6b4b"}
                        stroke="#fff"
                        strokeWidth="1.8"
                        style={{ transition: "cx 500ms ease, cy 500ms ease" }}
                      />
                      <text x={cx + 9} y={cy + 3.5} className="cs-map-label strong">
                        {r.name.replace("NDMC ", "").replace(" Municipal Hospital", "")}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <figcaption>
                Toggle <b>Before / After</b> to see how 4 major facilities moved from wrong coordinates to their verified talukas.
              </figcaption>
            </div>
          </section>

          <section className="cs-block cs-limits">
            <span className="cs-step-label">LIMITATIONS &amp; REMAINING CONFLICTS</span>
            <p>
              <b>{FACILITIES_DOC.flagged_unmapped_count} records remain quarantined</b> (including <code>RH Umari</code>, <code>RH Naigaon</code> duplicate, <code>PHC Kalambar</code>, and <code>PHC Rahati</code>) because secondary sources did not supply a single unambiguous verified location. Those records are preserved in <code>data/reports/facility-reconciliation.json</code> rather than guessed.
            </p>
          </section>
        </article>
      )}
    </div>
  );
}
