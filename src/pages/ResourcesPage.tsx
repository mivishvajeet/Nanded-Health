import { useMemo, useState } from "react";
import { ArrowUpRight, ChevronDown, Search } from "lucide-react";
import sourcesRaw from "../../data/catalog/sources.json";
import datasetsRaw from "../../data/catalog/datasets.json";
import type { Lang } from "../types/atlas";

interface SourceRecord {
  source_id: string;
  publisher: string;
  title: string;
  landing_url: string;
  source_type: string;
  publication_date?: string;
  geography_level?: string[];
  verification_status: string;
  notes?: string;
}

const ALL_SOURCES = (sourcesRaw as { sources: SourceRecord[] }).sources;
const ALL_DATASETS = (datasetsRaw as { datasets: { dataset_id: string; source_ids?: string[]; title: string }[] }).datasets;

type ResourceCat =
  | "disease"
  | "infrastructure"
  | "statistics"
  | "nutrition"
  | "education"
  | "census"
  | "research"
  | "admin"
  | "basemap";

const CATEGORY_META: { id: ResourceCat; en: string; mr: string }[] = [
  { id: "infrastructure", en: "Healthcare Infrastructure", mr: "आरोग्य सुविधा" },
  { id: "statistics", en: "Health Statistics & Surveys", mr: "आरोग्य आकडेवारी व सर्वेक्षण" },
  { id: "disease", en: "Disease Surveillance & Bulletins", mr: "रोग निगराणी व अहवाल" },
  { id: "nutrition", en: "Anganwadi & Nutrition", mr: "अंगणवाडी व पोषण" },
  { id: "education", en: "Medical Education", mr: "वैद्यकीय शिक्षण" },
  { id: "census", en: "Census, Population & Boundaries", mr: "जनगणना व सीमा" },
  { id: "admin", en: "District Administration Documents", mr: "जिल्हा प्रशासन कागदपत्रे" },
  { id: "research", en: "Research Publications", mr: "संशोधन प्रकाशने" },
  { id: "basemap", en: "Map Basemaps & Tiles", mr: "नकाशा सेवा" },
];

function categorise(src: SourceRecord): ResourceCat {
  const id = src.source_id.toUpperCase();
  const text = `${src.source_id} ${src.title} ${src.publisher}`.toLowerCase();
  if (id.includes("IDSP")) return "disease";
  if (id.includes("ANGANWADI") || id.includes("ICDS") || text.includes("nutrition profile")) return "nutrition";
  if (id.includes("IFPRI")) return "research";
  if (id.includes("GMC") || id.includes("GAC") || id.includes("AISHE") || id.includes("COLLEGES")) return "education";
  if (id.includes("OPENFREEMAP")) return "basemap";
  if (id.includes("CENSUS") || id.includes("LGD") || id.includes("DATAMEET") || id.includes("BOUNDAR") || id.includes("SOI")) return "census";
  if (id.includes("NFHS") || id.includes("RHS") || id.includes("HMIS") || text.includes("survey")) return "statistics";
  if (id.includes("NANDED-GOV") || text.includes("collector") || text.includes("district administration")) return "admin";
  return "infrastructure";
}

export function ResourcesPage({ lang }: { lang: Lang }) {
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<"all" | ResourceCat>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_SOURCES.filter((s) => {
      if (catFilter !== "all" && categorise(s) !== catFilter) return false;
      if (!q) return true;
      return `${s.source_id} ${s.title} ${s.publisher} ${s.notes ?? ""}`.toLowerCase().includes(q);
    });
  }, [query, catFilter]);

  const grouped = useMemo(() => {
    const map = new Map<ResourceCat, SourceRecord[]>();
    for (const s of filtered) {
      const cat = categorise(s);
      const list = map.get(cat) ?? [];
      list.push(s);
      map.set(cat, list);
    }
    return map;
  }, [filtered]);

  return (
    <div className="page-container">
      <div className="page-header">
        <p className="eyebrow">{lang === "en" ? "SOURCES & RESOURCES LIBRARY" : "स्रोत व कागदपत्र लायब्ररी"}</p>
        <h1>{lang === "en" ? `All ${ALL_SOURCES.length} verified sources & documents` : `सर्व ${ALL_SOURCES.length} स्रोत व कागदपत्रे`}</h1>
        <p className="page-lead">
          {lang === "en"
            ? "Browse by foldable topic group, search departments or keywords, and open original government URLs. Related curated datasets are linked directly under each source."
            : "विषयानुसार गट उघडा, विभाग किंवा कीवर्ड शोधा आणि मूळ शासकीय दुवे पहा."}
        </p>
      </div>

      <div className="ind-controls">
        <label className="nfhs-search wide">
          <Search size={14} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === "en" ? "Search source, department, year or keyword…" : "स्रोत, विभाग किंवा वर्ष शोधा…"}
          />
        </label>
        <select
          className="cat-select"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as "all" | ResourceCat)}
          aria-label="Filter by source category"
        >
          <option value="all">{lang === "en" ? `All categories (${ALL_SOURCES.length})` : `सर्व गट (${ALL_SOURCES.length})`}</option>
          {CATEGORY_META.map((c) => (
            <option key={c.id} value={c.id}>{lang === "en" ? c.en : c.mr}</option>
          ))}
        </select>
      </div>

      <div className="resource-groups">
        {CATEGORY_META.map((meta, idx) => {
          const items = grouped.get(meta.id) ?? [];
          if (items.length === 0) return null;
          return (
            <details key={meta.id} className="res-group" open={catFilter !== "all" || query.trim().length > 0 || idx < 3}>
              <summary>
                <span>
                  <strong>{lang === "en" ? meta.en : meta.mr}</strong>
                  <em>{items.length}</em>
                </span>
                <ChevronDown size={16} />
              </summary>
              <div className="res-list">
                {items.map((src) => {
                  const linkedDatasets = ALL_DATASETS.filter((d) =>
                    d.source_ids?.includes(src.source_id)
                  );
                  return (
                    <article key={src.source_id} className="res-row">
                      <div className="res-row-main">
                        <div className="res-meta-top">
                          <code>{src.source_id}</code>
                          <span>{src.publication_date ?? "undated / ongoing"}</span>
                          {src.geography_level && <span>{src.geography_level.join(", ")}</span>}
                        </div>
                        <h3>{src.title}</h3>
                        <p className="res-pub">{src.publisher}</p>
                        {src.notes && <p className="res-notes">{src.notes}</p>}
                        {linkedDatasets.length > 0 && (
                          <div className="res-datasets">
                            {linkedDatasets.map((d) => (
                              <span key={d.dataset_id} className="pill ok">Dataset: {d.dataset_id}</span>
                            ))}
                          </div>
                        )}
                      </div>
                      <a href={src.landing_url} target="_blank" rel="noreferrer" className="res-link-btn">
                        {lang === "en" ? "Open source" : "मूळ दुवा"} <ArrowUpRight size={13} />
                      </a>
                    </article>
                  );
                })}
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}
