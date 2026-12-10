import { STUDENT_TRACKS, type StudentTrack } from "./study-hub";

export type StudyTopicGuide = {
  id: string;
  track: StudentTrack;
  title: string;
  outcome: string;
  steps: readonly [string, string, string];
  teacherQuestion: string;
  sourceBoundary: string;
  chatPrompt: string;
};

/**
 * Learning-method guides, not religious lessons or a school syllabus.
 * They teach learners how to organise and question assigned material.
 * No Qur'an quotation, Hadith wording, legal ruling or doctrine is supplied.
 */
const guides: readonly StudyTopicGuide[] = [
  {id:"hifz-sabaq",track:"hifz",title:"Sabaq: prepare a new portion",outcome:"Turn a teacher-assigned portion into a manageable practice session.",steps:["Write down the exact portion and method your teacher assigned.","Split the work into short sections using your teacher's approach.","Record which section needs another listening and correction session."],teacherQuestion:"Which part should I prioritise, and how should you listen to and correct it?",sourceBoundary:"Use only the Qur'an text, recitation and method approved by your teacher. This guide cannot check wording, pronunciation, tajweed or memorisation.",chatPrompt:"Help me plan a short Hifz sabaq session using only my teacher-assigned portion. Ask me to define a realistic practice block and a question for my teacher. Do not generate Qur'an text or claim to assess recitation."},
  {id:"hifz-sabqi",track:"hifz",title:"Sabqi: organise recent revision",outcome:"Make recent revision visible without treating a checklist as a memorisation score.",steps:["List the recent portions your teacher assigned for revision.","Mark the portions that need another practice session.","Ask your teacher how to balance recent revision with new work."],teacherQuestion:"Which recent portions need listening first, and how often should I revisit them?",sourceBoundary:"Your teacher sets the revision selection and frequency. A tick or confidence label is not proof of accurate memorisation.",chatPrompt:"Help me organise a teacher-approved Hifz sabqi revision list. Ask one planning question at a time. Do not generate Qur'an text, judge memorisation accuracy or replace teacher listening."},
  {id:"hifz-manzil",track:"hifz",title:"Manzil: plan older revision",outcome:"Give older memorisation a deliberate place in a teacher-led routine.",steps:["Record the older portions selected by your teacher.","Choose a realistic revision block that fits your agreed routine.","Note any passages to revisit with your teacher."],teacherQuestion:"Is my current manzil selection and revision pace appropriate?",sourceBoundary:"Do not infer a standard Hifz schedule. Follow your own teacher's plan and ask them to assess recitation.",chatPrompt:"Help me organise a practical manzil revision session around portions my teacher has selected. Keep this to planning and reflection; do not generate Qur'an text or assess recitation."},
  {id:"hifz-routine",track:"hifz",title:"Build a balanced revision routine",outcome:"Prepare a realistic weekly plan to discuss with your Qur'an teacher.",steps:["List the time you can realistically set aside.","Separate new learning, recent revision and older revision.","Take the proposed balance to your teacher before changing your routine."],teacherQuestion:"How should I adjust the balance if I am struggling to retain a portion?",sourceBoundary:"This is a planning worksheet, not a prescribed Hifz timetable or a measure of religious worth.",chatPrompt:"Help me draft a realistic Hifz planning template that separates sabaq, sabqi and manzil. Ask about available study time, then remind me to agree the balance with my teacher. Do not prescribe a universal timetable."},
  {id:"alim-arabic",track:"alim",title:"Arabic grammar: unpack an assigned rule",outcome:"Study one grammar point from the exact text and lesson assigned to you.",steps:["Record the book, chapter and rule as given in class.","Write one example from your assigned lesson and identify what you do not understand.","Compare your explanation with the text and ask your teacher about any mismatch."],teacherQuestion:"Can you explain why this example follows the rule in our assigned text?",sourceBoundary:"No grammar rule or example is supplied here. Use your class text and teacher's terminology; different courses may use different texts.",chatPrompt:"Act as a study partner for an Alimiyyah Arabic grammar lesson. Help me break down one rule from my assigned text by asking questions. Do not invent textbook quotations or claim a school-specific syllabus."},
  {id:"alim-hadith",track:"alim",title:"Hadith study: keep the source trail",outcome:"Create careful notes without treating a citation as authentication.",steps:["Record the exact collection, numbering system and edition shown in your assigned source.","Compare the complete wording and relevant context against that source.","Take questions about grading, variants and interpretation to your qualified teacher."],teacherQuestion:"Which edition and scholarly explanation should I use when references differ?",sourceBoundary:"A collection label or number alone does not authenticate wording, grading or interpretation. No hadith is quoted or graded in this guide.",chatPrompt:"Help me build a source-checking worksheet for a Hadith assigned by my teacher. Ask me to record the exact source, edition, wording and context, then list questions for a qualified teacher. Do not authenticate or invent a Hadith."},
  {id:"alim-fiqh",track:"alim",title:"Fiqh lesson: prepare a precise question",outcome:"Organise a question about an assigned lesson without generating a ruling.",steps:["Write the exact lesson heading and assigned text reference.","Describe the point you do not understand, keeping relevant context separate.","Ask your teacher to explain the text and the scope of the lesson."],teacherQuestion:"What is the intended scope of this passage in our class, and what context matters?",sourceBoundary:"This guide does not answer fiqh questions or issue rulings. Ask a qualified teacher or scholar, especially for personal circumstances.",chatPrompt:"Help me prepare a precise study question about a Fiqh passage from my assigned text. Ask me to identify the passage and what I do not understand. Do not give a ruling or present an AI answer as a fatwa."},
  {id:"alim-tafsir",track:"alim",title:"Tafsir lesson: separate text and commentary",outcome:"Keep the source text, translation and commentary distinct in your notes.",steps:["Record the ayah reference and the exact translation or edition used in class.","Label the commentary or explanation separately from the translation.","Note interpretive questions to raise with your teacher."],teacherQuestion:"Which commentary and interpretive context are we using for this lesson?",sourceBoundary:"This guide provides no tafsir or interpretation. Verify the actual text and commentary with the sources selected by your teacher.",chatPrompt:"Help me organise notes for a Tafsir lesson by separating the Qur'an reference, translation edition, commentary and questions. Do not provide an interpretation or invent a citation."},
  {id:"alim-revision",track:"alim",title:"Consolidate an assigned lesson",outcome:"Turn class notes into a short, source-traceable revision sheet.",steps:["Choose one lesson objective from your teacher's notes.","Write a concise explanation and retain the page or source reference.","Create one question that tests understanding, then check it against the assigned text."],teacherQuestion:"Does my summary preserve the meaning and limits of the lesson?",sourceBoundary:"Summaries are learning aids, not substitutes for the assigned text or teacher explanation.",chatPrompt:"Help me create a revision sheet from an Alimiyyah lesson I have already studied. Ask me for the lesson objective and help structure a summary, source reference and self-check question. Do not add religious claims or citations."},
  {id:"sanatayn-seerah",track:"sanatayn",title:"Seerah: trace the account",outcome:"Keep historical claims connected to the assigned source and its context.",steps:["Record the exact book, author, edition and section assigned.","Separate what the source states from your own summary or question.","Mark uncertain dates, wording or details for teacher review."],teacherQuestion:"How should we understand the source and context for this account?",sourceBoundary:"No historical event, date or report is supplied here. Do not fill gaps from memory or AI-generated guesses.",chatPrompt:"Help me make a source-traceable Seerah revision note from my assigned reading. Separate the source's account, my summary and questions for my teacher. Do not invent events, dates or citations."},
  {id:"sanatayn-aqeedah",track:"sanatayn",title:"Aqeedah: organise lesson concepts",outcome:"Build a clear map of terms and questions from the teacher's lesson.",steps:["List the key terms exactly as introduced in class.","Write the teacher's explanation beside each term, keeping references.","Mark any wording or differences you need your teacher to clarify."],teacherQuestion:"Can you clarify this term and the boundaries of the explanation in our lesson?",sourceBoundary:"This is a note-taking method, not a statement of creed or a source of theological rulings. Use your teacher's approved material.",chatPrompt:"Help me organise an Aqeedah lesson into key terms, teacher-provided explanations and questions. Do not formulate doctrine, issue judgements or invent scholarly citations."},
  {id:"sanatayn-fiqh",track:"sanatayn",title:"Fiqh foundations: clarify the lesson",outcome:"Prepare questions that distinguish a lesson summary from a personal ruling.",steps:["Record the assigned topic and text reference.","Write down the specific concept that needs explanation.","Ask your teacher what context and level of detail the lesson covers."],teacherQuestion:"Is this explanation limited to the assigned lesson, or are there further contexts to study?",sourceBoundary:"No ruling is provided. Personal or practical questions belong with a qualified scholar who can understand the circumstances.",chatPrompt:"Help me prepare a beginner-friendly question about a Fiqh topic in my assigned lesson. Keep it as a question for my teacher; do not issue a ruling or fatwa."},
  {id:"sanatayn-tafsir",track:"sanatayn",title:"Tafsir foundations: compare learning layers",outcome:"Distinguish reference, translation, commentary and personal notes.",steps:["Record the surah and ayah reference from the assigned material.","Label the translation and commentary as separate sources.","Write one question about context or explanation for your teacher."],teacherQuestion:"Which source and commentary should guide this part of our lesson?",sourceBoundary:"This guide does not interpret verses. A structurally valid reference does not verify a quotation or interpretation.",chatPrompt:"Help me structure a Tafsir foundation study note with separate fields for reference, translation, commentary and questions. Do not interpret verses or invent references."},
  {id:"sanatayn-review",track:"sanatayn",title:"Prepare for a lesson review",outcome:"Review a topic using the source and scope your teacher assigned.",steps:["Choose one lesson heading and its assigned reading.","Write three short questions: key idea, source/context and point of uncertainty.","Check your notes against the assigned material and take unresolved questions to class."],teacherQuestion:"Which part of this topic should I revisit before the next lesson?",sourceBoundary:"This is a revision method, not an assessment or replacement for a formal course outline.",chatPrompt:"Help me prepare a short Sanatayn lesson review using my assigned reading. Ask me one question at a time about the key idea, source and uncertainty. Do not add unsourced Islamic facts."},
  {id:"beginner-arabic",track:"foundations",title:"Arabic vocabulary: learn in context",outcome:"Build a small, teacher-approved vocabulary revision routine.",steps:["Choose a small set of words from your lesson or assigned dictionary.","Record the spelling and meaning exactly as taught, with the lesson reference.","Practise recall and ask your teacher about pronunciation or usage."],teacherQuestion:"Can you check my pronunciation and whether I have understood this word in context?",sourceBoundary:"No Arabic vocabulary list or translation is supplied. Verify meanings and pronunciation with the assigned resource and teacher.",chatPrompt:"Help me organise vocabulary revision from my Arabic lesson. Ask me to work from words I already have in my assigned material. Do not invent Qur'an quotations or claim to assess pronunciation."},
  {id:"beginner-reading",track:"foundations",title:"Naazirah: prepare a reading practice",outcome:"Make a simple plan for teacher-assigned reading practice.",steps:["Record the reading section your teacher assigned.","Practise using the method and pace your teacher demonstrated.","Note a place where you want your teacher to listen and correct you."],teacherQuestion:"Could you listen to this section and show me what to improve?",sourceBoundary:"Text chat cannot hear recitation, assess makharij or certify reading. A qualified Qur'an teacher must listen and correct.",chatPrompt:"Help me plan a short Naazirah practice session around a reading section assigned by my teacher. Keep it to planning and reflection. Do not generate Qur'an text or claim to hear or grade recitation."},
  {id:"beginner-tajweed",track:"foundations",title:"Tajweed: prepare for teacher feedback",outcome:"Turn a correction from your teacher into a focused practice reminder.",steps:["Write the correction in the wording your teacher used.","Record the example or page from your assigned lesson.","Ask your teacher to listen again and confirm whether the correction is improving."],teacherQuestion:"Can you listen again and explain what I should adjust?",sourceBoundary:"This guide does not teach or grade Tajweed. Audio feedback and correction must come from a qualified Qur'an teacher.",chatPrompt:"Help me organise a Tajweed practice reminder based only on feedback already given by my teacher. Do not teach a rule from memory, assess audio or claim certification."},
  {id:"beginner-lesson",track:"foundations",title:"After class: consolidate one idea",outcome:"Keep a short record of what to practise and what to ask next.",steps:["Choose one point from today's assigned lesson.","Explain it in your own words, then compare with your lesson notes.","Write one question to take to your next class."],teacherQuestion:"Have I understood this correctly, and what should I practise next?",sourceBoundary:"Your teacher and assigned material remain the authority for lesson content. This exercise does not certify understanding.",chatPrompt:"Help me consolidate one idea from a beginner Qur'an or Arabic lesson. Ask me to explain it in my own words, then help me write a question for my teacher. Do not add unverified religious content."},
];

export function getStudyTopicGuides(track: StudentTrack): readonly StudyTopicGuide[] {
  return guides.filter(guide => guide.track === track);
}

export function getStudyTopicGuide(track: StudentTrack, id: string): StudyTopicGuide | undefined {
  return getStudyTopicGuides(track).find(guide => guide.id === id);
}

export type StudyTopicGuideNavigation = {
  previous: StudyTopicGuide | undefined;
  next: StudyTopicGuide | undefined;
  position: number;
  total: number;
};

/**
 * The authored order is a suggested way to browse these study-method guides,
 * not a formal syllabus, prerequisite chain or assessment sequence.
 */
export function getStudyTopicGuideNavigation(track: StudentTrack, id: string): StudyTopicGuideNavigation {
  const trackGuides = getStudyTopicGuides(track);
  const index = trackGuides.findIndex(guide => guide.id === id);
  if (index < 0) return { previous: undefined, next: undefined, position: 0, total: trackGuides.length };
  return {
    previous: index > 0 ? trackGuides[index - 1] : undefined,
    next: index < trackGuides.length - 1 ? trackGuides[index + 1] : undefined,
    position: index + 1,
    total: trackGuides.length,
  };
}

function boundedText(value: unknown, minimum: number, maximum: number): value is string {
  return typeof value === "string" && value.trim().length >= minimum && value.length <= maximum;
}

/** Runtime validation for imported or otherwise untrusted guide-shaped values. */
export function isStudyTopicGuide(value: unknown): value is StudyTopicGuide {
  try {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const guide = value as Partial<StudyTopicGuide>;
    // A guide must carry its own fields; prototype inheritance is not a valid
    // substitute for imported data and can otherwise disguise missing fields.
    const required = ["id", "track", "title", "outcome", "steps", "teacherQuestion", "sourceBoundary", "chatPrompt"] as const;
    if (required.some(key => !Object.prototype.hasOwnProperty.call(guide, key))) return false;
    const validTrack = STUDENT_TRACKS.some(track => track.id === guide.track);
    if (!boundedText(guide.id, 3, 80) || !validTrack ||
        !boundedText(guide.title, 9, 120) || !boundedText(guide.outcome, 21, 300) ||
        !Array.isArray(guide.steps) || guide.steps.length !== 3 ||
        !boundedText(guide.teacherQuestion, 21, 300) ||
        !boundedText(guide.sourceBoundary, 41, 500) ||
        !boundedText(guide.chatPrompt, 51, 500)) return false;

    // Check indexed own properties directly. Array.from() would invoke a
    // caller-controlled iterator, which could conceal sparse or inherited slots.
    for (let index = 0; index < 3; index += 1) {
      if (!Object.prototype.hasOwnProperty.call(guide.steps, index) ||
          !boundedText(guide.steps[index], 11, 400)) return false;
    }
    return true;
  } catch {
    // Malformed accessors/proxies are invalid input, not a reason to crash UI.
    return false;
  }
}
