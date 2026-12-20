import { buildFacilityIconSvg } from "../lib/mapIcons";
import type { FacilityCategory } from "../types/atlas";

interface FacilityIconProps {
  category: FacilityCategory;
  size?: number;
  className?: string;
}

export function FacilityIcon({ category, size = 16, className = "" }: FacilityIconProps) {
  const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    buildFacilityIconSvg(category, size * 2)
  )}`;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={className ? `fac-svg-icon ${className}` : "fac-svg-icon"}
      draggable={false}
    />
  );
}
