import { useState } from "react";

const QUESTION_LIMIT = 1200;
const CONTEXT_LIMIT = 800;

/** Local-only helper. It deliberately does not send, save, or auto-submit questions. */
export function ScholarQuestionPrep() {
  const [topic, setTopic] = useState("");
  const [context, setContext] = useState("");
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState("");

  const prepareDraft = () => {
    const cleanTopic = topic.trim();
    const cleanContext = context.trim();
    if (!cleanTopic) {
      setStatus("Add a short topic or question first.");
      return;
    }
    const nextDraft = [
      `Assalamu alaykum. I would like to ask a qualified scholar about: ${cleanTopic}`,
      cleanContext ? `Relevant context (please keep identifying details out): ${cleanContext}` : "",
      "Could you please explain the guidance and, where relevant, the Hanafi position and any important differences of scholarly opinion? Jazakum Allahu khayran.",
    ].filter(Boolean).join("\n\n");
    setDraft(nextDraft);
    setStatus("Draft prepared on this device. Review and edit it before sharing it yourself.");
  };

  const copyDraft = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(draft);
      setStatus("Copied to your clipboard. Nothing was sent to a scholar.");
    } catch {
      setStatus("Clipboard access is unavailable. You can select and copy the draft manually.");
    }
  };

  return (
    <section className="scholar-prep-section" aria-labelledby="scholar-prep-heading">
      <div className="scholar-prep-inner">
        <p className="scholar-prep-eyebrow">Scholar support</p>
        <h2 id="scholar-prep-heading">Prepare a question for a scholar</h2>
        <p className="scholar-prep-intro">For a personal ruling, a complex situation, or a matter where scholars differ, ask a qualified scholar rather than relying on an AI answer.</p>
        <div className="scholar-prep-privacy" role="note"><strong>Local-only draft:</strong> this tool does not submit or save anything. Avoid names, addresses, contact details, or other identifying or highly personal information. You decide if, when, and where to share the draft.</div>
        <div className="scholar-prep-field">
          <label htmlFor="scholar-question-topic">Topic or main question</label>
          <textarea id="scholar-question-topic" value={topic} onChange={(event) => setTopic(event.target.value)} maxLength={QUESTION_LIMIT} rows={3} placeholder="Describe the Islamic question in general terms…" />
          <span className="scholar-prep-count">{topic.length}/{QUESTION_LIMIT}</span>
        </div>
        <div className="scholar-prep-field">
          <label htmlFor="scholar-question-context">Relevant context (optional)</label>
          <textarea id="scholar-question-context" value={context} onChange={(event) => setContext(event.target.value)} maxLength={CONTEXT_LIMIT} rows={2} placeholder="Only include details needed to understand the question…" />
          <span className="scholar-prep-count">{context.length}/{CONTEXT_LIMIT}</span>
        </div>
        <button className="scholar-prep-primary" type="button" onClick={prepareDraft}>Prepare editable draft</button>
        {draft && <div className="scholar-prep-draft">
          <label htmlFor="scholar-question-draft">Your draft — edit before sharing</label>
          <textarea id="scholar-question-draft" value={draft} onChange={(event) => setDraft(event.target.value)} rows={7} />
          <button className="scholar-prep-secondary" type="button" onClick={() => void copyDraft()}>Copy draft</button>
        </div>}
        <p className="scholar-prep-status" role="status" aria-live="polite">{status}</p>
        <p className="scholar-prep-footnote">This prototype does not contact an Imam, Mufti, or any organisation. No scholar-response queue or submission channel is connected.</p>
      </div>
    </section>
  );
}
