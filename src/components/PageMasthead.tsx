import type { NavSection } from "../features/navigation/full-tabs";
import { tabForId, tabPath } from "../features/navigation/full-tabs";

const EDITORIAL: Partial<Record<NavSection, { index: string; kicker: string; heading: string; text: string; accent: string }>> = {
  "daily-deen": { index: "01", kicker: "DAILY PRACTICE", heading: "A quieter moment, every day.", text: "Make space to reflect, understand a source, and choose one manageable step for today. No scores. No pressure.", accent: "REFLECT" },
  "journey": { index: "02", kicker: "YOUR OWN PACE", heading: "Every small step matters.", text: "Shape a learning rhythm that fits real life. Track an optional plan without turning worship or personal faith into a score.", accent: "GROW" },
  "chat": { index: "03", kicker: "ASK WITH CARE", heading: "Better questions. Clearer learning.", text: "Explore Islam and the Deen with source awareness and clear limits. The AI is a learning companion, not a scholar or mufti.", accent: "ASK" },
  "explore": { index: "04", kicker: "THE LEARNING LIBRARY", heading: "Follow your curiosity.", text: "Find Qur'an and Hadith study routes, duas, salah resources and useful private study tools in one considered place.", accent: "EXPLORE" },
  "how-it-works": { index: "05", kicker: "TRANSPARENCY FIRST", heading: "Know what you can trust.", text: "Understand where information comes from, what the assistant can and cannot do, and when to ask a qualified person.", accent: "TRUST" },
  "updates": { index: "06", kicker: "LOCAL CONNECTION", heading: "Community begins with people.", text: "Find official contact routes and practical guidance. Changing mosque details appear only when verified from an approved source.", accent: "CONNECT" },
  "start-here": { index: "07", kicker: "WELCOME IN", heading: "Find your starting point.", text: "Choose a simple route into Islamic learning, prepare a good question or explore your local community information.", accent: "BEGIN" },
};
const PAGE_ACTIONS: Partial<Record<NavSection, { primary: { page: NavSection; label: string }; secondary: { page: NavSection; label: string } }>> = {
  "daily-deen": {primary:{page:"journey",label:"Try the study planner"},secondary:{page:"how-it-works",label:"Understand source checks"}},
  "journey": {primary:{page:"daily-deen",label:"Write a reflection"},secondary:{page:"explore",label:"Browse learning tools"}},
  "chat": {primary:{page:"how-it-works",label:"How answers are checked"},secondary:{page:"explore",label:"Explore sources"}},
  "explore": {primary:{page:"source-review",label:"Check a source"},secondary:{page:"chat",label:"Prepare a question"}},
  "how-it-works": {primary:{page:"chat",label:"Ask about the Deen"},secondary:{page:"explore",label:"Browse source guides"}},
  "updates": {primary:{page:"start-here",label:"Find a learning path"},secondary:{page:"how-it-works",label:"Understand verification"}},
  "start-here": {primary:{page:"daily-deen",label:"Start a reflection"},secondary:{page:"chat",label:"Prepare a question"}},
};
export function PageMasthead({ page }: { page: NavSection }) {
  const data = EDITORIAL[page];
  const actions = PAGE_ACTIONS[page];
  if (!data) return <div className="full-page-heading"><p className="full-page-kicker">Zakaria AI / {tabForId(page).label}</p><h1>{tabForId(page).label}</h1><p>{tabForId(page).description}</p></div>;
  return <div className={`v128-masthead v128-masthead-${page}`}>
    <div className="v128-masthead-content">
      <p className="v128-overline"><span className="v128-small-dot" aria-hidden="true" /> ZAKARIA AI <span aria-hidden="true">/</span> {data.kicker}</p>
      <p className="v128-masthead-number" aria-hidden="true">{data.index} / 07</p>
      <h1>{data.heading}</h1>
      <p className="v128-lead">{data.text}</p>
      <div className="v128-masthead-actions"><a className="v128-masthead-action" href={tabPath(actions?.primary.page ?? "start-here")}>{actions?.primary.label ?? "Start a pathway"} <span aria-hidden="true">↗</span></a><a className="v128-masthead-secondary" href={tabPath(actions?.secondary.page ?? "explore")}>{actions?.secondary.label ?? "Browse learning tools"} <span aria-hidden="true">→</span></a></div>
    </div>
    <div className="v128-arch-scene" aria-hidden="true"><span className="v128-arch-outer"/><span className="v128-arch-inner"/><span className="v128-arch-core">✦</span><span className="v128-arch-caption">{data.accent}</span></div>
  </div>;
}
