import type { NavSection } from "../features/navigation/full-tabs";

/**
 * Home's four obvious first actions cover the companion's main entry points.
 * The full directory stays available; no account, history permission or
 * network call is created by these navigation choices.
 */
const FIRST_STEPS: ReadonlyArray<{
  id: NavSection;
  number: string;
  title: string;
  description: string;
  action: string;
}> = [
  {
    id: "chat",
    number: "01",
    title: "Ask Zakaria AI",
    description: "Ask about Islam, get study support or prepare a community enquiry.",
    action: "Open the chat",
  },
  {
    id: "explore",
    number: "02",
    title: "Explore & learn",
    description: "Find Qur'an, Hadith and helpful learning guides.",
    action: "Browse learning",
  },
  {
    id: "daily-deen",
    number: "03",
    title: "Reflect today",
    description: "Take a quiet moment with a small, practical reflection.",
    action: "Daily reflection",
  },
  {
    id: "updates",
    number: "04",
    title: "Community & the masjid",
    description: "Find visitor guidance, community information and ways to prepare an enquiry.",
    action: "Explore community",
  },
];

export function HomeQuickStart({ onNavigate }: { onNavigate: (page: NavSection) => void }) {
  return (
    <section className="v149-home-choices" aria-labelledby="v149-choices-title">
      <div className="v149-home-choices-heading">
        <p className="v149-eyebrow">START HERE</p>
        <h2 id="v149-choices-title">What would you like to do?</h2>
        <p>Pick one. You can explore everything else whenever you want.</p>
      </div>
      <div className="v149-choice-grid">
        {FIRST_STEPS.map(step => (
          <button key={step.id} type="button" className="v149-choice-card"
            onClick={() => onNavigate(step.id)}>
            <span className="v149-choice-num" aria-hidden="true">{step.number}</span>
            <strong>{step.title}</strong>
            <span className="v149-choice-description">{step.description}</span>
            <span className="v149-choice-action">{step.action} <span aria-hidden="true">→</span></span>
          </button>
        ))}
      </div>
      <button type="button" className="v150-student-link" onClick={() => onNavigate("learning-goals")}>Studying Hifz, Alimiyyah or Sanatayn? <strong>Open the Student Study Hub →</strong></button>
      <button type="button" className="v150-student-link" onClick={() => onNavigate("start-here")}>Sharing a demo with someone? <strong>Check your public WhatsApp link →</strong></button>
    </section>
  );
}
