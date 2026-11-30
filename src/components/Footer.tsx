import { Link } from "react-router-dom";
import { navItems } from "../data/site-nav";
import {HeaderLogo} from "./icons";

export function Footer() {
  return (
    <footer className="footer" role="contentinfo">
      <div className="footer-inner">
        <div className="footer-brand">
          <div className="zakaria-footer-mark"><HeaderLogo/></div><p className="footer-title">Zakaria AI</p>
          <p className="footer-loc">Savile Town, Dewsbury, West Yorkshire</p><p><a className="zakaria-official-link" href="https://zakariamasjid.org.uk/" target="_blank" rel="noopener noreferrer">Visit the official masjid website</a></p>
        </div>
        <nav className="footer-nav" aria-label="Footer navigation">
          {navItems.map((item) => (
            <Link key={item.path} to={item.path} className="footer-nav-link">
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <p className="footer-disclaimer">
        A digital companion concept for the Zakaria community. Not an Imam,
        Mufti, or scholar. Not officially endorsed by Zakaria Masjid. Verified
        local details must be confirmed with the masjid directly.
      </p>
    </footer>
  );
}
