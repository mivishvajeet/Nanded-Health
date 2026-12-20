import { describe, expect, it } from "vitest";
import {
  getDeltaTone,
  getHighlightIndicators,
  NFHS_DOC,
  NFHS_INDICATORS,
} from "../lib/indicators";

describe("NFHS-5 Nanded district indicators", () => {
  it("loads 104 indicators with 100 MH benchmarks and 4 suppressed nulls", () => {
    expect(NFHS_DOC.indicator_count).toBe(104);
    expect(NFHS_INDICATORS).toHaveLength(104);
    expect(NFHS_DOC.with_nfhs5_value).toBe(100);
    expect(NFHS_DOC.with_mh_benchmark).toBe(100);
    expect(NFHS_DOC.suppressed_count).toBe(4);

    const suppressed = NFHS_INDICATORS.filter((i) => i.suppressed);
    expect(suppressed.map((i) => i.num)).toEqual([40, 68, 69, 71]);
    for (const ind of suppressed) {
      expect(ind.nanded_nfhs5).toBeNull();
    }
  });

  it("disambiguates Women vs Men on blood sugar and blood pressure indicators (rows 86–97)", () => {
    for (const num of [86, 87, 88, 92, 93, 94]) {
      const row = NFHS_INDICATORS.find((i) => i.num === num);
      expect(row?.label.startsWith("Women —")).toBe(true);
    }
    for (const num of [89, 90, 91, 95, 96, 97]) {
      const row = NFHS_INDICATORS.find((i) => i.num === num);
      expect(row?.label.startsWith("Men —")).toBe(true);
    }
  });

  it("computes delta polarity tone accurately", () => {
    const higherGood = NFHS_INDICATORS.find((i) => i.polarity === "higher_better" && i.delta !== null && i.delta > 0);
    expect(higherGood).toBeDefined();
    expect(getDeltaTone(higherGood!)).toBe("good");

    const lowerBad = NFHS_INDICATORS.find((i) => i.polarity === "lower_better" && i.delta !== null && i.delta > 0);
    expect(lowerBad).toBeDefined();
    expect(getDeltaTone(lowerBad!)).toBe("bad");

    const suppressed = NFHS_INDICATORS.find((i) => i.suppressed)!;
    expect(getDeltaTone(suppressed)).toBe("neutral");

    expect(getHighlightIndicators().length).toBeGreaterThanOrEqual(10);

    // Protective & care-seeking indicators must always be higher_better
    for (const num of [34, 62, 63, 64, 66]) {
      const row = NFHS_INDICATORS.find((i) => i.num === num);
      expect(row?.polarity, `indicator #${num}`).toBe("higher_better");
    }
  });
});
