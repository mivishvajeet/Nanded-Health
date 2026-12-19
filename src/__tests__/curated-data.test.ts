import { describe, expect, it } from "vitest";
import { curatedDiseaseEvents } from "../lib/curatedData";

describe("Curated IDSP disease event invariants", () => {
  it("preserves Elegaon chikungunya counts and unverified facility coordinate guardrails", () => {
    expect(curatedDiseaseEvents.length).toBeGreaterThanOrEqual(1);
    const elegaon = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2025/33/1525");
    expect(elegaon).toBeDefined();
    expect(elegaon!.counts.reported_cases).toBe(10);
    expect(elegaon!.counts.reported_deaths).toBe(0);
    expect(elegaon!.counts.laboratory_samples_tested).toBe(6);
    expect(elegaon!.counts.laboratory_samples_positive).toBe(6);
    expect(elegaon!.counts.sample_counts_are_not_case_counts).toBe(true);
    expect(elegaon!.source_evidence[0].locator).toBe("PDF page 25");

    for (const facility of elegaon!.facility_roles) {
      if (facility.coordinate_status === "unverified") {
        expect(facility.map_point_allowed).toBe(false);
      }
    }
  });
});
