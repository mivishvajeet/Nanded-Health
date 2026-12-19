import { describe, expect, it } from "vitest";
import {
  buildFacilitiesGeoJson,
  DEFAULT_ACTIVE_GROUPS,
  FACILITIES_DOC,
  getGroupCounts,
  getMajorHospitals,
  NANDED_FACILITIES,
  searchFacilities,
} from "../lib/facilities";
import { isValidNandedCoordinate } from "../lib/geography";

describe("Nanded spatially audited healthcare facilities", () => {
  it("contains 335 unique mappable facilities with exact category breakdown", () => {
    expect(FACILITIES_DOC.mapped_count).toBe(335);
    expect(NANDED_FACILITIES).toHaveLength(335);
    expect(FACILITIES_DOC.category_counts).toMatchObject({
      medical_college: 1,
      district_hospital: 1,
      women_hospital: 1,
      sdh: 4,
      chc_rh: 11,
      phc: 43,
      urban_centre: 9,
      subcentre: 236,
      blood_bank: 3,
      directory_hospital: 25,
      other: 1,
    });

    const ids = new Set<string>();
    for (const f of NANDED_FACILITIES) {
      expect(ids.has(f.id), `duplicate id ${f.id}`).toBe(false);
      ids.add(f.id);
      expect(f.map_allowed).toBe(true);
      expect(f.coord_status).not.toBe("outside_district_flagged");
      expect(f.coord_status).not.toBe("taluka_mismatch_flagged");
      expect(f.beds_reported).not.toBe(0);
      expect(isValidNandedCoordinate(f.lon, f.lat), `${f.id} coord`).toBe(true);
    }
  });

  it("quarantines known bad NIN coordinates such as PHC Moghali and RH Umari", () => {
    expect(NANDED_FACILITIES.some((f) => f.name.toLowerCase() === "moghali" && f.category === "phc")).toBe(false);
    expect(NANDED_FACILITIES.some((f) => f.name.toLowerCase().includes("rh umari"))).toBe(false);
    expect(FACILITIES_DOC.flagged_unmapped_count).toBe(199);
  });

  it("supports search and category filter toggles for map GeoJSON", () => {
    expect(searchFacilities("GMC").some((f) => f.category === "medical_college")).toBe(true);
    expect(searchFacilities("Blood Bank").length).toBeGreaterThanOrEqual(3);
    expect(getMajorHospitals().length).toBe(21);

    const counts = getGroupCounts();
    const all = buildFacilitiesGeoJson(DEFAULT_ACTIVE_GROUPS);
    expect(all.features).toHaveLength(335);

    const onlyHospitals = buildFacilitiesGeoJson({
      ...DEFAULT_ACTIVE_GROUPS,
      phc_urban: false,
      subcentres: false,
      blood_banks: false,
      directory: false,
    });
    expect(onlyHospitals.features).toHaveLength(counts.hospitals);
  });
});
