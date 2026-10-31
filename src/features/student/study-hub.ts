/**
 * Pure, public course study data: NOT an official madrasa syllabus or marking
 * scheme. Activities are generic self-study helpers; no recitation assessment,
 * automatic tajweed grading, religious rulings, or marks are provided.
 */
export const STUDENT_TRACKS = [
  {
    id: "hifz",
    title: "Hifz",
    description: "Plan new memorisation and review with your teacher.",
    topic: "Qur'an memorisation",
    tasks: ["Sabaq: practise today's new portion", "Sabqi: revisit recent portions", "Manzil: revise older portions"],
    prompts: ["Help me organise a Hifz revision routine around sabaq, sabqi and manzil. Don't guess Qur'an text; remind me to verify recitation with my teacher.",
      "Ask me three questions about managing Hifz revision, one at a time. Do not claim to hear or grade my recitation.",
      "Explain a practical way to note where I need more Qur'an revision without measuring religious worth."],
    flashcard: { front: "What is the purpose of a Hifz revision session?", back: "Review a chosen portion and identify what still needs practice. A qualified teacher should check recitation and memorisation accuracy." },
  },
  {
    id: "alim",
    title: "Alim / Alimiyyah",
    description: "Organise Arabic grammar, Hadith, Fiqh and Tafsir studies.",
    topic: "structured Islamic sciences",
    tasks: ["Revise an Arabic grammar concept", "Read a teacher-assigned source", "Write one question for the next lesson"],
    prompts: ["Act as a patient study partner for an Alimiyyah student. Break an Arabic grammar concept into small questions; do not invent Qur'an or Hadith citations.",
      "Help me revise Islamic sciences using short, one-at-a-time questions, highlighting when an answer needs a teacher or verified source.",
      "Create a revision outline for an Alimiyyah class on Arabic, Fiqh and Hadith, without presenting a school-specific syllabus."],
    flashcard: { front: "When studying a Hadith, what should be checked?", back: "Check the exact reference, its wording, grading and context with reliable materials and a qualified teacher. A chatbot's guess is not authentication." },
  },
  {
    id: "sanatayn",
    title: "Sanatayn",
    description: "A foundation route for Tafsir, Seerah, Aqeedah and Fiqh.",
    topic: "foundation Islamic studies",
    tasks: ["Summarise the teacher's lesson", "Check a reliable source for a topic", "Prepare a short question for class"],
    prompts: ["Help me revise a Sanatayn Islamic studies topic by asking one question at a time about Tafsir, Seerah, Aqeedah or Fiqh. Cite verified sources or state uncertainty.",
      "Make a simple foundation Islamic studies revision plan for a Sanatayn student. Avoid presenting unverified religious rulings as fact.",
      "Explain how to revise Seerah and Tafsir responsibly, distinguishing the original source from commentary."],
    flashcard: { front: "Is a two-year Sanatayn course identical at every school?", back: "No. Course content and timetables can vary by provider. Use your teacher's current course outline as the authority for your class." },
  },
  {
    id: "foundations",
    title: "Qur'an & Arabic beginners",
    description: "Support for Naazirah, Tajweed, Arabic and other learners.",
    topic: "beginner Qur'an and Arabic study",
    tasks: ["Practise teacher-assigned reading", "Review one Arabic language concept", "Ask for a correction in your next lesson"],
    prompts: ["Help me study Arabic and basic Qur'an reading step by step. Ask one short question at a time; do not claim to hear or grade my recitation.",
      "Create beginner-friendly Arabic vocabulary revision questions without inventing Qur'an quotations or claims of tajweed certification.",
      "Explain how a learner should seek reliable tajweed feedback from a qualified teacher."],
    flashcard: { front: "Can a text-only AI check my makharij or tajweed recitation?", back: "No. Text chat cannot hear or certify pronunciation. Practise with a qualified Qur'an teacher who can listen and correct you." },
  },
] as const;

export type StudentTrack = typeof STUDENT_TRACKS[number]["id"];
export type StudyAction = "explain" | "quiz" | "plan";
export function isStudentTrack(value: string): value is StudentTrack {
  return STUDENT_TRACKS.some(track => track.id === value);
}
export function getStudentTrack(id: StudentTrack) {
  return STUDENT_TRACKS.find(track => track.id === id)!;
}

/** Only prewritten, bounded prompts can be copied to the chat composer. */
export function buildStudentStudyPrompt(trackId: StudentTrack, action: StudyAction): string {
  const track = getStudentTrack(trackId);
  return track.prompts[action === "explain" ? 0 : action === "quiz" ? 1 : 2];
}
