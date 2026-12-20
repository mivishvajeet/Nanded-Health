import { describe, expect, it } from "vitest";
import { COLLEGES_DOC } from "../lib/anganwadis";
import { NFHS_DOC, NFHS_INDICATORS } from "../lib/indicators";
import { buildHash, parseHash } from "../lib/router";

describe("Hash routing, NFHS India benchmarks, and enriched education register", () => {
  it("parses and builds all 10 multipage routes and query params", () => {
    expect(parseHash("").route).toBe("home");
    expect(parseHash("#/").route).toBe("home");
    expect(parseHash("#/map?facility=NIN-41860").route).toBe("map");
    expect(parseHash("#/map?facility=NIN-41860").params.get("facility")).toBe("NIN-41860");
    expect(parseHash("#/indicators").route).toBe("indicators");
    expect(parseHash("#/facilities").route).toBe("facilities");
    expect(parseHash("#/diseases").route).toBe("diseases");
    expect(parseHash("#/case-studies").route).toBe("case-studies");
    expect(parseHash("#/nutrition").route).toBe("nutrition");
    expect(parseHash("#/education").route).toBe("education");
    expect(parseHash("#/resources").route).toBe("resources");
    expect(parseHash("#/about").route).toBe("about");
    expect(parseHash("#/unknown-page").route).toBe("home");
    expect(buildHash("map", { taluka: "Bhokar" })).toBe("#/map?taluka=Bhokar");
  });

  it("includes verified India NFHS-5 benchmarks alongside Maharashtra", () => {
    expect(NFHS_DOC.with_india_benchmark).toBe(102);
    const ins = NFHS_INDICATORS.find((i) => i.num === 12);
    expect(ins?.nanded_nfhs5).toBe(15.7);
    expect(ins?.mh_nfhs5_total).toBe(20.0);
    expect(ins?.india_nfhs5_total).toBe(41.0);

    const ana = NFHS_INDICATORS.find((i) => i.num === 81);
    expect(ana?.nanded_nfhs5).toBe(76.1);
    expect(ana?.mh_nfhs5_total).toBe(68.9);
    expect(ana?.india_nfhs5_total).toBe(67.1);
  });

  it("includes Government Ayurved College (unmapped pending coord) and GMC bed-conflict disclosure", () => {
    const gac = COLLEGES_DOC.colleges.find((c) => c.aishe_code === "PENDING-GAC");
    expect(gac).toBeDefined();
    expect(gac?.ownership).toBe("government");
    expect(gac?.map_allowed).toBe(false);

    const gmc = COLLEGES_DOC.colleges.find((c) => c.aishe_code === "C-13985") as unknown as {
      hospital_beds_note?: string;
    };
    expect(gmc.hospital_beds_note).toContain("750");
    expect(gmc.hospital_beds_note).toContain("1,080");
  });
});
