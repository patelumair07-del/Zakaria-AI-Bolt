import { useState } from "react";
import { makeSurahPracticeQuestion } from "../features/surah-practice";
const TOTAL = 10;
/** Low-pressure self-study, no scorekeeping, personal data or network calls. */
export function SurahPractice() {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 114));
  const [step, setStep] = useState(0);
  const [selection, setSelection] = useState<number | null>(null);
  const question = makeSurahPracticeQuestion(step, seed);
  const revealed = selection !== null;
  const restart = () => { setStep(0); setSelection(null); setSeed((prior) => (prior + 13) % 114); };
  if (!question) return null;
  return <section id="surah-practice" className="surah-practice" aria-labelledby="surah-practice-heading">
    <h2 id="surah-practice-heading">Qur'an surah number practice</h2>
    <p>Ten optional recall questions using stored surah metadata. No AI-generated verses, leaderboards, scores or data uploads.</p>
    <p>Card {Math.min(step + 1, TOTAL)} of {TOTAL}</p>
    <h3>{question.prompt}</h3>
    <fieldset disabled={revealed}>
      <legend>Choose a surah name</legend>
      {question.choices.map((choice) => <label key={choice.number} className="surah-practice-option">
        <input type="radio" name="surah-practice-answer" checked={selection === choice.number} onChange={() => setSelection(choice.number)} /> {choice.label}
      </label>)}
    </fieldset>
    {revealed && <div role="status">
      <p>{selection === question.correctNumber ? "That's the matching surah." : "Review the answer below; no score is kept."}</p>
      <p>{question.explanation}</p>
    </div>}
    {step < TOTAL - 1 && <button type="button" disabled={!revealed} onClick={() => { setStep((old) => old + 1); setSelection(null); }}>Next card</button>}
    {step === TOTAL - 1 && revealed && <p role="status">You've reached the end of these cards. Study at your own pace.</p>}
    <button type="button" onClick={restart}>Start a different set</button>
    <p><small>Metadata follows a standard Hafs ayah-count convention. This is basic recall practice, not independent religious scholarship.</small></p>
  </section>;
}
