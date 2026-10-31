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
  return (
    <section className="visitor-guide-section" id="visitor-guide" aria-labelledby="visitor-guide-heading">
      <div className="visitor-guide-inner">
        <p className="visitor-guide-eyebrow">A calm first step</p>
        <h2 id="visitor-guide-heading">Planning a visit to the masjid?</h2>
        <p className="visitor-guide-intro">A practical guide for first-time visitors and families. The etiquette below is general guidance—not confirmation of Zakaria Masjid’s current facilities, opening hours or arrangements.</p>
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
