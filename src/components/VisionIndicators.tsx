import type { NavSection } from "../features/navigation/full-tabs";
/** We do not have owner-confirmed definitions or calculations for IP and LPR. */
export function VisionIndicators({ onNavigate }: { onNavigate: (section: NavSection) => void }) {
  return <section className="v153-indicators page-content" aria-labelledby="v153-indicators-title">
    <p className="full-page-kicker">PROJECT INDICATORS</p>
    <h2 id="v153-indicators-title">IP and LPR progress</h2>
    <p>The owner has not specified what IP and LPR mean or how to measure them. These are visible placeholders, <strong>not 0% results</strong> or fabricated quality scores.</p>
    <div className="v153-indicators-grid">
      {(["IP", "LPR"] as const).map(label => <div className="v153-indicator" key={label}>
        <div className="v153-indicator-title"><strong>{label}</strong><span>Not measured</span></div>
        <div className="v153-indicator-track" role="img" aria-label={`${label} project progress: Not measured`}><div className="v153-indicator-empty" /></div>
        <small>Awaiting a confirmed definition and measurement method.</small>
      </div>)}
    </div>
    <button type="button" className="v153-indicator-link" onClick={() => onNavigate("explore")}>Explore all 100 tracked project requirements →</button>
  </section>;
}
