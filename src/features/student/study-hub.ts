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

/** First unticked task in the learner's own session checklist; -1 means all are ticked. */
export function nextPracticeTaskIndex(completed: readonly boolean[]): number {
  return completed.findIndex(done => !done);
}

/** Only prewritten, bounded prompts can be copied to the chat composer. */
export function buildStudentStudyPrompt(trackId: StudentTrack, action: StudyAction): string {
  const track = getStudentTrack(trackId);
  return track.prompts[action === "explain" ? 0 : action === "quiz" ? 1 : 2];
}

/**
 * A small session-only, deterministic self-review deck. These cards assess
 * study habits only: nobody's recitation, religious correctness, or grade.
 */
export type SelfReviewCard = { front: string; back: string };
export type ReviewDecision = "again" | "comfortable";
const EXTRA_REVIEW_CARDS: Record<StudentTrack, readonly [SelfReviewCard, SelfReviewCard, SelfReviewCard, SelfReviewCard]> = {
  hifz: [
    { front: "Why revisit portions you learnt last week?", back: "Previously learned material can fade without revision. Put it in your teacher-approved sabqi/manzil routine and ask them to listen when possible." },
    { front: "What should you do after finding a difficult memorisation passage?", back: "Note the portion for another practice session. Do not assume a text chatbot can hear mistakes in pronunciation or memorisation." },
    { front: "What is useful to note after a revision session?", back: "Write down the portion you practised and what you want to revisit. Ask your teacher how to prioritise corrections; this note is not a measure of memorisation accuracy." },
    { front: "How should you respond when a portion feels secure today?", back: "Keep following the revision schedule agreed with your teacher. One comfortable session does not prove long-term retention or replace listening and correction." },
  ],
  alim: [
    { front: "How could you approach a difficult Arabic grammar lesson?", back: "Find the exact rule in your course materials, work through a small example, and ask your teacher where your reasoning differs." },
    { front: "What is a safe way to prepare a fiqh question for class?", back: "Record the relevant context, your course text, and the point you do not understand. Ask a qualified scholar or teacher rather than guessing a ruling." },
    { front: "What should you do when two class notes seem to disagree?", back: "Check the exact wording and context in your assigned text, note both explanations, and ask your teacher to clarify. Do not resolve a scholarly disagreement from a chatbot guess." },
    { front: "How can you make a useful revision question from a lesson?", back: "Turn one definition, rule or example from your assigned material into a short question. Keep the source or page reference beside it so you can verify the answer." },
  ],
  sanatayn: [
    { front: "How can you prepare for a Seerah lesson?", back: "Read the assigned material, note where and when the account comes from, and bring uncertain details to your teacher." },
    { front: "Why separate Qur'an translation from tafsir in revision notes?", back: "Translation conveys an interpretation of wording; tafsir provides wider explanation and scholarly context. Verify the edition and commentary you use." },
    { front: "What makes a useful Seerah revision note?", back: "Keep the key point brief and record which assigned source it came from. Mark uncertain dates or details as questions for your teacher instead of filling gaps by guessing." },
    { front: "How can you check whether a revision summary is reliable?", back: "Compare it with the assigned text or trusted commentary, preserve the context, and ask your teacher about anything that does not match." },
  ],
  foundations: [
    { front: "What should you practise after an Arabic vocabulary lesson?", back: "Revisit a small teacher-assigned set of words, check meanings from the lesson material, then practise using them in context." },
    { front: "Who can assess your tajweed pronunciation?", back: "A qualified teacher who listens to your recitation and corrects it. A text-only chatbot cannot certify pronunciation." },
    { front: "What can you do when an Arabic word is difficult to remember?", back: "Review the word in the lesson context, practise it in a short example, and check its meaning with your teacher or assigned dictionary." },
    { front: "What should you do when you are unsure about a Qur'an reading?", back: "Pause and ask a qualified Qur'an teacher to listen and guide you. Do not rely on text chat to check pronunciation, makharij or tajweed." },
  ],
};

export function getSelfReviewCards(track: StudentTrack): readonly SelfReviewCard[] {
  return [getStudentTrack(track).flashcard, ...EXTRA_REVIEW_CARDS[track]];
}

/**
 * Select the next unseen card first, then a card marked "again".
 * -1 means every card was marked "comfortable". This is a learner's subjective
 * self-report, never an accuracy or memorisation score.
 */
export function nextSelfReviewIndex(
  decisions: readonly (ReviewDecision | null)[],
  currentIndex: number,
): number {
  if (decisions.length === 0 || !Number.isInteger(currentIndex) || currentIndex < 0 || currentIndex >= decisions.length) return -1;
  for (let offset = 1; offset <= decisions.length; offset++) {
    const i = (currentIndex + offset) % decisions.length;
    if (decisions[i] === null) return i;
  }
  for (let offset = 1; offset <= decisions.length; offset++) {
    const i = (currentIndex + offset) % decisions.length;
    if (decisions[i] === "again") return i;
  }
  return -1;
}


/**
 * A flexible self-study route, not a formal syllabus or timetable.
 * Stage completion is a learner's own planning signal, never a grade.
 */
export type LearningJourneyStage = {
  id: string;
  title: string;
  purpose: string;
  activity: string;
  checkpoint: string;
};
const LEARNING_JOURNEYS: Record<StudentTrack, readonly LearningJourneyStage[]> = {
  hifz: [
    {id:"prepare",title:"Agree your revision focus",purpose:"Choose a teacher-assigned portion and a realistic amount of time.",activity:"Write down the surah or portion your teacher asked you to prepare.",checkpoint:"Confirm the portion and target with your Qur'an teacher."},
    {id:"new-learning",title:"Work on the new portion",purpose:"Keep new memorisation focused and manageable.",activity:"Practise the assigned sabaq in short sections using your teacher's method.",checkpoint:"Ask your teacher to listen and correct the new portion."},
    {id:"recent-review",title:"Reconnect recent portions",purpose:"Keep recently learned material active alongside new work.",activity:"Review the sabqi portions on the schedule agreed with your teacher.",checkpoint:"Ask which recent portions need more attention."},
    {id:"older-review",title:"Maintain older memorisation",purpose:"Give older portions a deliberate place in your routine.",activity:"Revise the manzil portion selected with your teacher and note what needs another session.",checkpoint:"Review the balance of sabaq, sabqi and manzil with your teacher."},
  ],
  alim: [
    {id:"orient",title:"Orient to your assigned text",purpose:"Know the lesson, edition and learning outcome your teacher set.",activity:"Record the exact book, chapter or lesson reference from your class.",checkpoint:"Check the scope and terminology with your teacher."},
    {id:"understand",title:"Build understanding",purpose:"Work through one concept before moving to the next.",activity:"Summarise one rule or argument in your own words and keep its source reference.",checkpoint:"Ask your teacher to clarify any step you cannot justify from the text."},
    {id:"connect",title:"Connect evidence and context",purpose:"Notice how wording, context and scholarly explanation relate.",activity:"Prepare one question about a source, definition or difference in explanation.",checkpoint:"Discuss the question with a qualified teacher; do not rely on an AI guess for a ruling."},
    {id:"consolidate",title:"Consolidate and revisit",purpose:"Turn the lesson into useful revision material.",activity:"Create a short set of questions from your assigned material and revisit them later.",checkpoint:"Check your summary against the class text and teacher's explanation."},
  ],
  sanatayn: [
    {id:"orient",title:"Set the lesson context",purpose:"Start from the actual lesson and source selected by your teacher.",activity:"Note the topic, assigned reading and one question you want answered.",checkpoint:"Confirm the lesson scope with your teacher."},
    {id:"understand",title:"Understand the main ideas",purpose:"Separate key terms, explanations and examples.",activity:"Write a short summary of one idea from the assigned material.",checkpoint:"Check the summary and terminology with your teacher."},
    {id:"source",title:"Check sources and context",purpose:"Keep source text distinct from translation or commentary.",activity:"Record the source or edition used and mark uncertain details as questions.",checkpoint:"Ask your teacher to resolve uncertainty rather than filling gaps by guessing."},
    {id:"revise",title:"Revisit and explain",purpose:"Strengthen recall without treating a checklist as an assessment.",activity:"Explain the lesson's main idea aloud or in notes, then revisit the assigned text.",checkpoint:"Ask for feedback on your understanding at the next lesson."},
  ],
  foundations: [
    {id:"start",title:"Choose one small learning goal",purpose:"Keep beginner practice focused and teacher-guided.",activity:"Choose one assigned reading, tajweed point or Arabic concept.",checkpoint:"Ask your teacher what to prioritise first."},
    {id:"practise",title:"Practise in short sessions",purpose:"Build consistency without rushing through unfamiliar material.",activity:"Repeat the teacher-assigned exercise and note where you hesitate.",checkpoint:"Have a qualified teacher listen to recitation and correct pronunciation."},
    {id:"understand",title:"Connect words and meaning",purpose:"Develop understanding alongside reading practice.",activity:"Review a small vocabulary set or grammar point from your lesson.",checkpoint:"Check meanings and examples against your teacher's material."},
    {id:"review",title:"Review and ask for feedback",purpose:"Use mistakes as questions for the next lesson.",activity:"Bring one specific question or difficult example to your next session.",checkpoint:"Ask your teacher to confirm what to practise next; text AI cannot certify tajweed."},
  ],
};

export function getLearningJourney(track: StudentTrack): readonly LearningJourneyStage[] {
  return LEARNING_JOURNEYS[track];
}

/** Return the first stage not yet ticked, or -1 when the learner has ticked all stages. */
export function nextLearningJourneyStage(completed: readonly boolean[]): number {
  return completed.findIndex(done => !done);
}


export type StudyResourceRoute = "surah" | "quran-references" | "hadith-guide" | "scholar";
export type StudyResource = { title: string; description: string; route: StudyResourceRoute };
const STUDY_RESOURCES: Record<StudentTrack, readonly StudyResource[]> = {
  hifz: [
    {title:"Surah Practice",description:"Practise recognising surah numbers. This does not assess memorisation or recitation.",route:"surah"},
    {title:"Qur'an References",description:"Check a numbered surah and ayah against the linked source.",route:"quran-references"},
  ],
  alim: [
    {title:"Hadith Study Guide",description:"Review the checks needed before repeating a hadith claim.",route:"hadith-guide"},
    {title:"Qur'an References",description:"Open a numbered Qur'an reference at the linked source.",route:"quran-references"},
    {title:"Ask a Scholar",description:"Prepare a question for qualified scholarly guidance.",route:"scholar"},
  ],
  sanatayn: [
    {title:"Qur'an References",description:"Check the surah and ayah reference for assigned reading.",route:"quran-references"},
    {title:"Hadith Study Guide",description:"Understand source, wording, grading and context checks.",route:"hadith-guide"},
    {title:"Ask a Scholar",description:"Prepare a question for a qualified teacher or scholar.",route:"scholar"},
  ],
  foundations: [
    {title:"Surah Practice",description:"Practise recognising surah numbers; this is not a recitation assessment.",route:"surah"},
    {title:"Qur'an References",description:"Check a numbered surah and ayah using the linked source.",route:"quran-references"},
  ],
};

/** Existing internal routes only; no external source or institution is invented here. */
export function getStudyResources(track: StudentTrack): readonly StudyResource[] {
  return STUDY_RESOURCES[track];
}
