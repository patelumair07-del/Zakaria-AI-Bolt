import type { InterfaceLanguage } from "../features/interface-language";
import { tabPath } from "../features/navigation/full-tabs";
export function Hero({ language }: { language: InterfaceLanguage }) {
 return <section className="v128-home-hero" id="home" aria-labelledby="v128-hero-heading">
    <div className="v128-hero-copy">
      <p className="v128-overline"><span className="v128-small-dot" aria-hidden="true"/> AN INDEPENDENT DEEN COMPANION <span aria-hidden="true"> · </span> DEWSBURY</p>
      <h1 id="v128-hero-heading" lang={language}>{language === "ur" ? "سیکھیں۔ غور کریں۔ آگے بڑھیں۔" : <>A little more <em>meaning</em> in every day.</>}</h1>
      <p className="v128-lead" lang={language}>{language === "ur" ? "اسلامی تعلیم، غور و فکر اور اپنی رفتار سے آگے بڑھنے کے لیے ایک پُرسکون جگہ۔" : "A thoughtful space for Islamic learning, everyday reflection and finding your own way forward — grounded in care, sources and community."}</p>
      <div className="v128-hero-actions"><a className="v128-primary-cta" href={tabPath("start-here")}>Find your starting point <span aria-hidden="true">↗</span></a><a className="v128-text-cta" href={tabPath("chat")}>Ask a learning question <span aria-hidden="true">→</span></a></div>
      <p className="v128-hero-footnote">Not an official mosque service or a replacement for a qualified scholar.</p>
    </div>
    <div className="v128-hero-art" aria-hidden="true"><div className="v128-art-stars">✦ <span>✦</span> ✧</div><div className="v128-art-arch"><div className="v128-art-arch-small"><div className="v128-art-lantern">✺</div></div></div><div className="v128-art-quote">REFLECT <span>·</span> LEARN <span>·</span> GROW</div></div>
  </section>;
}
