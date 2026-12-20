import nfhsRaw from "../../data/curated/indicators/nfhs5-nanded.json";
import type { NfhsDocument, NfhsGroup, NfhsIndicator } from "../types/atlas";

export const NFHS_DOC = nfhsRaw as NfhsDocument;
export const NFHS_INDICATORS: NfhsIndicator[] = NFHS_DOC.indicators;

export const NFHS_GROUP_META: { id: NfhsGroup; en: string; mr: string }[] = [
  { id: "maternal_care", en: "Maternal care", mr: "माता आरोग्य" },
  { id: "nutrition_anaemia", en: "Nutrition & anaemia", mr: "पोषण व अ‍ॅनिमिया" },
  { id: "immunisation_child_health", en: "Immunisation", mr: "लसीकरण व बालआरोग्य" },
  { id: "ncd_screening_risk", en: "NCDs & risk", mr: "असंसर्गजन्य रोग" },
  { id: "household_insurance", en: "Water, fuel & insurance", mr: "पाणी, इंधन व विमा" },
  { id: "family_planning", en: "Family planning", mr: "कुटुंब नियोजन" },
  { id: "demographics_vital", en: "Vital stats", mr: "लोकसंख्या व नोंदणी" },
  { id: "all", en: "All 104", mr: "सर्व १०४" },
];

export function getDeltaTone(ind: NfhsIndicator): "good" | "bad" | "neutral" {
  if (ind.delta === null || ind.delta === 0) return "neutral";
  if (ind.polarity === "neutral") return "neutral";
  if (ind.polarity === "higher_better") return ind.delta > 0 ? "good" : "bad";
  return ind.delta < 0 ? "good" : "bad";
}

export function getHighlightIndicators(): NfhsIndicator[] {
  const nums = [33, 42, 43, 49, 73, 74, 81, 84, 12, 9, 10, 102];
  return nums
    .map((n) => NFHS_INDICATORS.find((i) => i.num === n))
    .filter((x): x is NfhsIndicator => Boolean(x));
}
