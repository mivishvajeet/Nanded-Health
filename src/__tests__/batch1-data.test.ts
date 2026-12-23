import { describe, expect, it } from "vitest";
import nfhs6Doc from "../../data/curated/indicators/nfhs6-nanded-provisional.json";
import hmisDoc from "../../data/curated/activity/nanded-hmis-2017-19.json";
import gmcRtiDoc from "../../data/curated/facilities/gmc-nanded-rti-2025-26.json";
import supportDoc from "../../data/curated/context/nanded-support-layers.json";
import sourcesDoc from "../../data/catalog/sources.json";

describe("Batch 1 datasets (NFHS-6 provisional, HMIS, GMC 2025-26, WASH/context, PubMed)", () => {
  it("preserves NFHS-6 provisional status, 93 Nanded indicators, 74 4-round benchmarks, and #7 insurance conflict", () => {
    expect(nfhs6Doc.verification_status).toBe("provisional_secondary_compilation");
    expect(nfhs6Doc.indicator_count).toBe(93);
    expect(nfhs6Doc.indicators).toHaveLength(93);
    expect(nfhs6Doc.state_india_four_round_benchmarks).toHaveLength(74);

    const ins = nfhs6Doc.indicators.find((r) => r.num === 7);
    expect(ins?.nfhs5_in_nfhs6_sheet).toBe(18.8);
    expect(ins?.nfhs6_2023_24).toBe(16.3);
    expect(ins?.discrepancy_note).toContain("15.7%");
  });

  it("keeps historical HMIS FY 2017-19 paired rows and explicit FBMDR & hysterectomy DQ flags", () => {
    expect(hmisDoc.indicator_count).toBe(54);
    expect(hmisDoc.indicators).toHaveLength(54);

    const opdTotal = hmisDoc.indicators.find((r) => r.num === 172);
    expect(opdTotal?.nanded_2018_19).toBe(2199314);
    const fbmdr = hmisDoc.indicators.find((r) => r.num === 69);
    expect(fbmdr?.nanded_2018_19).toBe(0);
    expect(fbmdr?.dq_note).toBeTruthy();
    const hyst = hmisDoc.indicators.find((r) => r.num === 178);
    expect(hyst?.nanded_2017_18).toBe(26.3);
    expect(hyst?.nanded_2018_19).toBe(0.1);
    expect(hyst?.dq_note).toBeTruthy();
  });

  it("verifies GMC Nanded Blood Centre Form 26G, RTI budget arithmetic, and zero personal names", () => {
    const bb = gmcRtiDoc.blood_centre_license;
    expect(bb.licence_no).toBe("BBF28C2025MH000072");
    expect(bb.valid_from).toBe("2026-01-22");
    expect(bb.valid_to).toBe("2031-01-21");
    expect(bb.authorized_components).toHaveLength(6);
    expect(bb.competent_staff_counts.total).toBe(
      bb.competent_staff_counts.medical_officers +
        bb.competent_staff_counts.blood_centre_technicians +
        bb.competent_staff_counts.technical_supervisors +
        bb.competent_staff_counts.registered_nurses
    );

    const fy23 = gmcRtiDoc.budget_inr_thousands.fy_2023_24_full_year;
    expect(fy23.total_sanctioned - fy23.total_spent).toBe(fy23.total_unspent_surrendered);
    expect(gmcRtiDoc.budget_inr_thousands.fy_2024_25_apr_to_nov.sickle_cell_unit_2210_e016.materials_supplies).toBe(0);
    expect(JSON.stringify(gmcRtiDoc)).not.toMatch(/डॉ\.\s|salary|pay_scale/i);
  });

  it("verifies 285 Nanded support/context points inside LGD bounds with no leaked PII and 10 PubMed PMIDs", () => {
    expect(supportDoc.total_count).toBe(285);
    expect(supportDoc.points).toHaveLength(285);
    expect(supportDoc.zero_coverage_checked).toMatchObject({
      Bhuvan_SISDP_Anganwadis: 0,
      GatiShakti_Palna_Creches: 0,
    });

    const sumLayers = Object.values(supportDoc.counts_by_layer).reduce((a, b) => a + b, 0);
    expect(sumLayers).toBe(285);

    const validLgd = new Set(Array.from({ length: 16 }, (_, i) => String(4095 + i)));
    for (const p of supportDoc.points) {
      expect(validLgd.has(String(p.subdt_lgd))).toBe(true);
      expect(p.lon).toBeGreaterThanOrEqual(76.8);
      expect(p.lon).toBeLessThanOrEqual(78.5);
      expect(p.lat).toBeGreaterThanOrEqual(18.2);
      expect(p.lat).toBeLessThanOrEqual(20.0);
      expect("contact_number" in p).toBe(false);
      expect("postal_address1" in p).toBe(false);
    }

    const pubmed = sourcesDoc.sources.filter((s) => s.source_id.startsWith("PUBMED-"));
    expect(pubmed).toHaveLength(10);
  });
});
