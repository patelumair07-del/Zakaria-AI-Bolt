import { useEffect, useState, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { HeaderLogo, MenuIcon, CloseIcon, SunIcon, MoonIcon } from "./icons";
import { recordVisit } from "../features/rc39/recentNavigation";
import { navItems } from "../data/site-nav";
import { useTheme } from "../features/theme/use-theme";

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  useEffect(()=>{try{recordVisit(window.localStorage,location.pathname,location.hash)}catch{}},[location.pathname,location.hash]);
  const menuTrigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(!menuOpen)return;const key=(event:KeyboardEvent)=>{if(event.key==="Escape"){event.preventDefault();setMenuOpen(false);menuTrigger.current?.focus()}};document.addEventListener("keydown",key);return()=>document.removeEventListener("keydown",key)},[menuOpen]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <header className="header" role="banner">
      <a className="rc39-skip" href="#main-content" onClick={event=>{const main=document.getElementById("main-content");if(main){event.preventDefault();setMenuOpen(false);main.focus();main.scrollIntoView({block:"start"})}}}>Skip to main content</a>
      <div className="header-inner">
        <Link to="/" className="header-brand" aria-label="Zakaria AI — Home">
          <span className="header-logo">
            <HeaderLogo />
          </span>
          <span>
            <div className="header-title">Zakaria AI</div>
            <div className="header-subtitle">Dewsbury</div>
          </span>
        </Link>

        <div className="header-actions">
          <button
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
            title={theme === "light" ? "Dark mode" : "Light mode"}
          >
            {theme === "light" ? <MoonIcon /> : <SunIcon />}
          </button>
          <button
            ref={menuTrigger}
            className="icon-btn header-menu-btn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>

        <nav className="header-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `header-nav-btn ${isActive ? "active" : ""}`
              }
              end={item.path === "/"}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav"
          className="mobile-nav"
          aria-label="Mobile navigation"
        >
          <div className="mobile-nav-inner">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `mobile-nav-btn ${isActive ? "active" : ""}`
                }
                end={item.path === "/"}
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          <button
            className="mobile-nav-backdrop"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
            tabIndex={-1}
          />
        </nav>
      )}
    </header>
  );
}
