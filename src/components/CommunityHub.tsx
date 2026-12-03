import { CommunityAlerts } from "./CommunityAlerts";
import { OfficialContactCard } from "./OfficialContactCard";
import { ZakariaNetworkDirectory } from "./ZakariaNetworkDirectory";
import { CommunityEnquiryPrep } from "./CommunityEnquiryPrep";
import { CommunityQuickPaths } from "./CommunityQuickPaths";
import { FamilyLearningPlanner } from "./FamilyLearningPlanner";
import type { NavSection } from "../features/navigation/full-tabs";
const links: ReadonlyArray<{ id: NavSection; title: string; desc: string; icon: string }> = [
  { id: "jamaat", title: "Salah & jamaat", desc: "Check dated timetable information only when a verified official source is available.", icon: "◷" },
  { id: "visitor", title: "Visiting the masjid", desc: "Helpful etiquette and a practical guide for first-time visitors.", icon: "⌂" },
  { id: "scholar", title: "Questions for a scholar", desc: "Prepare religious questions for a qualified person rather than an AI ruling.", icon: "✎" },
];
export function CommunityHub({ onNavigate }: { onNavigate: (id: NavSection) => void }) {
  return <div className="zakaria-community-hub">
    <section className="zakaria-community-intro page-content">
      <p className="full-page-kicker">Local connection</p><h2>Community & the masjid</h2>
      <p>Explore local services and verified updates. Zakaria AI is an independent learning project, not the masjid's official noticeboard.</p>
      <button type="button" className="zd-community-jump" onClick={() => document.getElementById("v154-network-heading")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" })}>Find Rida schools, nursery &amp; Zakaria Madrasah links <span aria-hidden="true">↓</span></button>
      <div className="zakaria-community-links">{links.map(link => <button type="button" key={link.id}
        className="zakaria-community-card" onClick={() => onNavigate(link.id)}>
        <span className="zakaria-community-icon" aria-hidden="true">{link.icon}</span><strong>{link.title}</strong><span>{link.desc}</span><b aria-hidden="true">↗</b>
      </button>)}</div>
      <a className="zakaria-official-site" href="https://www.zakariamasjid.org.uk/" target="_blank" rel="noopener noreferrer">
        Visit Zakaria Masjid’s official website ↗</a>
    </section>
    <section className="v104-community-status page-content" aria-labelledby="v104-local-status"><h2 id="v104-local-status">Before making a visit</h2><p>Prayer/jamaat times, events and contact arrangements can change. Only treat a local update as current if its official source and date have been verified. This independent app does not publish assumed live times.</p><div className="page-actions"><button type="button" className="page-outline-btn" onClick={() => onNavigate("jamaat")}>Check prayer information ↗</button><button type="button" className="page-outline-btn" onClick={() => onNavigate("visitor")}>Visiting information ↗</button></div></section>
    <CommunityQuickPaths onNavigate={onNavigate} />
    <OfficialContactCard />
    <FamilyLearningPlanner />
    <CommunityEnquiryPrep />
    <CommunityAlerts />
    <ZakariaNetworkDirectory onNavigate={onNavigate} />
  </div>;
}
