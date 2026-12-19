import { describe, expect, it } from "vitest";
import {
  buildBaselineComparison,
  buildInverseDistrictMask,
  buildTalukaMetrics,
  getChoroplethColor,
} from "../lib/analytics";
import { NANDED_DISTRICT_FEATURE } from "../lib/geography";

describe("Atlas analytics and cartographic helpers", () => {
  it("builds metrics for all 16 talukas summing to 335 mapped facilities", () => {
    const rows = buildTalukaMetrics();
    expect(rows).toHaveLength(16);
    const totalFac = rows.reduce((acc, r) => acc + r.facilities_total, 0);
    expect(totalFac).toBe(335);
    for (const r of rows) {
      expect(r.villages_count).toBeGreaterThan(0);
      expect(r.pop_2011_village_sum).toBeGreaterThan(0);
      expect(r.facilities_per_100k).not.toBeNull();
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
