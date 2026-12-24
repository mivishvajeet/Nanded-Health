import { describe, expect, it } from "vitest";
import yatra2026 from "../../data/curated/facilities/nanded-2026-authorised-health-institutions.json";
import choVac2026 from "../../data/curated/facilities/nanded-subcentre-cho-vacancy-2026.json";
import choRecon2025 from "../../data/curated/facilities/subcentre-cho-map-reconciliation.json";

describe("PR #13 2026 authorised hospitals and Sub-Centre CHO vacancy datasets", () => {
  it("preserves 21 Yatra 2026 institutions (1 DH, 9 SDH, 11 RH) with unstated talukas & coords kept null", () => {
    expect(yatra2026.record_count).toBe(21);
    expect(yatra2026.records).toHaveLength(21);
    const byType = yatra2026.records.reduce<Record<string, number>>((acc, r) => {
      acc[r.facility_type] = (acc[r.facility_type] ?? 0) + 1;
      return acc;
    }, {});
    expect(byType).toEqual({
      "District Hospital": 1,
      "Sub-District Hospital": 9,
      "Rural Hospital": 11,
    });
    for (const r of yatra2026.records) {
      expect(r.taluka).toBeNull();
      expect(r.coordinates).toBeNull();
      expect(r.map_eligibility).toBe(false);
    }
  });

  it("shows 35 of 39 Nov 2026 CHO vacancies in Kinwat & Mahur with exact enum matches and unmapped coords", () => {
    expect(choVac2026.record_count).toBe(39);
    expect(choVac2026.records).toHaveLength(39);
    const byTaluka = choVac2026.comparison_to_2025.by_taluka;
    expect(byTaluka.Kinwat.vacancy_entries + byTaluka.Mahur.vacancy_entries).toBe(35);
    expect(
      choVac2026.records.filter((r) => r.crosswalk_2025.match_type === "exact_name_and_taluka")
    ).toHaveLength(10);
    for (const r of choVac2026.records) {
      expect(r.coordinates).toBeNull();
      expect(r.map_eligibility).toBe(false);
    }
  });

  it("reconciles Feb 2025 ZP Nanded CHO roster (17 exact / 22 manual review, 39 own building)", () => {
    expect(choRecon2025.comparison.exact_matches).toBe(17);
    expect(choRecon2025.comparison.manual_review_candidates).toBe(22);
    expect(
      choRecon2025.records.filter((r) => r.map_reconciliation.status === "exact_name_and_taluka_match")
    ).toHaveLength(17);
    expect(choRecon2025.records.every((r) => r.building_status === "Own Building")).toBe(true);
  });
});
