import { useEffect, useState } from "react";
import { AGE_CATEGORY_LABELS, type AgeCategory } from "../features/daily-deen/age-groups";
import { getDailyDeenEntry } from "../features/daily-deen/daily-content";
import { PrivateReflectionWorkspace } from "./PrivateReflectionWorkspace";
import type { ReflectionDraft } from "../features/daily-deen/reflection-draft";

export function DailyDeen({ ageCategory, reflection, onReflectionChange }: { ageCategory: AgeCategory | null; reflection: ReflectionDraft; onReflectionChange: (next: ReflectionDraft) => void }) {
  const [entry, setEntry] = useState(() => getDailyDeenEntry());
  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
    const timer = window.setTimeout(() => setEntry(getDailyDeenEntry()), Math.max(1_000, nextMidnight - now.getTime() + 250));
    return () => window.clearTimeout(timer);
  }, [entry]);
  const audience = ageCategory ? AGE_CATEGORY_LABELS[ageCategory] : "All ages";
  const ageNote = ageCategory ? entry.ageNotes[ageCategory] : "Sign in and choose an age category to see a reflection tailored to your stage of life. The source meaning and explanation below are suitable as a starting point for all ages.";
  return <section className="daily-deen-section" id="daily-deen" aria-labelledby="daily-deen-heading">
    <div className="daily-deen-inner">
      <div className="daily-deen-heading"><p className="daily-deen-eyebrow">A daily moment of reflection</p><h2 id="daily-deen-heading">Qur’an & Hadith of the Day</h2><p>Daily reminders with a meaning, a practical explanation and a reflection for your age group.</p><span className="daily-deen-audience">Reflection: {audience}</span></div>
      <div className="daily-deen-grid">
        <article className="daily-deen-card"><p className="daily-deen-label">Verse of the day</p><h3>{entry.quran.reference}</h3><p className="daily-deen-meaning">{entry.quran.meaning}</p><h4>What it means</h4><p>{entry.quran.explanation}</p><a href={entry.quran.source} target="_blank" rel="noreferrer">Read the verse and context <span aria-hidden="true">↗</span></a></article>
        <article className="daily-deen-card"><p className="daily-deen-label">Hadith of the day</p><h3>{entry.hadith.reference}</h3><p className="daily-deen-meaning">{entry.hadith.meaning}</p><h4>What it teaches</h4><p>{entry.hadith.explanation}</p><a href={entry.hadith.source} target="_blank" rel="noreferrer">Read the hadith and context <span aria-hidden="true">↗</span></a></article>
      </div>
      <div className="daily-deen-practice"><h3>A reflection for you</h3><p>{ageNote}</p></div>
      <PrivateReflectionWorkspace reflection={reflection} onReflectionChange={onReflectionChange} />
      <p className="daily-deen-disclaimer">The English meanings above are paraphrases, not verbatim translations or quotations. Read the linked source in context; this feature is educational and does not replace qualified scholarly guidance.</p>
    </div>
  </section>;
}
