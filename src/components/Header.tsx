import { useEffect, useRef, useState } from "react";
import { nextMobileMenuOpen } from "../features/navigation/mobile-menu-state";
import type { InterfaceLanguage } from "../features/interface-language";
import { TAB_GROUPS, tabPath, type NavSection } from "../features/navigation/full-tabs";
import { MAIN_PAGES } from "../features/navigation/main-pages";
import { HeaderLogo } from "./icons";

export type { NavSection } from "../features/navigation/full-tabs";
interface HeaderProps {
  active: NavSection;
  language: InterfaceLanguage;
  onLanguageChange: (language: InterfaceLanguage) => void;
  onNavigate: (page: NavSection) => void;
}

/** Exact primary labels from the project owner's header reference. */
const QUICK_LINKS = MAIN_PAGES;
const PRIMARY_QUICK_LINK_IDS = new Set<NavSection>(["chat", "daily-deen", "explore", "updates"]);
export function Header({ active, onNavigate, language, onLanguageChange }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<"cream" | "forest">(() => {
    try { return window.localStorage.getItem("zakaria-ai-theme") === "forest" ? "forest" : "cream"; }
    catch { return "cream"; }
  });
  const mobileNavRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const moreNavRef = useRef<HTMLDetailsElement>(null);
  const moreSummaryRef = useRef<HTMLElement>(null);
  useEffect(() => {
    document.documentElement.dataset.zakariaTheme = theme;
    try { window.localStorage.setItem("zakaria-ai-theme", theme); } catch { /* session theme still works */ }
  }, [theme]);
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setMobileMenuOpen(current => nextMobileMenuOpen(current, "escape"));
      menuButtonRef.current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (mobileNavRef.current?.contains(event.target as Node)) return;
      setMobileMenuOpen(current => nextMobileMenuOpen(current, "outside"));
    };
    const breakpoint = window.matchMedia("(min-width: 761px)");
    const onResize = () => {
      if (breakpoint.matches) setMobileMenuOpen(current => nextMobileMenuOpen(current, "desktop"));
    };
    onResize();
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    breakpoint.addEventListener("change", onResize);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      breakpoint.removeEventListener("change", onResize);
    };
  }, [mobileMenuOpen]);
  useEffect(() => { setMobileMenuOpen(false); }, [active]);
  useEffect(() => {
    if (moreNavRef.current) moreNavRef.current.open = false;
  }, [active]);
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      const more = moreNavRef.current;
      if (more?.open && !more.contains(event.target as Node)) more.open = false;
    };
    const closeEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && moreNavRef.current?.open) {
        moreNavRef.current.open = false;
        moreSummaryRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeEscape);
    };
  }, []);
  const navigateFromMenu = (section: NavSection) => {
    setMobileMenuOpen(current => nextMobileMenuOpen(current, "navigate"));
    onNavigate(section);
    // The selected link becomes hidden when the mobile directory closes.
    // Return focus to its persistent trigger so keyboard users retain context.
    menuButtonRef.current?.focus();
  };
  const navigateFromMoreMenu = (section: NavSection) => {
    onNavigate(section);
    if (moreNavRef.current) moreNavRef.current.open = false;
    // The selected link is hidden when the native disclosure closes.
    moreSummaryRef.current?.focus();
  };
  return <header ref={mobileNavRef} className="header zakaria-site-header" role="banner">
    <div className="header-inner zakaria-topbar">
      <a className="header-brand" href={tabPath("home")} onClick={e => { e.preventDefault(); onNavigate("home"); }} aria-label="Zakaria AI home">
        <span className="header-logo"><HeaderLogo /></span>
        <span className="header-wordmark"><span className="header-title">Zakaria AI</span><span className="header-subtitle">A companion for the Deen</span></span>
      </a>
      <nav className="quick-links-nav" aria-label="Seven main pages">
        <a className={`quick-link ${active === "home" ? "selected" : ""}`} href={tabPath("home")}
          aria-current={active === "home" ? "page" : undefined}
          onClick={event => { event.preventDefault(); onNavigate("home"); }}>Home</a>
        {QUICK_LINKS.filter(({ id }) => PRIMARY_QUICK_LINK_IDS.has(id)).map(({id, label, urdu}) => <a key={id} href={tabPath(id)}
          aria-current={active === id ? "page" : undefined}
          className={`quick-link ${active === id ? "selected" : ""} ${id === "chat" ? "v149-chat-link" : ""}`}
          lang={language === "ur" ? "ur" : "en"}
          onClick={event => { event.preventDefault(); onNavigate(id); }}>
          {language === "ur" ? urdu : label}
        </a>)}
        <details className="v149-more-nav" ref={moreNavRef}>
          <summary ref={moreSummaryRef}>More <span aria-hidden="true">⌄</span></summary>
          <div className="v149-more-links">
            {QUICK_LINKS.filter(({ id }) => !PRIMARY_QUICK_LINK_IDS.has(id)).map(({id, label, urdu}) =>
              <a key={id} href={tabPath(id)} aria-current={active === id ? "page" : undefined}
                className={active === id ? "selected" : ""}
                lang={language === "ur" ? "ur" : "en"}
                onClick={event => { event.preventDefault(); navigateFromMoreMenu(id); }}>
                {language === "ur" ? urdu : label}
              </a>)}
            <a href={tabPath("learning-goals")} aria-current={active === "learning-goals" ? "page" : undefined}
              onClick={event => { event.preventDefault(); navigateFromMoreMenu("learning-goals"); }}>Student Study Hub</a>
            <a href={tabPath("account")} aria-current={active === "account" ? "page" : undefined}
              onClick={event => { event.preventDefault(); navigateFromMoreMenu("account"); }}>My Account</a>
          </div>
        </details>
      </nav>
      <div className="zakaria-header-actions">
        <button type="button" className="zakaria-language-btn" lang={language === "ur" ? "en" : "ur"}
          aria-label={language === "ur" ? "Switch to English" : "اردو میں پڑھیں"}
          onClick={() => onLanguageChange(language === "en" ? "ur" : "en")}>{language === "ur" ? "English" : "اردو"}</button>
        <button type="button" className="zakaria-theme-btn" aria-pressed={theme === "forest"}
          onClick={() => setTheme(current => current === "cream" ? "forest" : "cream")}
          aria-label={theme === "forest" ? "Switch to cream theme" : "Switch to forest theme"}>☾ Theme</button>
        <div className="mobile-nav-toggle-wrap"><button ref={menuButtonRef} type="button" className="mobile-page-toggle"
          aria-expanded={mobileMenuOpen} aria-controls="mobile-page-directory"
          onClick={() => setMobileMenuOpen(current => nextMobileMenuOpen(current, "toggle"))}>
          <span aria-hidden="true">{mobileMenuOpen ? "✕" : "☰"}</span>{mobileMenuOpen ? "Close" : "Pages"}</button></div>
      </div>
    </div>
    <nav id="mobile-page-directory" className="mobile-pages-menu" aria-label="All Zakaria AI pages" hidden={!mobileMenuOpen}>
      <div className="mobile-pages-menu-inner">
        <p className="mobile-pages-hint">Main pages</p>
        <div className="mobile-pages-list main-pages-list">
          {QUICK_LINKS.map(({id,label,urdu}) => <a key={id} href={tabPath(id)}
            aria-current={active === id ? "page" : undefined}
            className={`mobile-page-link ${active === id ? "active" : ""}`}
            onClick={event => { event.preventDefault(); navigateFromMenu(id); }}>{language === "ur" ? urdu : label}</a>)}
        </div>
        <details className="v149-mobile-more">
          <summary>All tools and resources <span aria-hidden="true">⌄</span></summary>
          <p className="mobile-pages-hint zakaria-more-tools-hint">More Deen tools</p>
          {TAB_GROUPS.map(group => <section className="mobile-pages-group" key={group.id} aria-labelledby={`mobile-group-${group.id}`}>
            <h2 id={`mobile-group-${group.id}`}>{group.label}</h2>
            <div className="mobile-pages-list">
              {group.tabs.map(tab => <a key={tab.id} href={tabPath(tab.id)}
                aria-current={active === tab.id ? "page" : undefined}
                className={`mobile-page-link ${active === tab.id ? "active" : ""}`}
                onClick={event => { event.preventDefault(); navigateFromMenu(tab.id); }}>
                <span aria-hidden="true">{tab.icon}</span><span>{tab.label}</span></a>)}
            </div>
          </section>)}
        </details>
      </div>
    </nav>
  </header>;
}
