import {HeaderLogo} from "./icons";
export function Hero() {
 return <section className="hero" id="home" aria-label="Welcome to Zakaria AI">
 <div className="hero-inner">
 <span className="hero-location">Savile Town · Dewsbury</span>
 <div className="zakaria-hero-mark"><HeaderLogo/></div>
 <p className="zakaria-greeting" lang="ar" dir="rtl">السلام عليكم</p>
 <h1 className="hero-heading">A place to begin</h1>
 <p className="hero-subtitle">Learn, reflect and prepare for everyday Deen.</p>
 <p className="zakaria-hero-note">An independent learning companion inspired by Zakaria Masjid &amp; Education Centre.</p>
 </div></section>;
}
