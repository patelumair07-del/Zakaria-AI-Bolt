import { useEffect, useState } from "react";

type TextScale = "normal" | "large" | "largest";

const STORAGE_KEY = "zakaria-a11y-preferences-v1";

function readPreferences(): { textScale: TextScale; highContrast: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { textScale: "normal", highContrast: false };
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return { textScale: "normal", highContrast: false };
    const candidate = value as { textScale?: unknown; highContrast?: unknown };
    return {
      textScale: candidate.textScale === "large" || candidate.textScale === "largest" ? candidate.textScale : "normal",
      highContrast: candidate.highContrast === true,
    };
  } catch {
    return { textScale: "normal", highContrast: false };
  }
}

export function AccessibilityControls() {
  const [preferences, setPreferences] = useState(readPreferences);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.textScale = preferences.textScale;
    root.classList.toggle("a11y-high-contrast", preferences.highContrast);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Accessibility controls still work for this session when storage is unavailable.
    }
  }, [preferences]);

  return (
    <section className="accessibility-bar" aria-label="Accessibility settings">
      <span className="accessibility-label">Display</span>
      <div className="accessibility-controls" role="group" aria-label="Text size">
        <button type="button" onClick={() => setPreferences((p) => ({ ...p, textScale: "normal" }))} aria-pressed={preferences.textScale === "normal"}>
          A <span className="sr-only">Normal text</span>
        </button>
        <button type="button" className="accessibility-large" onClick={() => setPreferences((p) => ({ ...p, textScale: "large" }))} aria-pressed={preferences.textScale === "large"}>
          A+ <span className="sr-only">Large text</span>
        </button>
        <button type="button" className="accessibility-largest" onClick={() => setPreferences((p) => ({ ...p, textScale: "largest" }))} aria-pressed={preferences.textScale === "largest"}>
          A++ <span className="sr-only">Largest text</span>
        </button>
      </div>
      <button
        type="button"
        className="accessibility-contrast"
        aria-pressed={preferences.highContrast}
        onClick={() => setPreferences((p) => ({ ...p, highContrast: !p.highContrast }))}
      >
        {preferences.highContrast ? "Standard contrast" : "High contrast"}
      </button>
    </section>
  );
}
