import { describe, expect, it } from "vitest";
import { curatedDiseaseEvents } from "../lib/curatedData";
import rhsCapacity from "../../data/curated/indicators/rhs-2022-23-capacity.json";

describe("Curated IDSP disease event invariants", () => {
  it("contains 60 verified 2010-2026 Nanded IDSP bulletins with explicit case vs sample separation", () => {
    expect(curatedDiseaseEvents).toHaveLength(60);
    const ids = new Set<string>();
    let totalCases = 0;
    let totalDeaths = 0;
    let totalTested = 0;
    let totalPos = 0;

    for (const ev of curatedDiseaseEvents) {
      expect(ids.has(ev.record_id), `duplicate event ${ev.record_id}`).toBe(false);
      ids.add(ev.record_id);
      expect(ev.counts.reported_cases).toBeGreaterThanOrEqual(0);
      expect(ev.counts.reported_deaths).toBeGreaterThanOrEqual(0);
      totalCases += ev.counts.reported_cases;
      totalDeaths += ev.counts.reported_deaths;
      totalTested += ev.counts.laboratory_samples_tested ?? 0;
      totalPos += ev.counts.laboratory_samples_positive ?? 0;
      expect(ev.counts.case_count_basis).toBe("bulletin_reported_cases");
      expect(ev.counts.sample_counts_are_not_case_counts).toBe(true);
      expect(ev.source_evidence[0]?.url).toContain("idsp.mohfw.gov.in");
      for (const facility of ev.facility_roles) {
        if (facility.coordinate_status === "unverified") {
          expect(facility.map_point_allowed).toBe(false);
        }
      }
    }

    expect(totalCases).toBe(2020);
    expect(totalDeaths).toBe(15);
    expect(totalTested).toBe(411);
    expect(totalPos).toBe(107);

    // Must exclude IDSP's mis-labelled Shahdol (MP) record MH/NAN/2025/27/1208
    expect(curatedDiseaseEvents.some((e) => e.record_id === "MH/NAN/2025/27/1208")).toBe(false);
  });

  it("preserves key 2010-2026 records, follow-up reclassifications, lab > case evidence, and unmapped localities", () => {
    const elegaon = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2025/33/1525");
    expect(elegaon?.counts.reported_cases).toBe(10);
    expect(elegaon?.source_evidence[0].locator).toBe("PDF page 25");

    const harbal = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2026/37/1519");
    expect(harbal?.locality.matched_village_lgd_code).toBe("545418");
    expect(harbal?.counts.laboratory_samples_positive).toBe(0);

    const islapur = curatedDiseaseEvents.find((e) => e.record_id === "MH/NAN/2026/6/191");
    expect(islapur?.counts.reported_cases).toBe(12);
    expect(islapur?.counts.laboratory_samples_positive).toBe(13);

    const hadgaon2012 = curatedDiseaseEvents.find((e) => e.record_id === "IDSP-2012-W13-NAN-HADGAON");
    expect(hadgaon2012?.disease.name).toBe("Hepatitis A");
    expect(hadgaon2012?.source_evidence).toHaveLength(2);

    const umari2012 = curatedDiseaseEvents.find((e) => e.record_id === "IDSP-2012-W35-NAN-UMARI");
    expect(umari2012?.counts.reported_cases).toBe(204);

    const lepto2015 = curatedDiseaseEvents.find((e) => e.record_id === "IDSP-2015-W40-NAN-SHELGAON");
    expect(lepto2015?.disease.name).toBe("Leptospirosis");
    expect(lepto2015?.counts.reported_deaths).toBe(1);

    // Unresolved & ambiguous localities must NOT receive fabricated LGD polygons
    for (const id of [
      "MH/NAN/2025/22/941",
      "MH/NAN/2025/42/1905",
      "MH/NAN/2026/33/1355",
      "MH/NAN/2023/02/47",
      "IDSP-2014-W24-NAN-POTHACHIWAD",
      "IDSP-2013-W19-NAN-TUPDAL",
      "IDSP-2012-W31-NAN-NAI-AABADI",
      "IDSP-2010-W19-NAN-NAVERI",
    ]) {
      const rec = curatedDiseaseEvents.find((e) => e.record_id === id);
      expect(rec, id).toBeDefined();
      expect(rec?.locality.matched_village_lgd_code, `${id} must stay unmapped`).toBeUndefined();
    }
  });

  it("matches transcribed MoHFW RHS 2022-23 Nanded facility counts and Maharashtra HR totals", () => {
    expect(rhsCapacity.nanded_functional_facilities).toMatchObject({
      sub_centres_rural: 377,
      phcs_rural: 68,
      phcs_urban: 16,
      chcs_rural: 14,
      chcs_urban: 1,
      sdhs: 4,
      dhs: 1,
      medical_colleges: 1,
    });
    expect(rhsCapacity.maharashtra_beds_rural_plus_urban.maharashtra.medical_college).toBe(16998);
    expect(rhsCapacity.maharashtra_hr_benchmarks).toHaveLength(9);
    expect(rhsCapacity.maharashtra_hr_benchmarks[3].mh.shortfall).toBe(707);
    expect(rhsCapacity.maharashtra_amenities_and_ayush.phcs_with_ayush.rural.with_ayush).toBe(1861);
  });
});
