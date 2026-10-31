import type { InterfaceLanguage } from "../features/interface-language";
import { tabPath } from "../features/navigation/full-tabs";

/** A concise, task-first homepage instead of another abstract landing page. */
export function Hero({ language }: { language: InterfaceLanguage }) {
  return (
    <section className="v128-home-hero v149-home-hero" id="home" aria-labelledby="v128-hero-heading">
      <div className="v128-hero-copy">
        <p className="v128-overline"><span className="v128-small-dot" aria-hidden="true"/> ZAKARIA AI <span aria-hidden="true">·</span> YOUR DEEN COMPANION</p>
        <h1 id="v128-hero-heading" lang={language}>
          {language === "ur" ? "اسلام کے بارے میں جانیں، اپنی رفتار سے۔" : <>A simpler way to <em>learn about Islam.</em></>}
        </h1>
        <p className="v128-lead" lang={language}>
          {language === "ur"
            ? "سوال پوچھیں، اسلامی تعلیم حاصل کریں اور روزانہ غور و فکر کریں۔ اپنی رفتار سے آگے بڑھیں۔"
            : "Ask questions, explore reliable sources and take a moment to reflect. Start wherever feels right."}
        </p>
        <div className="v128-hero-actions">
          <a className="v128-primary-cta" href={tabPath("chat")}>Ask Zakaria AI <span aria-hidden="true">→</span></a>
          <a className="v128-text-cta" href={tabPath("start-here")}>I'm new — guide me <span aria-hidden="true">→</span></a>
        </div>
        <p className="v128-hero-footnote">Independent educational project. Not an official mosque service or a replacement for a qualified scholar. AI chat may be unavailable while testing.</p>
      </div>
      <div className="v128-hero-art" aria-hidden="true">
        <div className="v128-art-stars">✦ <span>✦</span> ✧</div>
        <div className="v128-art-arch"><div className="v128-art-arch-small"><div className="v128-art-lantern">✺</div></div></div>
        <div className="v128-art-quote">REFLECT <span>·</span> LEARN <span>·</span> GROW</div>
      </div>
    </section>
  );
}
