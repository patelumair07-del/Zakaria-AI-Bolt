import type { NavSection } from "../features/navigation/full-tabs";

type CommunityPath = {
  id: string;
  title: string;
  description: string;
  action: string;
  page?: NavSection;
  target?: string;
};

const PATHS: readonly CommunityPath[] = [
  { id: "visitor", title: "I'm visiting the masjid", description: "Prepare for a first visit and understand practical etiquette before you arrive.", action: "Open visitor guide", page: "visitor" },
  { id: "prayer", title: "I need prayer information", description: "Go to the timetable area and check dated information from an official source.", action: "Open prayer information", page: "jamaat" },
  { id: "family", title: "I'm looking for learning for my family", description: "Find the official Zakaria, Rida schools and nursery websites without guessed admissions details.", action: "Find education sources", target: "v154-network-heading" },
  { id: "study", title: "I want to improve my own learning", description: "Build a personal revision routine for Qur'an, Hifz, Alimiyyah, Sanatayn or Arabic.", action: "Open Student Study Hub", page: "learning-goals" },
  { id: "question", title: "I have a religious question", description: "Prepare a clear question for a qualified scholar instead of treating AI as a religious authority.", action: "Prepare a scholar question", page: "scholar" },
  { id: "volunteer", title: "I want to get involved", description: "Prepare a draft enquiry about volunteering or community participation. Nothing is sent.", action: "Prepare an enquiry", target: "zd-enquiry-title" },
];

export function CommunityQuickPaths({ onNavigate }: { onNavigate: (id: NavSection) => void }) {
  const follow = (path: CommunityPath) => {
    if (path.page) {
      onNavigate(path.page);
      return;
    }
    if (path.target) {
      document.getElementById(path.target)?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
    }
  };

  return <section className="zd-community-paths page-content" aria-labelledby="zd-community-paths-title">
    <p className="full-page-kicker">START WITH WHAT YOU NEED</p>
    <h2 id="zd-community-paths-title">How can the community companion help?</h2>
    <p>Choose a starting point. Each route takes you to a relevant guide, study tool or official-source directory.</p>
    <div className="zd-community-path-grid">
      {PATHS.map(path => <article className="zd-community-path-card" key={path.id}>
        <h3>{path.title}</h3>
        <p>{path.description}</p>
        <button type="button" onClick={() => follow(path)}>{path.action} <span aria-hidden="true">→</span></button>
      </article>)}
    </div>
    <p className="zd-community-path-note">These are navigation shortcuts, not confirmation of current services, availability, appointments or institutional endorsement.</p>
  </section>;
}
