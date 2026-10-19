import { HeaderLogo } from "./icons";

export type NavSection = "home" | "explore" | "about";

interface HeaderProps {
  active: NavSection;
  onNavigate: (section: NavSection) => void;
}

export function Header({ active, onNavigate }: HeaderProps) {
  const navItems: { id: NavSection; label: string }[] = [
    { id: "home", label: "Home" },
    { id: "explore", label: "Explore" },
    { id: "about", label: "About" },
  ];

  return (
    <header className="header" role="banner">
      <div className="header-inner">
        <button
          className="header-brand"
          onClick={() => onNavigate("home")}
          aria-label="Zakaria AI — Home"
        >
          <span className="header-logo">
            <HeaderLogo />
          </span>
          <span>
            <div className="header-title">Zakaria AI</div>
            <div className="header-subtitle">Dewsbury</div>
          </span>
        </button>
        <nav className="header-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`header-nav-btn ${active === item.id ? "active" : ""}`}
              onClick={() => onNavigate(item.id)}
              aria-current={active === item.id ? "page" : undefined}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}
