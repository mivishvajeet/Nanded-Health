import { describe, expect, it } from "vitest";
import atlasMapSrc from "../components/AtlasMap.tsx?raw";
import { ANGANWADI_DOC, COLLEGES_DOC, getAnganwadisForTaluka, loadAnganwadiGeoJson } from "../lib/anganwadis";
import {
  ALL_FACILITY_CATEGORIES,
  buildAnganwadiIconSvg,
  buildFacilityIconSvg,
  getFacilityIconId,
} from "../lib/mapIcons";
import { isValidNandedCoordinate } from "../lib/geography";

describe("Custom SVG map icons, keyless basemap, Anganwadis, and health colleges", () => {
  it("generates distinct valid SVG icons for all 11 facility categories", () => {
    const svgs = new Set<string>();
    for (const cat of ALL_FACILITY_CATEGORIES) {
      const svg = buildFacilityIconSvg(cat, 36);
      expect(svg).toContain("<svg");
      expect(svg).toContain("</svg>");
      expect(svg).toContain('viewBox="0 0 36 36"');
      expect(getFacilityIconId(cat)).toBe(`atlas-icon-${cat}`);
      svgs.add(svg);
    }
    expect(svgs.size).toBe(ALL_FACILITY_CATEGORIES.length);
  });

  it("removes watermarked CARTO raster tiles in favor of keyless OpenFreeMap vector styles", () => {
    expect(atlasMapSrc).not.toContain("basemaps.cartocdn.com");
    expect(atlasMapSrc).toContain("https://tiles.openfreemap.org/styles/positron");
    expect(atlasMapSrc).toContain("https://tiles.openfreemap.org/styles/fiord");
    expect(atlasMapSrc).toContain("https://tiles.openfreemap.org/styles/liberty");
    expect(atlasMapSrc).toContain("registerFacilityMapIcons");
  });

  it("loads 4,121 verified ICDS Anganwadis across all 16 talukas and lazy GeoJSON points", async () => {
    expect(ANGANWADI_DOC.talukas).toHaveLength(16);
    expect(
      ANGANWADI_DOC.talukas.reduce((acc, r) => acc + r.anganwadi_count, 0)
    ).toBe(4121);
    expect(ANGANWADI_DOC.quarantined_outside_talukas).toBe(48);
    expect(ANGANWADI_DOC.villages_with_anganwadi).toBe(1066);
    expect(getAnganwadisForTaluka("4100")?.anganwadi_count).toBe(522);
    expect(buildAnganwadiIconSvg(36)).toContain("<svg");

    const geo = await loadAnganwadiGeoJson();
    expect(geo.features).toHaveLength(4121);
    for (const f of geo.features.slice(0, 50)) {
      expect(isValidNandedCoordinate(f.geometry.coordinates[0], f.geometry.coordinates[1])).toBe(true);
    }
  });

  it("keeps ownership separate from affiliation and flags bad college coordinates", () => {
    expect(COLLEGES_DOC.colleges.length).toBeGreaterThanOrEqual(6);
    const gmc = COLLEGES_DOC.colleges.find((c) => c.aishe_code === "C-13985");
    expect(gmc?.ownership).toBe("government");
    const indira = COLLEGES_DOC.colleges.find((c) => c.aishe_code === "C-7622");
    expect(indira?.map_allowed).toBe(false);
    expect(indira?.coord_status).toBe("outside_district_flagged");
  });
});
