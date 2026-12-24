import { useState } from "react";
import { ChevronDown, Cross, Languages, Menu, Moon, Sun, X } from "lucide-react";
import { navigateTo, type AppRoute } from "../lib/router";
import type { Lang } from "../types/atlas";

interface SiteHeaderProps {
  route: AppRoute;
  lang: Lang;
  theme: "light" | "dark";
  onToggleLang: () => void;
  onToggleTheme: () => void;
}

const PRIMARY_NAV: { route: AppRoute; en: string; mr: string }[] = [
  { route: "home", en: "Home", mr: "मुख्यपृष्ठ" },
  { route: "map", en: "Explore Map", mr: "नकाशा" },
  { route: "indicators", en: "Indicators", mr: "निर्देशक" },
  { route: "case-studies", en: "Case Studies", mr: "केस स्टडी" },
  { route: "resources", en: "Resources", mr: "स्रोत" },
];

const MORE_NAV: { route: AppRoute; en: string; mr: string }[] = [
  { route: "facilities", en: "Healthcare Infrastructure", mr: "आरोग्य सुविधा" },
  { route: "diseases", en: "Disease & Surveillance", mr: "रोग व निगराणी" },
  { route: "nutrition", en: "Anganwadi & Nutrition", mr: "अंगणवाडी व पोषण" },
  { route: "education", en: "Medical Education", mr: "वैद्यकीय शिक्षण" },
  { route: "about", en: "About & Methodology", mr: "माहिती व कार्यपद्धती" },
];

export function SiteHeader({
  route,
  lang,
  theme,
  onToggleLang,
  onToggleTheme,
}: SiteHeaderProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (r: AppRoute) => {
    setMoreOpen(false);
    setMobileOpen(false);
    navigateTo(r);
  };

  const isMoreActive = MORE_NAV.some((item) => item.route === route);

  return (
    <header className="site-header">
      <button type="button" className="brand" onClick={() => go("home")}>
        <span className="mark">
          <Cross size={18} />
        </span>
        <span>
          <b>{lang === "en" ? "Nanded Health Atlas" : "नांदेड आरोग्य नकाशा"}</b>
          <small>{lang === "en" ? "PUBLIC HEALTH · MAHARASHTRA" : "सार्वजनिक आरोग्य · महाराष्ट्र"}</small>
        </span>
      </button>

      <nav className="site-nav" aria-label="Main navigation">
        {PRIMARY_NAV.map((item) => (
          <button
            key={item.route}
            type="button"
            className={route === item.route ? "nav-link active" : "nav-link"}
            aria-current={route === item.route ? "page" : undefined}
            onClick={() => go(item.route)}
          >
            {lang === "en" ? item.en : item.mr}
          </button>
        ))}

        <div className="nav-more-wrap">
          <button
            type="button"
            className={isMoreActive || moreOpen ? "nav-link active" : "nav-link"}
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((o) => !o)}
          >
            {lang === "en" ? "More" : "अधिक"} <ChevronDown size={13} />
          </button>
          {moreOpen && (
            <div className="nav-dropdown" role="menu">
              {MORE_NAV.map((item) => (
                <button
                  key={item.route}
                  type="button"
                  role="menuitem"
                  className={route === item.route ? "active" : ""}
                  onClick={() => go(item.route)}
                >
                  {lang === "en" ? item.en : item.mr}
                </button>
              ))}
            </div>
          )}
        </div>
      </nav>

      <div className="actions">
        <button
          type="button"
          className="lang"
          aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
          onClick={onToggleTheme}
        >
          {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
        </button>
        <button type="button" className="lang" onClick={onToggleLang}>
          <Languages size={15} />
          <span>{lang === "en" ? "मराठी" : "English"}</span>
        </button>
        <button
          type="button"
          className="menu"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((o) => !o)}
        >
          {mobileOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
      </div>

      {mobileOpen && (
        <nav className="mobile-drawer" aria-label="Mobile navigation">
          {[...PRIMARY_NAV, ...MORE_NAV].map((item) => (
            <button
              key={item.route}
              type="button"
              className={route === item.route ? "active" : ""}
              onClick={() => go(item.route)}
            >
              {lang === "en" ? item.en : item.mr}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
