/**
 * User-controlled draft questions only, never a verified answer, message send,
 * admissions decision or endorsement from any institution.
 */
export const COMMUNITY_INSTITUTIONS = [
  { id: "zakaria-masjid", label: "Zakaria Masjid" },
  { id: "zakaria-madrasah", label: "Zakaria Madrasah" },
  { id: "zakaria-education", label: "Zakaria Education Centre" },
  { id: "rida-boys", label: "Rida Boys High School" },
  { id: "rida-girls", label: "Rida Girls High School" },
  { id: "rida-nursery", label: "Rida Early Years Nursery" },
] as const;

export const COMMUNITY_TOPICS = [
  { id: "application", label: "Admissions or enrolment", question: "What are the current entry requirements, application steps and official deadlines, if applicable?" },
  { id: "learning", label: "Learning and course choices", question: "Which current learning programmes are offered and who should I contact to check eligibility and availability?" },
  { id: "schedule", label: "Class times, events and timetables", question: "Where can I find the latest dated programme information, including any changes or closures?" },
  { id: "access", label: "Accessibility and additional support", question: "Who can explain the current accessibility arrangements and appropriate support for learners with additional needs?" },
  { id: "fees", label: "Fees and assistance", question: "Are there published fees, funding arrangements or available assistance, and where are the official terms?" },
  { id: "volunteer", label: "Volunteering or community involvement", question: "Is there a current volunteering or community contact process and any safeguarding requirements?" },
] as const;

export type CommunityInstitution = (typeof COMMUNITY_INSTITUTIONS)[number]["id"];
export type CommunityTopic = (typeof COMMUNITY_TOPICS)[number]["id"];

export function prepareCommunityEnquiry(institution: CommunityInstitution, topic: CommunityTopic, context = ""): {
  heading: string; questions: string[]; message: string; caveat: string;
} {
  const org=COMMUNITY_INSTITUTIONS.find(x=>x.id===institution);
  const focus=COMMUNITY_TOPICS.find(x=>x.id===topic);
  if(!org||!focus)throw new Error("Choose a listed institution and topic");
  const safeContext = context.replace(/[\\u0000-\\u001f\\u007f]/g, " ").replace(/\\s+/g, " ").trim().slice(0, 240);
  const questions=[
    focus.question,
    "Which official website or dated notice should I use to check the most current information?",
    "What is the appropriate official contact route for follow-up questions?",
  ];
  const message=[
    "Assalamu Alaikum,",
    "",
    "I'm preparing an enquiry for "+org.label+" about "+focus.label.toLowerCase()+".",
    ...(safeContext ? ["", "A little more context: " + safeContext] : []),
    "",
    ...questions.map((q,i)=>(i+1)+". "+q),
    "",
    "JazakAllah Khair.",
  ].join("\n");
  return {
    heading: "Enquiry questions for "+org.label,
    questions,
    message,
    caveat:"This is an independently prepared draft, not a message from the institution or proof of available classes, admission arrangements or support. Keep sensitive or identifying information out of this draft. Check the institution's own contact details before sending.",
  };
}
