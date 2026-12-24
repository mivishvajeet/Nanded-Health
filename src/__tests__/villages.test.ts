import { describe, expect, it } from "vitest";
import {
  getEventsForVillage,
  getTalukaCensus2011VillagePopSum,
  getVillageByLgd,
  getVillagesForTaluka,
  loadTalukaVillagesGeoJson,
  NANDED_VILLAGES,
  searchVillages,
  TALUKA_VILLAGE_LOADERS,
  VILLAGE_INDEX_DOC,
} from "../lib/villages";
import { isValidNandedCoordinate } from "../lib/geography";

const EXPECTED_TALUKA_CODES = Array.from({ length: 16 }, (_, i) => String(4095 + i));

describe("Nanded revenue-village register and progressive loader", () => {
  it("contains 1,588 unique LGD revenue villages across all 16 talukas", () => {
    expect(VILLAGE_INDEX_DOC.village_count).toBe(1588);
    expect(NANDED_VILLAGES).toHaveLength(1588);

    const seen = new Set<string>();
    const talukaSet = new Set<string>();
    for (const v of NANDED_VILLAGES) {
      expect(seen.has(v.vil_lgd), `duplicate vil_lgd ${v.vil_lgd}`).toBe(false);
      seen.add(v.vil_lgd);
      talukaSet.add(v.subdt_lgd);
      expect(isValidNandedCoordinate(v.lon, v.lat), `${v.vil_lgd} centroid`).toBe(true);
      expect(v.bbox[0]).toBeLessThanOrEqual(v.bbox[2]);
      expect(v.bbox[1]).toBeLessThanOrEqual(v.bbox[3]);
    }
    expect([...talukaSet].sort()).toEqual(EXPECTED_TALUKA_CODES);
    expect(Object.keys(TALUKA_VILLAGE_LOADERS).sort()).toEqual(EXPECTED_TALUKA_CODES);
  });

  it("disambiguates Bhokar Elegaon (544884) from homonyms in Ardhapur and Dharmabad", () => {
    const bhokarElegaon = getVillageByLgd("544884");
    expect(bhokarElegaon).not.toBeNull();
    expect(bhokarElegaon!.taluka).toBe("Bhokar");
    expect(bhokarElegaon!.name).toBe("Ilegaon Patti Bhokar");
    expect(bhokarElegaon!.name_soi).toBe("Elegaon");
    expect(bhokarElegaon!.gp_name).toBe("ELEGAON (P.B.)");
    expect(getEventsForVillage("544884").map((e) => e.record_id)).toEqual([
      "MH/NAN/2025/33/1525",
    ]);

    // Homonyms in other talukas must NOT be joined to the Bhokar 2025 Chikungunya outbreak
    expect(getVillageByLgd("544664")?.taluka).toBe("Ardhapur");
    expect(getEventsForVillage("544664").map((e) => e.record_id)).toEqual([
      "MH/NAN/2023/42/1484",
    ]);
    expect(getVillageByLgd("544967")?.taluka).toBe("Dharmabad");
    expect(getEventsForVillage("544967")).toEqual([]);
  });

  it("supports village, SOI alias, Gram Panchayat, LGD code, and event ID search", () => {
    const byElegaon = searchVillages("Elegaon");
    expect(byElegaon.some((v) => v.vil_lgd === "544884")).toBe(true);

    const byEvent = searchVillages("MH/NAN/2025/33/1525");
    expect(byEvent.map((v) => v.vil_lgd)).toEqual(["544884"]);

    const byCode = searchVillages("544885");
    expect(byCode.map((v) => v.name)).toEqual(["Moghali"]);

    const byGp = searchVillages("ELEGAON (P.B.)");
    expect(byGp.map((v) => v.vil_lgd)).toEqual(["544884"]);
  });

  it("loads per-taluka GeoJSON lazily with feature counts matching the index", async () => {
    const bhokarIdx = getVillagesForTaluka("4102");
    const bhokarGeo = await loadTalukaVillagesGeoJson("4102");
    expect(bhokarGeo).not.toBeNull();
    expect(bhokarGeo!.features).toHaveLength(bhokarIdx.length);
    expect(bhokarGeo!.features.some((f) => f.properties.vil_lgd === "544884" && f.properties.has_event)).toBe(true);

    expect(getTalukaCensus2011VillagePopSum("4102")).toBeGreaterThan(50000);
  });
});
