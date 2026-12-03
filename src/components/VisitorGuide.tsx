import { useState } from "react";

const visitorChecklist = [
  "Check the latest official visitor arrangements and opening information.",
  "Check a current official source for prayer and Jumu’ah times if relevant.",
  "Confirm which entrance to use and whether a visit needs arranging.",
  "Ask whether visitor prayer and wudu facilities are available.",
  "Confirm family or women’s prayer arrangements if relevant to your visit.",
  "Confirm step-free access, seating or other accessibility arrangements you need.",
  "Check current travel, parking and road restrictions independently.",
  "Plan to keep entrances, dropped kerbs and emergency routes clear.",
] as const;

const visitorTopics = [
  {
    title: "Your first visit",
    icon: "🌿",
    general: "You are welcome to ask where visitors should go. Follow signs and the directions of authorised staff or volunteers, and feel free to ask if you are unsure about a custom.",
    confirm: "Which entrance visitors should use, when the building is open, and whether a visit outside prayer times needs arranging.",
  },
  {
    title: "Prayer and wudu",
    icon: "💧",
    general: "If you plan to pray, ask where shoes should be left and where the prayer and wudu areas are. Do not assume facilities or access arrangements are the same at every masjid.",
    confirm: "Whether wudu facilities are available to visitors, where they are located, and any current access restrictions.",
  },
  {
    title: "Women and families",
    icon: "🤝",
    general: "If you are visiting with family or need a particular prayer space, ask the masjid team respectfully before your visit so you can plan with confidence.",
    confirm: "The current visitor arrangements, family facilities, and whether a designated women's prayer area is open at the time you plan to attend.",
  },
  {
    title: "Accessibility",
    icon: "♿",
    general: "If you need step-free access, seating, accessible toilets, hearing support or another adjustment, contacting the venue ahead of time can help avoid an unexpected barrier.",
    confirm: "Step-free routes, entrance access, accessible toilets, seating and any other specific access needs. These facilities are not verified by this guide.",
  },
  {
    title: "Friday and busy times",
    icon: "🕌",
    general: "Friday prayer can be a busy period at many mosques. Use only a current official timetable for local times, follow steward instructions and leave access routes clear.",
    confirm: "The current Jumu'ah time, when doors open, expected arrival guidance, overflow arrangements and any temporary changes.",
  },
  {
    title: "Parking and getting there",
    icon: "🚶",
    general: "Check current road signs and local parking restrictions, allow extra time if the area is busy, and never block entrances, dropped kerbs or emergency access.",
    confirm: "Whether visitor parking is provided, any permitted parking areas, accessible parking, public transport advice and temporary road restrictions.",
  },
];

/** General visitor etiquette only; all building-specific details remain explicitly unverified. */
export function VisitorGuide() {
  const [completed, setCompleted] = useState<boolean[]>(() => visitorChecklist.map(() => false));
  const count = completed.filter(Boolean).length;
  const toggle = (index: number) => setCompleted((current) => current.map((value, i) => i === index ? !value : value));
  return (
    <section className="visitor-guide-section" id="visitor-guide" aria-labelledby="visitor-guide-heading">
      <div className="visitor-guide-inner">
        <p className="visitor-guide-eyebrow">A calm first step</p>
        <h2 id="visitor-guide-heading">Planning a visit to the masjid?</h2>
        <p className="visitor-guide-intro">A practical guide for first-time visitors and families. The etiquette below is general guidance—not confirmation of Zakaria Masjid’s current facilities, opening hours or arrangements.</p>
        <section className="visitor-prep" aria-labelledby="visitor-prep-heading">
          <div className="visitor-prep-heading">
            <div><p className="visitor-guide-eyebrow">Before you set off</p><h3 id="visitor-prep-heading">Your visit checklist</h3></div>
            <button type="button" className="visitor-prep-reset" onClick={() => setCompleted(visitorChecklist.map(() => false))} disabled={count === 0}>Reset</button>
          </div>
          <p>Tick off the checks that apply to your visit. This checklist does not confirm that any facility or arrangement is available.</p>
          <div className="visitor-prep-progress">
            <progress max={visitorChecklist.length} value={count} aria-label="Visit preparation checklist progress" />
            <span role="status" aria-live="polite">{count} of {visitorChecklist.length} checks completed</span>
          </div>
          <ul className="visitor-prep-list">
            {visitorChecklist.map((item, index) => <li key={item}>
              <label><input type="checkbox" checked={completed[index]} onChange={() => toggle(index)} /><span>{item}</span></label>
            </li>)}
          </ul>
          <p className="visitor-prep-note">Your checklist is temporary and stays in this page only. It is not saved or sent anywhere, and clears when you leave.</p>
        </section>
        <div className="visitor-guide-grid">
          {visitorTopics.map((topic) => (
            <details className="visitor-guide-card" key={topic.title}>
              <summary>
                <span className="visitor-guide-icon" aria-hidden="true">{topic.icon}</span>
                <span>{topic.title}</span>
              </summary>
              <p>{topic.general}</p>
              <div className="visitor-guide-confirm">
                <strong>Confirm before you go</strong>
                <p>{topic.confirm}</p>
              </div>
            </details>
          ))}
        </div>
        <p className="visitor-guide-status"><strong>Local details not verified here:</strong> this guide does not confirm parking provision, wudu facilities, a women's section, accessibility features, opening times or Jumu'ah timings. Check an official Zakaria Masjid channel before relying on any of these details. <a href="https://www.zakariamasjid.org.uk/contact" target="_blank" rel="noopener noreferrer">Official contact page ↗</a></p>
      </div>
    </section>
  );
}
