import { getStudentTrack, type StudentTrack } from "./study-hub.ts";

/**
 * Offline deterministic study tools. No recitation evaluation, scoring, model
 * inference, location tracking, school timetable or network requests.
 */
export const STUDY_DURATIONS = [15, 30, 45, 60] as const;
export type StudyDuration = typeof STUDY_DURATIONS[number];
export function isStudyDuration(input: number): input is StudyDuration {
  return STUDY_DURATIONS.some(duration => duration === input);
}

export type StudyTaskBlock = { label: string; minutes: number };
export type StudyReviewCard = { front: string; back: string };

const REVIEW_EXTRAS: Record<StudentTrack, readonly [StudyReviewCard, StudyReviewCard]> = {
  hifz: [
    { front: "How do sabaq, sabqi and manzil differ?",
      back: "They commonly refer to new memorisation, recent revision and older revision. Your teacher decides the portions and method for your class." },
    { front: "What should you do with a verse you keep stumbling over?",
      back: "Make a private note of the portion, practise with the mushaf and ask your qualified teacher to listen and correct you. The AI cannot hear your recitation." },
  ],
  alim: [
    { front: "How should you revise an Arabic grammar lesson?",
      back: "Revisit the teacher's rule and examples, write your own example, then ask the teacher where your application may need correction." },
    { front: "How do you handle an unclear fiqh point?",
      back: "Record the exact question and relevant assigned text, then ask your teacher or a qualified scholar. Do not rely on an unsourced AI ruling." },
  ],
  sanatayn: [
    { front: "How is Seerah study different from memorising a timeline?",
      back: "Check where a report comes from and understand the context your teacher explains. Avoid repeating unsourced details as certain." },
    { front: "What helps when studying Tafsir?",
      back: "Keep Qur'an text, translation, contextual explanation and scholarly interpretation distinct. Consult the assigned tafsir and your teacher." },
  ],
  foundations: [
    { front: "How can you practise a new Arabic word?",
      back: "Read it, recall its meaning from your teacher's materials, use it in a simple example, then revisit it later." },
    { front: "How should a beginner check Arabic pronunciation?",
      back: "Ask a qualified teacher to listen and correct the sound. Written AI explanations cannot establish your pronunciation accuracy." },
  ],
};

/** Three teacher-aware cards per track, never invented Quran/Hadith quotations. */
export function getStudyReviewCards(track: StudentTrack): readonly StudyReviewCard[] {
  return [getStudentTrack(track).flashcard, ...REVIEW_EXTRAS[track]];
}

/**
 * Exact, bounded time budgets; Hifz protects longer revision of old portions.
 * Times are study suggestions only, never teacher-assigned quotas.
 */
export function buildStudySession(track: StudentTrack, duration: StudyDuration): readonly StudyTaskBlock[] {
  if (!isStudyDuration(duration)) throw new Error("Unsupported study duration");
  const tasks = getStudentTrack(track).tasks;
  const weights = track === "hifz" ? [0.25, 0.25, 0.50] : [0.34, 0.33, 0.33];
  const first = Math.floor(duration * weights[0]);
  const second = Math.floor(duration * weights[1]);
  const third = duration - first - second;
  return [
    { label: tasks[0], minutes: first },
    { label: tasks[1], minutes: second },
    { label: tasks[2], minutes: third },
  ];
}

export function nextReviewCardIndex(current: number, total: number): number {
  if (!Number.isInteger(current) || !Number.isInteger(total) || total < 1 || current < 0 || current >= total) {
    throw new Error("Invalid review card index");
  }
  return (current + 1) % total;
}
