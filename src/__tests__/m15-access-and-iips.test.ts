import { describe, expect, it } from "vitest";
import heigit from "../../data/curated/indicators/heigit-travel-time-2026.json";
import nfhs6 from "../../data/curated/indicators/nfhs6-nanded-provisional.json";
import sourcesDoc from "../../data/catalog/sources.json";

describe("Milestone 15 primary IIPS NFHS-5 proof, HeiGIT access, and OSM 2026-11-27 audit", () => {
  it("registers the SHA-256-verified primary IIPS NFHS-5 PDF and cites it on #7 insurance conflict", () => {
    const src = sourcesDoc.sources.find((s) => s.source_id === "NFHS5-IIPS-NANDED-PDF-PRIMARY");
    expect(src?.verification_status).toBe("verified_primary_pdf_sha256_checked");
    const ins = nfhs6.indicators.find((r) => r.num === 7);
    expect(ins?.discrepancy_note).toContain("SHA-256 1c297de6");
    expect(ins?.discrepancy_note).toContain("15.7%");
  });

  it("stores 12 modeled HeiGIT road travel-time buckets with explicit OSM-completeness caveats", () => {
    expect(heigit.nanded_by_minute).toHaveLength(12);
    expect(heigit.district_comparison_pct).toHaveLength(12);
    expect(heigit.primary_care_nanded_present).toBe(false);
    expect(heigit.nanded_by_minute[2]).toMatchObject({ time_min: 30, population_share_pct: 6.48 });
    expect(heigit.nanded_by_minute[5]).toMatchObject({ time_min: 60, population_share_pct: 71.27 });
    expect(heigit.nanded_by_minute[11]).toMatchObject({ time_min: 120, population_share_pct: 100.0 });
  });

  it("documents the Nov 2026 OSM building-polygon audit honestly (0 rescued)", () => {
    expect(heigit.osm_2026_11_27_audit.total_india_features).toBe(6855);
    expect(heigit.osm_2026_11_27_audit.features_in_nanded_bbox).toBe(38);
    expect(heigit.osm_2026_11_27_audit.nanded_quarantined_rows_rescued).toBe(0);
  });
});
