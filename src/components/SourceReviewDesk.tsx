import { useMemo, useState } from "react";
import { checkSourceReference, formatPrivateSourceReview, SOURCE_REVIEW_STEPS } from "../features/source-review";

/** User-led source hygiene; no AI authentication claims, no browser storage. */
export function SourceReviewDesk() {
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [checked, setChecked] = useState<boolean[]>(() => SOURCE_REVIEW_STEPS.map(() => false));
  const [notice, setNotice] = useState("");
  const analysed = useMemo(() => checkSourceReference(reference), [reference]);
  const count = checked.filter(Boolean).length;
  const clear = () => { setReference(""); setNotes(""); setChecked(SOURCE_REVIEW_STEPS.map(() => false)); setNotice("Review cleared from this page."); };
  const copy = async () => {
    const report = formatPrivateSourceReview({ reference, notes, completed: checked });
    if (!navigator.clipboard?.writeText || !window.isSecureContext) {
      setNotice("Secure clipboard copying is unavailable. Your review was not sent anywhere.");
      return;
    }
    try {
      await navigator.clipboard.writeText(report);
      setNotice("Unverified personal review copied. Check its sources before sharing.");
    } catch { setNotice("Could not access the clipboard. No review was uploaded."); }
  };
  return (
    <section id="source-review" className="source-review" aria-labelledby="source-review-title">
      <h2 id="source-review-title">Check before you share</h2>
      <p>Review a religious quotation, claim or social-media post without uploading it. This tool never verifies a hadith, authenticates an Islamic ruling or speaks for the mosque.</p>
      <label htmlFor="source-review-reference">Reference (optional, e.g. 2:255)</label>
      <input id="source-review-reference" type="text" autoComplete="off" maxLength={300} value={reference} onChange={(event) => { setReference(event.target.value); setNotice(""); }} placeholder="Qur'an 2:255 or source title" />
      <p role="status">{analysed.message}</p>
      {analysed.kind === "quran-reference" && (
        <p><a href={analysed.externalUrl} rel="noopener noreferrer" target="_blank">Read Qur'an {analysed.surah}:{analysed.ayah} at Quran.com (external website)</a>. Compare the actual text yourself.</p>
      )}
      <fieldset>
        <legend>Personal review steps ({count}/{SOURCE_REVIEW_STEPS.length})</legend>
        {SOURCE_REVIEW_STEPS.map((step, i) => (
          <label className="source-review-step" key={step}>
            <input type="checkbox" checked={checked[i]} onChange={(event) => { setChecked((prior) => prior.map((value, j) => i === j ? event.target.checked : value)); setNotice(""); }} /> {step}
          </label>
        ))}
      </fieldset>
      <label htmlFor="source-review-notes">Your private notes (optional)</label>
      <textarea id="source-review-notes" rows={3} maxLength={1000} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Record what you checked, without private personal information." />
      <div className="source-review-actions">
        <button type="button" onClick={() => void copy()}>Copy unverified checklist</button>
        <button type="button" onClick={clear}>Clear everything</button>
      </div>
      <p aria-live="polite">{notice || (count === SOURCE_REVIEW_STEPS.length ? "Steps marked complete. This is still not independent source authentication." : "Review incomplete; do not assume the claim is verified.")}</p>
      <p><small>Kept only in this open page. Refreshing or closing clears it. Copied text may remain on your device clipboard until replaced.</small></p>
    </section>
  );
}
