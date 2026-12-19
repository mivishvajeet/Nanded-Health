import { describe, expect, it } from "vitest";
import mainSrc from "../main.tsx?raw";
import css from "../styles.css?raw";

describe("MapLibre CSS cascade regression guard", () => {
  it("imports maplibre-gl CSS before local styles.css in src/main.tsx", () => {
    const maplibreIdx = mainSrc.indexOf("maplibre-gl/dist/maplibre-gl.css");
    const stylesIdx = mainSrc.indexOf("./styles.css");

    expect(maplibreIdx).toBeGreaterThan(-1);
    expect(stylesIdx).toBeGreaterThan(-1);
    expect(maplibreIdx).toBeLessThan(stylesIdx);
  });

  it("uses higher-specificity absolute fill sizing on .map-stage > .map", () => {
    expect(css).toMatch(/\.map-stage\s*>\s*\.map\s*\{[^}]*position:\s*absolute/s);
    expect(css).toMatch(/\.map-stage\s*>\s*\.map\s*\{[^}]*height:\s*100%/s);
    expect(css).toMatch(/\.map-stage\s*>\s*\.map\s*\{[^}]*width:\s*100%/s);
  });

  it("keeps map top toolbar clear of top-right navigation controls and legend above attribution", () => {
    expect(css).toMatch(/\.map-top\s*\{[^}]*right:\s*54px/s);
    expect(css).toMatch(/\.legend\s*\{[^}]*bottom:\s*30px/s);
  });
});
