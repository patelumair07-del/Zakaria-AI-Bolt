export function About() {
  return (
    <section className="about-section" id="about" aria-label="About Zakaria AI">
      <div className="about-inner">
        <h2 className="about-heading">About Zakaria AI</h2>
        <p className="about-text">
          Zakaria AI is a digital companion concept for the Zakaria community in Dewsbury, West Yorkshire.
          Its gold-and-ink design and service navigation take inspiration from the main Zakaria Masjid website. It is designed to help community members find general Islamic guidance and, in time, verified
          local information about Zakaria Masjid and community activities.
        </p>
        <p className="about-text">
          This is an independent development prototype, not an official masjid service.
          An AI staging provider may be contacted when configured; live model operation and source verification are not production-approved.
          Prototype responses are labelled separately.
        </p>
        <div className="about-safety">
          <div className="about-safety-title">Accuracy and safety commitments</div>
          <ul className="about-safety-list">
            <li className="about-safety-item">Zakaria AI is not an Imam, Mufti, scholar, or human.</li>
            <li className="about-safety-item">It is not officially endorsed by Zakaria Masjid.</li>
            <li className="about-safety-item">It will never invent local prayer times, Jumu'ah times, announcements, programmes, contacts, or services.</li>
            <li className="about-safety-item">It will never fabricate Qur'an verses, hadith, quotations, or religious rulings.</li>
            <li className="about-safety-item">It distinguishes verified official Zakaria information from general Islamic information.</li>
            <li className="about-safety-item">If verified local information is unavailable, it says so plainly.</li>
            <li className="about-safety-item">For religious rulings or scholarly judgement, it refers you to a qualified scholar.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
