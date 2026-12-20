import { describe, expect, it } from "vitest";
import { curatedDiseaseEvents } from "../lib/curatedData";

describe("Curated IDSP disease event invariants", () => {
  it("contains 29 verified 2021-2026 Nanded IDSP bulletins with explicit case vs sample separation", () => {
    expect(curatedDiseaseEvents).toHaveLength(29);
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

    // Must exclude IDSP's mis-labelled Shahdol (MP) record MH/NAN/2025/27/1208
    expect(curatedDiseaseEvents.some((e) => e.record_id === "MH/NAN/2025/27/1208")).toBe(false);
  });

  it("preserves key records, lab > case evidence, internal bulletin conflicts, and unmapped localities", () => {
    const elegaon = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2025/33/1525");
    expect(elegaon?.counts.reported_cases).toBe(10);
    expect(elegaon?.source_evidence[0].locator).toBe("PDF page 25");

    const harbal = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2026/37/1519");
    expect(harbal?.locality.matched_village_lgd_code).toBe("545418");
    expect(harbal?.counts.laboratory_samples_positive).toBe(0);

    const islapur = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2026/6/191");
    expect(islapur?.counts.reported_cases).toBe(12);
    expect(islapur?.counts.laboratory_samples_positive).toBe(13);

    const digras = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2021/47/0665");
    expect(digras?.counts.reported_cases).toBe(250);
    expect(digras?.locality.matched_village_lgd_code).toBe("545439");

    const shimpala = curatedDiseaseEvents.find((e) => e.record_id === "MH/KAJ/2022/50/995");
    expect(shimpala?.counts.reported_cases).toBe(121);
    expect(shimpala?.locality.matched_village_lgd_code).toBe("545070");

    // Unresolved & ambiguous localities must NOT receive fabricated LGD polygons
    for (const id of ["MH/NAN/2025/22/941", "MH/NAN/2025/42/1905", "MH/NAN/2026/33/1355", "MH/NAN/2023/02/47"]) {
      const rec = curatedDiseaseEvents.find((e) => e.record_id === id);
      expect(rec, id).toBeDefined();
      expect(rec?.locality.matched_village_lgd_code, `${id} must stay unmapped`).toBeUndefined();
    }
  });
});
