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
  const mobileNav=useRef<HTMLElement>(null);
  useEffect(()=>{
    if(!menuOpen)return;
    const links=()=>Array.from(mobileNav.current?.querySelectorAll<HTMLAnchorElement>("a[href]")??[]);
    links()[0]?.focus();
    const key=(event:KeyboardEvent)=>{
      if(event.key==="Escape"){event.preventDefault();setMenuOpen(false);menuTrigger.current?.focus();return}
      if(event.key!=="Tab")return;
      const targets=[menuTrigger.current,...links()].filter((el):el is HTMLButtonElement|HTMLAnchorElement=>!!el&&el.getClientRects().length>0);
      if(!targets.length)return;
      const active=targets.indexOf(document.activeElement as HTMLButtonElement|HTMLAnchorElement);
      if(active<0||(!event.shiftKey&&active===targets.length-1)||(event.shiftKey&&active===0)){event.preventDefault();targets[event.shiftKey?targets.length-1:0].focus()}
    };
    const resize=()=>{if(menuTrigger.current&&!menuTrigger.current.getClientRects().length)setMenuOpen(false)};
    document.addEventListener("keydown",key);window.addEventListener("resize",resize);
    return()=>{document.removeEventListener("keydown",key);window.removeEventListener("resize",resize)};
  },[menuOpen]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(()=>{
    if(!menuOpen)return;
    const previous=document.body.style.overflow;
    document.body.style.overflow="hidden";
    return()=>{if(document.body.style.overflow==="hidden")document.body.style.overflow=previous};
  },[menuOpen]);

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
            <div className="header-subtitle">Dewsbury · Independent</div>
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
          ref={mobileNav}
          id="mobile-nav"
          className="mobile-nav"
          aria-label="Mobile navigation"
        >
          <div className="mobile-nav-inner">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={()=>{setMenuOpen(false);requestAnimationFrame(()=>document.getElementById("main-content")?.focus())}}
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
            onClick={() => {setMenuOpen(false);menuTrigger.current?.focus()}}
            aria-label="Close menu"
            tabIndex={-1}
          />
        </nav>
      )}
    </header>
  );
}
