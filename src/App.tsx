import { useEffect, useState } from "react";
import { SiteHeader } from "./components/SiteHeader";
import { navigateTo, useHashRoute } from "./lib/router";
import { AboutPage } from "./pages/AboutPage";
import { CaseStudiesPage } from "./pages/CaseStudiesPage";
import { DiseasesPage } from "./pages/DiseasesPage";
import { EducationPage } from "./pages/EducationPage";
import { FacilitiesPage } from "./pages/FacilitiesPage";
import { HomePage } from "./pages/HomePage";
import { IndicatorsPage } from "./pages/IndicatorsPage";
import { MapPage } from "./pages/MapPage";
import { NutritionPage } from "./pages/NutritionPage";
import { ResourcesPage } from "./pages/ResourcesPage";
import type { Lang } from "./types/atlas";

export default function App() {
  const [lang, setLang] = useState<Lang>("en");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const { route, params } = useHashRoute();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const renderPage = () => {
    switch (route) {
      case "map":
        return <MapPage lang={lang} theme={theme} params={params} />;
      case "indicators":
        return <IndicatorsPage lang={lang} />;
      case "facilities":
        return <FacilitiesPage lang={lang} />;
      case "diseases":
        return <DiseasesPage lang={lang} />;
      case "case-studies":
        return <CaseStudiesPage lang={lang} theme={theme} />;
      case "nutrition":
        return <NutritionPage lang={lang} />;
      case "education":
        return <EducationPage lang={lang} />;
      case "resources":
        return <ResourcesPage lang={lang} />;
      case "about":
        return <AboutPage lang={lang} />;
      case "home":
      default:
        return <HomePage lang={lang} theme={theme} />;
    }
  };

  return (
    <div className={route === "map" ? "app-shell map-mode" : "app-shell"}>
      <SiteHeader
        route={route}
        lang={lang}
        theme={theme}
        onToggleLang={() => setLang((prev) => (prev === "en" ? "mr" : "en"))}
        onToggleTheme={() => setTheme((prev) => (prev === "light" ? "dark" : "light"))}
      />

      <main className="app-main">{renderPage()}</main>

      <footer className="site-footer">
        <div className="footer-left">
          <strong>{lang === "en" ? "Nanded Health Atlas" : "नांदेड आरोग्य नकाशा"}</strong>
          <span>{lang === "en" ? "Public sources only · No patient records" : "केवळ सार्वजनिक स्रोत"}</span>
        </div>
        <div className="footer-links">
          <button type="button" onClick={() => navigateTo("resources")}>
            {lang === "en" ? "Sources & Resources" : "स्रोत"}
          </button>
          <button type="button" onClick={() => navigateTo("case-studies")}>
            {lang === "en" ? "Case Studies" : "केस स्टडी"}
          </button>
          <button type="button" onClick={() => navigateTo("about")}>
            {lang === "en" ? "About & Methodology" : "कार्यपद्धती"}
          </button>
        </div>
      </footer>
    </div>
  );
}
