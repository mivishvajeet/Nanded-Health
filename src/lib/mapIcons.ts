import type { Map as MapLibreMap } from "maplibre-gl";
import type { FacilityCategory } from "../types/atlas";

export const FACILITY_ICON_ID_PREFIX = "atlas-icon-";

export function getFacilityIconId(category: FacilityCategory): string {
  return `${FACILITY_ICON_ID_PREFIX}${category}`;
}

/**
 * Distinct, high-contrast public-health map icons (36x36 viewBox, white halo
 * stroke so every silhouette pops cleanly on both light and dark vector tiles).
 */
export function buildFacilityIconSvg(category: FacilityCategory, size = 36): string {
  const s = `xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 36"`;

  switch (category) {
    case "medical_college":
      // Double-ringed crimson shield with classical pillar / medical cross crest
      return `<svg ${s}>
        <circle cx="18" cy="18" r="16.2" fill="#fdfbf5" stroke="#8c2323" stroke-width="2.2"/>
        <polygon points="18,4.2 29.8,9.8 29.8,21.5 18,31.2 6.2,21.5 6.2,9.8" fill="#8c2323"/>
        <path d="M10 13.5 L18 8.8 L26 13.5 Z" fill="#fff"/>
        <rect x="11.2" y="14.6" width="2.2" height="8" rx="0.5" fill="#fff"/>
        <rect x="16.9" y="14.6" width="2.2" height="8" rx="0.5" fill="#fff"/>
        <rect x="22.6" y="14.6" width="2.2" height="8" rx="0.5" fill="#fff"/>
        <rect x="10" y="23.2" width="16" height="2" rx="0.5" fill="#fff"/>
      </svg>`;

    case "district_hospital":
      // Bold crimson rounded square with classic white medical cross
      return `<svg ${s}>
        <rect x="3.5" y="3.5" width="29" height="29" rx="7" fill="#a83226" stroke="#fff" stroke-width="2.6"/>
        <rect x="15.2" y="9" width="5.6" height="18" rx="1.2" fill="#fff"/>
        <rect x="9" y="15.2" width="18" height="5.6" rx="1.2" fill="#fff"/>
      </svg>`;

    case "women_hospital":
      // Berry-rose circle with heart + tiny white cross
      return `<svg ${s}>
        <circle cx="18" cy="18" r="14.5" fill="#b8456c" stroke="#fff" stroke-width="2.6"/>
        <path d="M18 26.8 C18 26.8 9.2 21.1 9.2 14.9 C9.2 11.7 11.6 9.5 14.4 9.5 C16.1 9.5 17.4 10.4 18 11.6 C18.6 10.4 19.9 9.5 21.6 9.5 C24.4 9.5 26.8 11.7 26.8 14.9 C26.8 21.1 18 26.8 18 26.8 Z" fill="#fff"/>
        <rect x="16.8" y="13.4" width="2.4" height="7" rx="0.5" fill="#b8456c"/>
        <rect x="14.5" y="15.7" width="7" height="2.4" rx="0.5" fill="#b8456c"/>
      </svg>`;

    case "sdh":
      // Warm amber rounded square with unmistakable bold "H"
      return `<svg ${s}>
        <rect x="4.5" y="4.5" width="27" height="27" rx="6" fill="#c45a28" stroke="#fff" stroke-width="2.6"/>
        <path d="M11.5 9.5 H15.2 V16.2 H20.8 V9.5 H24.5 V26.5 H20.8 V19.6 H15.2 V26.5 H11.5 Z" fill="#fff"/>
      </svg>`;

    case "chc_rh":
      // Deep-teal diamond-octagon badge with crisp white cross
      return `<svg ${s}>
        <polygon points="12,4 24,4 32,12 32,24 24,32 12,32 4,24 4,12" fill="#1e6e6c" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="15.4" y="10.2" width="5.2" height="15.6" rx="1" fill="#fff"/>
        <rect x="10.2" y="15.4" width="15.6" height="5.2" rx="1" fill="#fff"/>
      </svg>`;

    case "phc":
      // Forest-green clinic house (pitched roof) with white medical cross
      return `<svg ${s}>
        <path d="M18 4 L31.5 14.5 V29.5 C31.5 30.8 30.5 31.8 29.2 31.8 H6.8 C5.5 31.8 4.5 30.8 4.5 29.5 V14.5 Z" fill="#2e6f40" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="15.7" y="14.5" width="4.6" height="12.5" rx="0.9" fill="#fff"/>
        <rect x="11.75" y="18.45" width="12.5" height="4.6" rx="0.9" fill="#fff"/>
      </svg>`;

    case "urban_centre":
      // Slate-teal flat-roofed city clinic building with cross
      return `<svg ${s}>
        <rect x="6" y="7" width="24" height="24" rx="4" fill="#2a6b7d" stroke="#fff" stroke-width="2.5"/>
        <rect x="11.5" y="4" width="13" height="4.5" rx="1.2" fill="#2a6b7d" stroke="#fff" stroke-width="2"/>
        <rect x="15.7" y="12.2" width="4.6" height="12.8" rx="0.9" fill="#fff"/>
        <rect x="11.6" y="16.3" width="12.8" height="4.6" rx="0.9" fill="#fff"/>
      </svg>`;

    case "blood_bank":
      // Unmistakable ruby blood drop with tiny crisp white cross
      return `<svg ${s}>
        <path d="M18 3.2 C18 3.2 6.8 15.2 6.8 22.3 C6.8 28.4 11.8 32.8 18 32.8 C24.2 32.8 29.2 28.4 29.2 22.3 C29.2 15.2 18 3.2 18 3.2 Z" fill="#8f1d3e" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="16.1" y="16.4" width="3.8" height="10.4" rx="0.8" fill="#fff"/>
        <rect x="12.8" y="19.7" width="10.4" height="3.8" rx="0.8" fill="#fff"/>
      </svg>`;

    case "directory_hospital":
      // Slate-blue rounded square with thin "H"
      return `<svg ${s}>
        <rect x="6" y="6" width="24" height="24" rx="5.5" fill="#4f647a" stroke="#fff" stroke-width="2.5"/>
        <path d="M12.5 11.5 H15.6 V16.4 H20.4 V11.5 H23.5 V24.5 H20.4 V19.3 H15.6 V24.5 H12.5 Z" fill="#fff"/>
      </svg>`;

    case "subcentre":
      // Compact leafy-sage health hut / cottage dot
      return `<svg ${s}>
        <path d="M18 6.5 L29.5 15.5 V27.5 C29.5 28.8 28.5 29.8 27.2 29.8 H8.8 C7.5 29.8 6.5 28.8 6.5 27.5 V15.5 Z" fill="#579462" stroke="#fff" stroke-width="2.8" stroke-linejoin="round"/>
        <circle cx="18" cy="20.5" r="3.4" fill="#fff"/>
      </svg>`;

    case "other":
    default:
      // Neutral stone diamond badge
      return `<svg ${s}>
        <polygon points="18,4 32,18 18,32 4,18" fill="#6f7368" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>
        <circle cx="18" cy="18" r="4.2" fill="#fff"/>
      </svg>`;
  }
}

export const ALL_FACILITY_CATEGORIES: FacilityCategory[] = [
  "medical_college",
  "district_hospital",
  "women_hospital",
  "sdh",
  "chc_rh",
  "phc",
  "urban_centre",
  "subcentre",
  "blood_bank",
  "directory_hospital",
  "other",
];

function loadSvgAsImage(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

/**
 * Registers all custom facility SVG icons onto a MapLibre map instance.
 * Safe to re-run after map.setStyle() because it skips already-loaded IDs.
 */
export function buildAnganwadiIconSvg(size = 36): string {
  const s = `xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 36"`;
  // Warm saffron-amber courtyard house with tiny heart/child circle
  return `<svg ${s}>
    <path d="M18 5 L30.5 15 V28.5 C30.5 29.8 29.5 30.8 28.2 30.8 H7.8 C6.5 30.8 5.5 29.8 5.5 28.5 V15 Z" fill="#d4721f" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="18" cy="17.2" r="3.1" fill="#fff"/>
    <path d="M12.2 26.2 C12.2 22.8 14.8 21 18 21 C21.2 21 23.8 22.8 23.8 26.2 Z" fill="#fff"/>
  </svg>`;
}

export async function registerFacilityMapIcons(map: MapLibreMap): Promise<void> {
  await Promise.all([
    ...ALL_FACILITY_CATEGORIES.map(async (cat) => {
      const id = getFacilityIconId(cat);
      if (map.hasImage(id)) return;
      try {
        const img = await loadSvgAsImage(buildFacilityIconSvg(cat, 72));
        if (!map.hasImage(id)) {
          map.addImage(id, img, { pixelRatio: 2 });
        }
      } catch {
        // Ignore gracefully if image decoding fails in headless test envs
      }
    }),
    (async () => {
      const id = "atlas-icon-anganwadi";
      if (map.hasImage(id)) return;
      try {
        const img = await loadSvgAsImage(buildAnganwadiIconSvg(72));
        if (!map.hasImage(id)) {
          map.addImage(id, img, { pixelRatio: 2 });
        }
      } catch {
        // Ignore gracefully
      }
    })(),
  ]);
}
