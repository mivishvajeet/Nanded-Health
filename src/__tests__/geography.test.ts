import { describe, expect, it } from "vitest";
import {
  computeBboxBounds,
  findTalukaByName,
  isValidNandedCoordinate,
  NANDED_DISTRICT_FEATURE,
  NANDED_TALUKA_FEATURES,
  searchTalukas,
} from "../lib/geography";

const EXPECTED_LGD_CODES = Array.from({ length: 16 }, (_, i) => String(4095 + i));

function checkClosedRings(coords: number[][][], label: string) {
  expect(coords.length, `${label} rings`).toBeGreaterThan(0);
  for (const ring of coords) {
    expect(ring.length, `${label} ring length`).toBeGreaterThanOrEqual(4);
    expect(ring[0], `${label} ring closed`).toEqual(ring[ring.length - 1]);
    for (const [lon, lat] of ring) {
      expect(isValidNandedCoordinate(lon, lat), `${label} coord [${lon},${lat}]`).toBe(true);
    }
  }
}

describe("Curated Nanded geography invariants", () => {
  it("contains valid Nanded district boundary with official LGD and Census 2011 codes", () => {
    const d = NANDED_DISTRICT_FEATURE;
    expect(d.properties.district_lgd_code).toBe("485");
    expect(d.properties.district_census_2011_code).toBe("511");
    expect(d.properties.state_lgd_code).toBe("27");
    expect(d.properties.taluka_count).toBe(16);
    if (d.geometry.type === "Polygon") {
      checkClosedRings(d.geometry.coordinates, "Nanded district");
    } else {
      d.geometry.coordinates.forEach((poly, i) =>
        checkClosedRings(poly, `Nanded district poly ${i}`)
      );
    }
  });

  it("contains all 16 unique Nanded talukas covering LGD codes 4095-4110", () => {
    expect(NANDED_TALUKA_FEATURES).toHaveLength(16);
    const codes = NANDED_TALUKA_FEATURES.map((f) => f.properties.subdistrict_lgd_code).sort();
    expect(codes).toEqual(EXPECTED_LGD_CODES);

    for (const f of NANDED_TALUKA_FEATURES) {
      const p = f.properties;
      expect(p.name_en.length).toBeGreaterThan(0);
      expect(p.name_mr.length).toBeGreaterThan(0);
      expect(isValidNandedCoordinate(p.label_lon, p.label_lat)).toBe(true);
      const [xmin, ymin, xmax, ymax] = p.bbox;
      expect(xmin).toBeLessThan(xmax);
      expect(ymin).toBeLessThan(ymax);
      expect(computeBboxBounds(p.bbox)).toEqual([
        [xmin, ymin],
        [xmax, ymax],
      ]);
      if (f.geometry.type === "Polygon") {
        checkClosedRings(f.geometry.coordinates, p.name_en);
      } else {
        f.geometry.coordinates.forEach((poly, i) =>
          checkClosedRings(poly, `${p.name_en} poly ${i}`)
        );
      }
    }
  });

  it("supports English, Marathi, alias, LGD code, and event locality search", () => {
    expect(findTalukaByName("Degloor")?.properties.subdistrict_lgd_code).toBe("4110");
    expect(findTalukaByName("Mahoor")?.properties.subdistrict_lgd_code).toBe("4095");
    expect(findTalukaByName("भोकर")?.properties.name_en).toBe("Bhokar");

    expect(searchTalukas("4100").map((r) => r.feature.properties.name_en)).toEqual(["Nanded"]);
    expect(searchTalukas("नांदेड").map((r) => r.feature.properties.name_en)).toEqual(["Nanded"]);

    const elegaon = searchTalukas("elegaon");
    expect(elegaon.map((r) => r.feature.properties.name_en).sort()).toEqual(["Ardhapur", "Bhokar"]);
    expect(elegaon.find((r) => r.feature.properties.name_en === "Bhokar")?.matchedEventLocality).toBe("Elegaon");
    expect(elegaon.find((r) => r.feature.properties.name_en === "Ardhapur")?.matchedEventLocality).toBe("Yelegaon");
  });
});
