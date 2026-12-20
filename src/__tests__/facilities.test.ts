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

describe("Nanded v2 cross-repaired healthcare facilities", () => {
  it("contains 504 unique mappable facilities with exact v2 category breakdown", () => {
    expect(FACILITIES_DOC.schema_version).toBe(2);
    expect(FACILITIES_DOC.mapped_count).toBe(504);
    expect(NANDED_FACILITIES).toHaveLength(504);
    expect(FACILITIES_DOC.cross_repaired_count).toBe(111);
    expect(FACILITIES_DOC.cross_verified_count).toBe(341);
    expect(FACILITIES_DOC.category_counts).toMatchObject({
      medical_college: 1,
      district_hospital: 1,
      women_hospital: 1,
      sdh: 4,
      chc_rh: 11,
      phc: 70,
      urban_centre: 12,
      subcentre: 375,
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

  it("cross-repairs PHC Moghali, Markhel, NDMC Hyderbagh, and NDMC Jangamwadi while keeping RH Umari quarantined", () => {
    const moghali = NANDED_FACILITIES.find((f) => f.id === "NIN-41860");
    expect(moghali).toBeDefined();
    expect(moghali?.subdt_lgd).toBe("4102");
    expect(moghali?.village_lgd).toBe("544884");
    expect(moghali?.repaired).toBe(true);
    expect(moghali?.coord_status).toBe("cross_repaired_bharatmaps");
    expect(moghali?.nin_orig_coord_flagged).toEqual([77.41152, 19.72631]);

    const markhel = NANDED_FACILITIES.find((f) => f.id === "NIN-94402");
    expect(markhel?.village_lgd).toBe("545674");
    expect(markhel?.repaired).toBe(true);
    expect(markhel?.coord_status).toBe("co_located_phc_sc");

    const hyderbagh = NANDED_FACILITIES.find((f) => f.id === "NIN-42443");
    const jangamwadi = NANDED_FACILITIES.find((f) => f.id === "NIN-168254");
    const sangavi = NANDED_FACILITIES.find((f) => f.id === "NIN-7679");
    expect(hyderbagh?.subdt_lgd).toBe("4100");
    expect(hyderbagh?.coord_status).toBe("cross_repaired_livingatlas");
    expect(jangamwadi?.subdt_lgd).toBe("4100");
    expect(jangamwadi?.coord_status).toBe("cross_repaired_livingatlas");
    expect(sangavi?.subdt_lgd).toBe("4100");
    expect(sangavi?.village_lgd).toBe("943144");
    expect(sangavi?.coord_status).toBe("cross_repaired_livingatlas");

    expect(NANDED_FACILITIES.some((f) => f.name.toLowerCase().includes("rh umari"))).toBe(false);
    expect(FACILITIES_DOC.flagged_unmapped_count).toBe(89);
  });

  it("keeps the two distinct Kinwat Andhbori village sub-centres separated (>20 km apart)", () => {
    const andbori = NANDED_FACILITIES.filter(
      (f) => ["andbori", "andhbori"].includes(f.name.toLowerCase()) && f.subdt_lgd === "4096"
    );
    expect(andbori).toHaveLength(2);
    const [a, b] = andbori;
    expect(a.village_lgd).not.toBe(b.village_lgd);
    const dLatKm = (a.lat - b.lat) * 111;
    const dLonKm = (a.lon - b.lon) * 111 * Math.cos((a.lat * Math.PI) / 180);
    expect(Math.hypot(dLatKm, dLonKm)).toBeGreaterThan(20);
  });

  it("supports search and category filter toggles for map GeoJSON", () => {
    expect(searchFacilities("GMC").some((f) => f.category === "medical_college")).toBe(true);
    expect(searchFacilities("Blood Bank").length).toBeGreaterThanOrEqual(3);
    expect(searchFacilities("Moghali").some((f) => f.id === "NIN-41860")).toBe(true);
    expect(getMajorHospitals().length).toBe(21);

    const counts = getGroupCounts();
    const all = buildFacilitiesGeoJson(DEFAULT_ACTIVE_GROUPS);
    expect(all.features).toHaveLength(504);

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
