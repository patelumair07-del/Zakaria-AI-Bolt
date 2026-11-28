import { useState, type FormEvent } from "react";
import { buildRecallDeck, type RecallDeck } from "../features/learning/practice/recall-cards";

/** A private, in-memory revision helper. Nothing is saved or transmitted. */
export function RC101RecallDeckBuilder() {
  const [notes, setNotes] = useState("");
  const [title, setTitle] = useState("My revision deck");
  const [deck, setDeck] = useState<RecallDeck | null>(null);
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      setDeck(buildRecallDeck(notes, title));
      setError("");
    } catch (cause) {
      setDeck(null);
      setError(cause instanceof Error ? cause.message : "Could not create the revision deck.");
    }
  }

  return (
    <section className="rc101-recall-builder" aria-labelledby="rc101-recall-title">
      <p className="rc101-recall-eyebrow">PRIVATE · ON THIS DEVICE</p>
      <h2 id="rc101-recall-title">Build a recall deck from your notes</h2>
      <p>Paste your own notes. Zakaria AI will split them into short recall prompts without adding answers, religious claims or references.</p>
      <form onSubmit={handleSubmit}>
        <label htmlFor="rc101-recall-name">Deck title</label>
        <input id="rc101-recall-name" value={title} onChange={event => setTitle(event.target.value)} maxLength={80}/>
        <label htmlFor="rc101-recall-notes">Your notes</label>
        <textarea id="rc101-recall-notes" value={notes} onChange={event => setNotes(event.target.value)} maxLength={6000} rows={7} placeholder="Paste your own lesson notes here…"/>
        <p className="rc101-recall-limit">{notes.length}/6,000 characters · up to 20 recall prompts</p>
        <button type="submit" disabled={!notes.trim()}>Create recall deck</button>
      </form>
      {error&&<p className="rc101-recall-error" role="alert">{error}</p>}
      {deck&&<div className="rc101-recall-results" aria-live="polite">
        <h3>{deck.title}</h3>
        <p>{deck.cards.length} prompts · source: your supplied notes</p>
        <ol>{deck.cards.map(card=><li key={card.id}><strong>{card.prompt}</strong><p>{card.sourceText}</p></li>)}</ol>
      </div>}
      <p className="rc101-recall-privacy">This deck exists only in the current page session. It is not saved, uploaded or sent to the AI service.</p>
    </section>
  );
}
