import { describe, expect, it } from "vitest";
import { curatedDiseaseEvents } from "../lib/curatedData";

describe("Curated IDSP disease event invariants", () => {
  it("contains 10 verified 2025-2026 Nanded IDSP bulletins with explicit case vs sample separation", () => {
    expect(curatedDiseaseEvents).toHaveLength(10);
    const ids = new Set<string>();

    for (const ev of curatedDiseaseEvents) {
      expect(ids.has(ev.record_id), `duplicate event ${ev.record_id}`).toBe(false);
      ids.add(ev.record_id);
      expect(ev.counts.reported_cases).toBeGreaterThanOrEqual(0);
      expect(ev.counts.reported_deaths).toBeGreaterThanOrEqual(0);
      expect(ev.counts.case_count_basis).toBe("bulletin_reported_cases");
      expect(ev.counts.sample_counts_are_not_case_counts).toBe(true);
      expect(ev.source_evidence[0]?.url).toContain("idsp.mohfw.gov.in");
      for (const facility of ev.facility_roles) {
        if (facility.coordinate_status === "unverified") {
          expect(facility.map_point_allowed).toBe(false);
        }
      }
    }
  });

  it("preserves Elegaon, Harbal, Islapur (13 positive > 12 cases), Kawalguda Bk., and unresolved localities honestly", () => {
    const elegaon = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2025/33/1525");
    expect(elegaon?.counts.reported_cases).toBe(10);
    expect(elegaon?.counts.laboratory_samples_positive).toBe(6);
    expect(elegaon?.source_evidence[0].locator).toBe("PDF page 25");

    const harbal = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2026/37/1519");
    expect(harbal?.locality.matched_village_lgd_code).toBe("545418");
    expect(harbal?.counts.reported_cases).toBe(15);
    expect(harbal?.counts.reported_deaths).toBe(0);
    expect(harbal?.counts.laboratory_samples_tested).toBe(7);
    expect(harbal?.counts.laboratory_samples_positive).toBe(0);

    const islapur = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2026/6/191");
    expect(islapur?.locality.matched_village_lgd_code).toBe("544338");
    expect(islapur?.counts.reported_cases).toBe(12);
    expect(islapur?.counts.laboratory_samples_tested).toBe(20);
    expect(islapur?.counts.laboratory_samples_positive).toBe(13);

    const kawalguda = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2026/15/603");
    expect(kawalguda?.locality.matched_village_lgd_code).toBe("544954");
    expect(kawalguda?.counts.reported_cases).toBe(65);
    expect(kawalguda?.linked_facility_ids?.some((l) => l.facility_id === "NIN-20673")).toBe(true);

    // Census-only & unresolved localities must NOT receive fabricated LGD polygons
    const amarabadTanda = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2025/22/941");
    expect(amarabadTanda?.locality.matched_village_census_2011_code).toBe("544651");
    expect(amarabadTanda?.locality.matched_village_lgd_code).toBeUndefined();

    const amraabadDeglur = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2026/33/1355");
    expect(amraabadDeglur?.locality.taluka_as_reported).toBe("Deglur");
    expect(amraabadDeglur?.locality.matched_village_lgd_code).toBeUndefined();
  });
});
