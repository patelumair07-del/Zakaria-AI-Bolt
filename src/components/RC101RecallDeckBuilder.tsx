import { useState, type FormEvent } from "react";
import { buildRecallDeck, summariseRecallRatings, type RecallDeck, type RecallRating } from "../features/learning/practice/recall-cards";

function shuffleCards<T>(items: readonly T[]): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

/** A private, in-memory revision helper. Nothing is saved or transmitted. */
export function RC101RecallDeckBuilder() {
  const [notes, setNotes] = useState("");
  const [title, setTitle] = useState("My revision deck");
  const [deck, setDeck] = useState<RecallDeck | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState("");
  const [generatedInput, setGeneratedInput] = useState<{ notes: string; title: string } | null>(null);
  const [ratings, setRatings] = useState<Record<string, RecallRating>>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      setDeck(buildRecallDeck(notes, title));
      setGeneratedInput({ notes, title });
      setCardIndex(0);
      setRevealed(false);
      setCompleted(false);
      setRatings({});
      setError("");
    } catch (cause) {
      setDeck(null);
      setGeneratedInput(null);
      setRatings({});
      setError(cause instanceof Error ? cause.message : "Could not create the revision deck.");
    }
  }

  function restart() {
    setCardIndex(0);
    setRevealed(false);
    setCompleted(false);
    setRatings({});
  }

  function shuffle() {
    setDeck(current => current ? { ...current, cards: shuffleCards(current.cards) } : current);
    restart();
  }

  const currentCard = deck?.cards[cardIndex];
  const total = deck?.cards.length ?? 0;
  const deckNeedsRefresh = Boolean(deck && generatedInput && (notes !== generatedInput.notes || title !== generatedInput.title));
  const ratingSummary = summariseRecallRatings(ratings);
  const ratedCount = ratingSummary.review + ratingSummary.nearly + ratingSummary.recalled;

  return (
    <section className="rc101-recall-builder" aria-labelledby="rc101-recall-title">
      <p className="rc101-recall-eyebrow">PRIVATE · ON THIS DEVICE</p>
      <h2 id="rc101-recall-title">Build a recall deck from your notes</h2>
      <p>Turn your own lesson notes into a short active-recall session. Prompts do not reveal the note text; you decide when to reveal your original source note.</p>
      <form onSubmit={handleSubmit}>
        <label htmlFor="rc101-recall-name">Deck title</label>
        <input id="rc101-recall-name" value={title} onChange={event => setTitle(event.target.value)} maxLength={80}/>
        <label htmlFor="rc101-recall-notes">Your notes</label>
        <textarea id="rc101-recall-notes" value={notes} onChange={event => setNotes(event.target.value)} maxLength={6000} rows={7} placeholder="Paste your own lesson notes here…"/>
        <p className="rc101-recall-limit">{notes.length}/6,000 characters · up to 20 recall prompts</p>
        <button type="submit" disabled={!notes.trim()}>Create recall deck</button>
      </form>
      {error&&<p className="rc101-recall-error" role="alert">{error}</p>}
      {deckNeedsRefresh&&<p className="rc101-recall-stale" role="status">Your notes or deck title have changed. This session still uses the previous version; create a new deck to update it.</p>}
      {deck&&<div className="rc101-recall-results">
        <div className="rc101-recall-session-heading">
          <div><h3>{deck.title}</h3><p>{total} prompts · source: your supplied notes</p></div>
          <button type="button" onClick={shuffle}>Shuffle cards</button>
        </div>
        <div className="rc101-recall-progress">
          <div><span>Card {Math.min(cardIndex+1,total)} of {total}</span><span>{Math.round(((completed?total:cardIndex+1)/total)*100)}% viewed</span></div>
          <progress max={total} value={completed?total:cardIndex+1} aria-label="Revision deck progress"/>
        </div>
        {completed ? <div className="rc101-recall-complete" role="status">
          <h4>Session complete</h4>
          <p>You viewed all {total} cards. Your optional self-checks are a reflection aid, not an assessment of mastery.</p>
          <div className="rc101-recall-summary" aria-label="Your self-check summary">
            <div><strong>{ratingSummary.recalled}</strong><span>Recalled</span></div>
            <div><strong>{ratingSummary.nearly}</strong><span>Nearly</span></div>
            <div><strong>{ratingSummary.review}</strong><span>Review again</span></div>
            <div><strong>{total-ratedCount}</strong><span>Not rated</span></div>
          </div>
          <button type="button" onClick={restart}>Review this deck again</button>
        </div> : currentCard && <article className="rc101-recall-card" aria-live="polite">
          <p className="rc101-recall-card-label">PROMPT</p>
          <h4>{currentCard.prompt}</h4>
          {revealed ? <div className="rc101-recall-answer"><p className="rc101-recall-card-label">YOUR SOURCE NOTE</p><p>{currentCard.sourceText}</p></div> : <p className="rc101-recall-hidden">Try to recall the point before revealing your original note.</p>}
          <div className="rc101-recall-rating" aria-label="Optional self-check">
            <span>How did that feel?</span>
            <div>
              <button type="button" aria-pressed={ratings[currentCard.id]==="review"} className={ratings[currentCard.id]==="review"?"is-selected":""} onClick={()=>setRatings(current=>({...current,[currentCard.id]:"review"}))}>Review again</button>
              <button type="button" aria-pressed={ratings[currentCard.id]==="nearly"} className={ratings[currentCard.id]==="nearly"?"is-selected":""} onClick={()=>setRatings(current=>({...current,[currentCard.id]:"nearly"}))}>Nearly</button>
              <button type="button" aria-pressed={ratings[currentCard.id]==="recalled"} className={ratings[currentCard.id]==="recalled"?"is-selected":""} onClick={()=>setRatings(current=>({...current,[currentCard.id]:"recalled"}))}>Recalled</button>
            </div>
          </div>
          <div className="rc101-recall-controls">
            <button type="button" className="rc101-recall-secondary" disabled={cardIndex===0} onClick={()=>{setCardIndex(index=>Math.max(0,index-1));setRevealed(false)}}>Previous</button>
            <button type="button" onClick={()=>setRevealed(value=>!value)}>{revealed?"Hide note":"Reveal my note"}</button>
            <button type="button" className="rc101-recall-secondary" onClick={()=>{setRevealed(false);if(cardIndex===total-1)setCompleted(true);else setCardIndex(index=>index+1)}}>{cardIndex===total-1?"Finish":"Next"}</button>
          </div>
        </article>}
        <button type="button" className="rc101-recall-reset" onClick={restart}>Restart session</button>
      </div>}
      <p className="rc101-recall-privacy">This deck and your self-checks exist only in the current page session. They are not saved, uploaded or sent to the AI service. Refreshing or leaving this page clears them.</p>
    </section>
  );
}
