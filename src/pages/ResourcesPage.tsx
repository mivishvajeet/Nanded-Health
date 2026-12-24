import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  ArrowUpRight,
  Baby,
  BarChart3,
  BookOpen,
  Building2,
  Database,
  Globe,
  GraduationCap,
  Landmark,
  Map as MapIcon,
  Search,
} from "lucide-react";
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
  verified_locators?: string[];
  notes?: string;
}

const ALL_SOURCES = (sourcesRaw as { sources: SourceRecord[] }).sources;
const ALL_DATASETS = (
  datasetsRaw as { datasets: { dataset_id: string; source_ids?: string[]; title: string }[] }
).datasets;

type ResourceCat =
  | "all"
  | "infrastructure"
  | "statistics"
  | "disease"
  | "nutrition"
  | "education"
  | "census"
  | "admin"
  | "research"
  | "basemap";

type StatusBucket = "all" | "verified" | "crosscheck" | "pending";

const CAT_META: {
  id: Exclude<ResourceCat, "all">;
  en: string;
  mr: string;
  short: string;
  color: string;
  Icon: typeof Building2;
}[] = [
  { id: "infrastructure", en: "Healthcare Infrastructure", mr: "आरोग्य सुविधा", short: "Infra", color: "#1d4d3a", Icon: Building2 },
  { id: "census", en: "Census & Boundaries", mr: "जनगणना व सीमा", short: "Census", color: "#2d5f78", Icon: MapIcon },
  { id: "statistics", en: "Health Surveys & Stats", mr: "सर्वेक्षण व आकडेवारी", short: "Surveys", color: "#c96f21", Icon: BarChart3 },
  { id: "education", en: "Medical Education", mr: "वैद्यकीय शिक्षण", short: "Education", color: "#6d4270", Icon: GraduationCap },
  { id: "disease", en: "Disease Surveillance", mr: "रोग निगराणी", short: "IDSP", color: "#b84a2d", Icon: Activity },
  { id: "nutrition", en: "Anganwadi & Nutrition", mr: "अंगणवाडी व पोषण", short: "Nutrition", color: "#cf7d2b", Icon: Baby },
  { id: "admin", en: "District Administration", mr: "जिल्हा प्रशासन", short: "District", color: "#4f647a", Icon: Landmark },
  { id: "research", en: "Research Publications", mr: "संशोधन प्रकाशने", short: "Research", color: "#3d7a64", Icon: BookOpen },
  { id: "basemap", en: "Open Map Basemaps", mr: "नकाशा सेवा", short: "Basemap", color: "#69736c", Icon: Globe },
];

function categorise(src: SourceRecord): Exclude<ResourceCat, "all"> {
  const id = src.source_id.toUpperCase();
  const txt = `${src.source_id} ${src.title} ${src.publisher}`.toLowerCase();
  if (id.includes("IDSP")) return "disease";
  if (id.includes("PUBMED")) return "research";
  if (id.includes("ANGANWADI") || id.includes("ICDS")) return "nutrition";
  if (id.includes("IFPRI")) return "research";
  if (id.includes("GMC") || id.includes("GAC") || id.includes("AISHE") || id.includes("COLLEGES")) return "education";
  if (id.includes("OPENFREEMAP")) return "basemap";
  if (id.includes("CENSUS") || id.includes("LGD") || id.includes("DATAMEET") || id.includes("BOUNDAR") || (id.includes("SOI") && !id.includes("VET"))) return "census";
  if (id.includes("NFHS") || id.includes("RHS") || id.includes("HMIS") || txt.includes("survey")) return "statistics";
  if (id.includes("NANDED-GOV") || id.includes("NWCMC") || txt.includes("collector") || txt.includes("district administration")) return "admin";
  return "infrastructure";
}

function statusOf(src: SourceRecord): Exclude<StatusBucket, "all"> {
  const s = src.verification_status.toLowerCase();
  if (s.includes("pending") || s.includes("discovered") || s.includes("review") || s.includes("partial")) {
    return "pending";
  }
  if (s.includes("cross") || s.includes("repaired") || s.includes("audit") || s.includes("clipped") || s.includes("filtered") || s.includes("used_")) {
    return "crosscheck";
  }
  return "verified";
}

function statusLabel(b: Exclude<StatusBucket, "all">): string {
  if (b === "verified") return "Primary / Verified";
  if (b === "crosscheck") return "Audited / Cross-checked";
  return "Pending PDF / Check";
}

function cleanSourceType(t: string): string {
  return t.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function ResourcesPage({ lang }: { lang: Lang }) {
  const [cat, setCat] = useState<ResourceCat>("all");
  const [statusFilter, setStatusFilter] = useState<StatusBucket>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(ALL_SOURCES[0]?.source_id ?? "");

  const catCounts = useMemo(() => {
    const map = new Map<Exclude<ResourceCat, "all">, number>();
    for (const s of ALL_SOURCES) {
      const k = categorise(s);
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return map;
  }, []);

  const chartData = useMemo(
    () =>
      CAT_META.map((m) => ({
        id: m.id,
        name: m.short,
        full: m.en,
        count: catCounts.get(m.id) ?? 0,
        color: m.color,
      })).filter((d) => d.count > 0),
    [catCounts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_SOURCES.filter((s) => {
      if (cat !== "all" && categorise(s) !== cat) return false;
      if (statusFilter !== "all" && statusOf(s) !== statusFilter) return false;
      if (!q) return true;
      return `${s.title} ${s.publisher} ${s.source_id} ${s.notes ?? ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [cat, statusFilter, query]);

  const activeSource =
    filtered.find((s) => s.source_id === selectedId) ?? filtered[0] ?? null;

  const activeLinkedDatasets = useMemo(
    () =>
      activeSource
        ? ALL_DATASETS.filter((d) => d.source_ids?.includes(activeSource.source_id))
        : [],
    [activeSource]
  );

  const activeCatMeta = activeSource
    ? CAT_META.find((m) => m.id === categorise(activeSource))
    : null;

  return (
    <div className="lib-page">
      {/* Editorial Header + Interactive Recharts Category Distribution */}
      <section className="lib-hero">
        <div>
          <p className="eyebrow">
            {lang === "en" ? "SOURCES & RESOURCES LIBRARY" : "स्रोत व संदर्भ लायब्ररी"}
          </p>
          <h1>
            {lang === "en"
              ? "Every report, register & dataset behind the atlas"
              : "नकाशामागील प्रत्येक अहवाल, नोंद व डेटा संच"}
          </h1>
          <p>
            {lang === "en"
              ? "Click a bar in the chart or pick a category on the left to filter the library. Select any document to inspect its verification status, reporting period, caveats, and linked datasets."
              : "आलेखातील स्तंभावर किंवा डाव्या गटावर क्लिक करा. तपशिलासाठी कोणत्याही स्रोतावर क्लिक करा."}
          </p>
          <div className="lib-meta-pills">
            <span>{ALL_SOURCES.length} catalogued sources</span>
            <span>{ALL_DATASETS.length} curated datasets</span>
            <span>Zero fabricated citations</span>
          </div>
        </div>

        <div className="lib-chart-card">
          <div className="lib-chart-title">
            <span>Sources by category</span>
            {cat !== "all" && (
              <button type="button" className="text-cta" onClick={() => setCat("all")}>
                Clear filter
              </button>
            )}
          </div>
          <div style={{ width: "100%", height: 180 }}>
            <ResponsiveContainer>
              <BarChart data={chartData} margin={{ top: 6, right: 6, left: -24, bottom: 2 }}>
                <XAxis dataKey="name" tick={{ fill: "var(--ed-ink-soft)", fontSize: 10.5 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--ed-muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: "var(--ed-surface-soft)" }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as { full: string; count: number };
                    return (
                      <div className="recharts-custom-tip">
                        <strong>{row.full}</strong>
                        <div className="tip-row"><span>Sources</span><b>{row.count}</b></div>
                        <div className="tip-hint">Click to filter library</div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="count"
                  isAnimationActive={false}
                  radius={[5, 5, 0, 0]}
                  cursor="pointer"
                  onClick={(_bar, idx) => {
                    const row = chartData[idx];
                    if (row) setCat(cat === row.id ? "all" : (row.id as ResourceCat));
                  }}
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={entry.color}
                      fillOpacity={cat === "all" || cat === entry.id ? 1 : 0.28}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Search & Status Filter Strip */}
      <div className="lib-toolbar">
        <label className="lib-search">
          <Search size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === "en" ? "Search titles, departments, keywords…" : "शीर्षक, विभाग किंवा वर्ष शोधा…"}
            aria-label="Search sources"
          />
        </label>
        <div className="lib-status-chips" role="group" aria-label="Filter by verification status">
          {(
            [
              ["all", "All statuses"],
              ["verified", "Verified"],
              ["crosscheck", "Audited"],
              ["pending", "Pending PDF check"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={statusFilter === id ? "active" : ""}
              onClick={() => setStatusFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Three-Pane Master–Detail Library */}
      <div className="lib-shell">
        {/* Left Category Rail */}
        <nav className="lib-rail" aria-label="Resource categories">
          <button type="button" className={cat === "all" ? "active" : ""} onClick={() => setCat("all")}>
            <Database size={14} />
            <span>{lang === "en" ? "All resources" : "सर्व स्रोत"}</span>
            <em>{ALL_SOURCES.length}</em>
          </button>
          {CAT_META.map((m) => {
            const count = catCounts.get(m.id) ?? 0;
            if (count === 0) return null;
            const Icon = m.Icon;
            return (
              <button
                key={m.id}
                type="button"
                className={cat === m.id ? "active" : ""}
                onClick={() => setCat(m.id)}
              >
                <Icon size={14} style={{ color: cat === m.id ? "var(--ed-pine)" : m.color }} />
                <span>{lang === "en" ? m.en : m.mr}</span>
                <em>{count}</em>
              </button>
            );
          })}
        </nav>

        {/* Center Clean Ledger */}
        <div className="lib-ledger" role="listbox" aria-label="Matching sources">
          {filtered.length === 0 ? (
            <p className="hs-empty">No sources match that filter. Try clearing the search or status chip.</p>
          ) : (
            filtered.map((src) => {
              const cMeta = CAT_META.find((m) => m.id === categorise(src));
              const st = statusOf(src);
              const isActive = activeSource?.source_id === src.source_id;
              return (
                <button
                  key={src.source_id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  className={isActive ? "lib-item active" : "lib-item"}
                  onClick={() => setSelectedId(src.source_id)}
                >
                  <div className="lib-item-top">
                    <span className="lib-cat-tag" style={{ color: cMeta?.color }}>
                      {cMeta?.en ?? "Source"}
                    </span>
                    <span className={`lib-status-dot ${st}`}>
                      <i /> {statusLabel(st)}
                    </span>
                  </div>
                  <h3>{src.title}</h3>
                  <p>
                    {src.publisher}
                    {src.publication_date ? ` · ${src.publication_date}` : ""}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Right Sticky Provenance Inspector */}
        {activeSource && (
          <aside className="lib-inspector" aria-live="polite">
            <div className="lib-item-top">
              <span className="lib-cat-tag" style={{ color: activeCatMeta?.color }}>
                {activeCatMeta?.en}
              </span>
              <span className={`lib-status-dot ${statusOf(activeSource)}`}>
                <i /> {statusLabel(statusOf(activeSource))}
              </span>
            </div>
            <h2>{activeSource.title}</h2>
            <p className="muted-cell">{activeSource.publisher}</p>

            <dl className="lib-inspector-dl">
              <div>
                <dt>Document Type</dt>
                <dd>{cleanSourceType(activeSource.source_type)}</dd>
              </div>
              <div>
                <dt>Publication / Edition</dt>
                <dd>{activeSource.publication_date ?? "Ongoing / undated portal"}</dd>
              </div>
              {activeSource.geography_level && (
                <div>
                  <dt>Geographic Coverage</dt>
                  <dd style={{ textTransform: "capitalize" }}>
                    {activeSource.geography_level.join(", ")}
                  </dd>
                </div>
              )}
              {activeSource.verified_locators && activeSource.verified_locators.length > 0 && (
                <div>
                  <dt>Verified Locator / Scope</dt>
                  <dd>{activeSource.verified_locators.join(" · ")}</dd>
                </div>
              )}
              {activeSource.notes && (
                <div>
                  <dt>Audit Notes &amp; Caveats</dt>
                  <dd>{activeSource.notes}</dd>
                </div>
              )}
              {activeLinkedDatasets.length > 0 && (
                <div>
                  <dt>Datasets Powered</dt>
                  <dd>
                    <div className="res-datasets">
                      {activeLinkedDatasets.map((d) => (
                        <span key={d.dataset_id} className="pill ok">
                          {d.title.length > 42 ? d.dataset_id : d.title}
                        </span>
                      ))}
                    </div>
                  </dd>
                </div>
              )}
            </dl>

            <a
              href={activeSource.landing_url}
              target="_blank"
              rel="noreferrer"
              className="lib-open-btn"
            >
              Open original document <ArrowUpRight size={15} />
            </a>
          </aside>
        )}
      </div>
    </div>
  );
}
