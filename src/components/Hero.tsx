export function Hero() {
  return (
    <section className="hero" id="home" aria-label="Welcome to Zakaria AI">
      <div className="hero-inner">
        <span className="hero-location">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          Dewsbury
        </span>
        <h1 className="hero-heading">A place to begin</h1>
        <p className="hero-subtitle">Your companion for the Zakaria community</p>
      </div>
    </section>
  );
}
