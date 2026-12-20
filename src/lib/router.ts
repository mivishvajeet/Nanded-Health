import { useEffect, useState } from "react";

export type AppRoute =
  | "home"
  | "map"
  | "indicators"
  | "facilities"
  | "diseases"
  | "case-studies"
  | "nutrition"
  | "education"
  | "resources"
  | "about";

export interface RouteState {
  route: AppRoute;
  params: URLSearchParams;
}

const VALID_ROUTES = new Set<AppRoute>([
  "home",
  "map",
  "indicators",
  "facilities",
  "diseases",
  "case-studies",
  "nutrition",
  "education",
  "resources",
  "about",
]);

export function parseHash(hash: string): RouteState {
  const cleaned = hash.replace(/^#\/?/, "");
  const [rawPath, rawQuery = ""] = cleaned.split("?");
  const seg = rawPath.split("/")[0]?.toLowerCase() || "home";
  const route = VALID_ROUTES.has(seg as AppRoute) ? (seg as AppRoute) : "home";
  return { route, params: new URLSearchParams(rawQuery) };
}

export function buildHash(route: AppRoute, params?: Record<string, string>): string {
  const base = route === "home" ? "#/" : `#/${route}`;
  if (!params || Object.keys(params).length === 0) return base;
  const qs = new URLSearchParams(params).toString();
  return qs ? `${base}?${qs}` : base;
}

export function navigateTo(route: AppRoute, params?: Record<string, string>): void {
  const next = buildHash(route, params);
  if (typeof window !== "undefined") {
    if (window.location.hash !== next) {
      window.location.hash = next;
    } else {
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

export function useHashRoute(): RouteState {
  const [state, setState] = useState<RouteState>(() =>
    typeof window === "undefined"
      ? { route: "home", params: new URLSearchParams() }
      : parseHash(window.location.hash)
  );

  useEffect(() => {
    const onHash = () => setState(parseHash(window.location.hash));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return state;
}
