import { describe, expect, it } from "vitest";
import gacCharter from "../../data/curated/education/gac-nanded-charter-2021.json";
import choAudit from "../../data/curated/facilities/cho-2025-unmatched-audit.json";
import sourcesDoc from "../../data/catalog/sources.json";

describe("Milestone 14 GAC 2021 charter, CHO audit, and NWCMC/IDSP catalog entries", () => {
  it("verifies GAC Nanded 2021 Citizen Charter seats, institutional phones, and zero personal mobile leaks", () => {
    expect(gacCharter.charter_year).toBe(2021);
    expect(gacCharter.approved_intake_2021_charter).toMatchObject({
      ug_bams: 125,
      pg_md_ms_ayu: 57,
      phd_seats: 54,
    });
    expect(gacCharter.source_url).toContain("gacnanded.com/Sanad/");
    expect(JSON.stringify(gacCharter)).not.toMatch(/\b9\d{9}\b|\b8\d{9}\b|\b7\d{9}\b/);
  });

  it("accounts for all 22 unmatched Feb 2025 CHO Sub-Centres without silent auto-merges", () => {
    expect(choAudit.unmatched_reviewed).toBe(22);
    expect(choAudit.candidates).toHaveLength(9);
    expect(choAudit.no_close_match_records).toHaveLength(13);
    expect(choAudit.candidates.every((c) => c.candidate_id.startsWith("NIN-"))).toBe(true);
  });

  it("registers GAC-NANDED-SANAD-2021 and NWCMC-OFFICIAL-PORTAL in sources.json", () => {
    const ids = new Set(sourcesDoc.sources.map((s) => s.source_id));
    expect(ids.has("GAC-NANDED-SANAD-2021")).toBe(true);
    expect(ids.has("NWCMC-OFFICIAL-PORTAL")).toBe(true);
  });
});
