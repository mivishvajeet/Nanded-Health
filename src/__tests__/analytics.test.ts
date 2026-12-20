import { describe, expect, it } from "vitest";
import {
  buildBaselineComparison,
  buildInverseDistrictMask,
  buildTalukaMetrics,
  CENSUS_2011_DOC,
  getChoroplethColor,
  getTalukaCensus2011,
} from "../lib/analytics";
import { NANDED_DISTRICT_FEATURE } from "../lib/geography";

describe("Atlas analytics and cartographic helpers", () => {
  it("builds metrics for all 16 talukas summing to 505 mapped facilities and exact Census 2011 totals", () => {
    const rows = buildTalukaMetrics();
    expect(rows).toHaveLength(16);
    expect(rows.reduce((acc, r) => acc + r.facilities_total, 0)).toBe(505);
    expect(rows.reduce((acc, r) => acc + r.total_pop_2011, 0)).toBe(3361292);
    expect(rows.reduce((acc, r) => acc + r.rural_pop_2011, 0)).toBe(2447394);
    expect(rows.reduce((acc, r) => acc + r.urban_pop_2011, 0)).toBe(913898);
    expect(CENSUS_2011_DOC.district_total).toBe(3361292);

    const nanded = getTalukaCensus2011("4100");
    expect(nanded?.total_pop_2011).toBe(719188);
    expect(nanded?.rural_pop_2011).toBe(137229);
    expect(nanded?.urban_pop_2011).toBe(581959);

    for (const r of rows) {
      expect(r.villages_count).toBeGreaterThan(0);
      expect(r.total_pop_2011).toBe(r.rural_pop_2011 + r.urban_pop_2011);
      expect(r.facilities_per_100k).not.toBeNull();
      expect(Number.isFinite(r.facilities_per_100k)).toBe(true);
      expect(r.rural_phc_sc_per_100k_rural).not.toBeNull();
      expect(Number.isFinite(r.rural_phc_sc_per_100k_rural)).toBe(true);
    }
  });

  it("maps choropleth values monotonically in both light and dark themes", () => {
    expect(getChoroplethColor(5, "facilities", "light")).toBe("#ebf2ea");
    expect(getChoroplethColor(45, "facilities", "light")).toBe("#265c41");
    expect(getChoroplethColor(null, "facilities", "dark")).toBe("#262b28");
    expect(buildBaselineComparison().length).toBeGreaterThanOrEqual(7);
  });

  it("creates an inverse world mask with Nanded district hole", () => {
    const mask = buildInverseDistrictMask(
      NANDED_DISTRICT_FEATURE.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon
    );
    expect(mask.geometry.type).toBe("Polygon");
    expect(mask.geometry.coordinates.length).toBeGreaterThanOrEqual(2);
    expect(mask.geometry.coordinates[0]).toHaveLength(5);
  });
});
