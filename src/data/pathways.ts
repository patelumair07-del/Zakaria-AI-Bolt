export type PathwayId = "masjid" | "islamic-learning" | "tabligh-dawah" | "rida" | "community";

export interface Pathway {
  id: PathwayId;
  title: string;
  description: string;
  icon: string;
  promptExamples: string[];
}

export const pathways: Pathway[] = [
  {
    id: "masjid",
    title: "Masjid",
    description: "Explore prayer guidance, education, Nikah, funeral and Shahada enquiry routes. Live times and current service availability must still be confirmed.",
    icon: "mosque",
    promptExamples: [
      "Where can I check the current prayer and jamaat timetable?",
      "How can I prepare an enquiry about Nikah, funeral or Shahada services?",
      "What should I check before visiting Zakaria Masjid?",
    ],
  },
  {
    id: "islamic-learning",
    title: "Islamic Learning",
    description: "Qur’an learning, Madrasah, SEND learning support, ladies’ classes and adult Islamic studies.",
    icon: "book",
    promptExamples: [
      "What are the five pillars of Islam?",
      "What does Zakaria Madrasah teach, and where can I find its official enquiry route?",
      "What should I ask about SEND Madrasah learning support?",
      "What does Sanatain study generally involve?",
      "What should I check on the official page for ladies’ Islamic classes?",
    ],
  },
  {
    id: "tabligh-dawah",
    title: "Da'wah & Tabligh",
    description: "Learn about respectful da’wah, sharing knowledge carefully, and how to ask about local Tabligh arrangements without assuming a current schedule.",
    icon: "compass",
    promptExamples: [
      "What is da'wah in Islam?",
      "How can I share Islam respectfully with my neighbours?",
      "What are the Six Points of Tabligh, explained one by one?",
      "What are the Five Masjid A'maals?",
      "Are the Five Masjid A'maals obligatory in Islam?",
      "What are Imaan, Salah, Ilm and Dhikr, Ikram, Ikhlas and Da'wah?",
      "What is gasht, Ta'leem and Mashwara?",
      "What should I verify before sharing an Islamic teaching?",
      "How can I make an enquiry about local Tabligh arrangements without assuming a current schedule?",
    ],
  },
  {
    id: "rida",
    title: "Rida Boys & Rida Girls",
    description: "Find source-linked information about Rida Boys High School, Rida Girls High School and Rida Early Years Nursery. Admissions, vacancies and term details must be confirmed with each institution.",
    icon: "users",
    promptExamples: [
      "What is Rida Boys High School?",
      "What is Rida Girls High School?",
      "What does Rida Early Years Nursery offer?",
      "What should I confirm directly with a school before applying?",
    ],
  },
  {
    id: "community",
    title: "Community",
    description: "Explore published community aims, education and service enquiry routes. Current events, welfare support and programme availability must be confirmed through official channels.",
    icon: "heart",
    promptExamples: [
      "How can I prepare an enquiry about volunteering or community outreach?",
      "Help me draft a polite enquiry to the Education Centre about a course.",
      "Where can I find the official Zakaria Education Centre contact route?",
      "What information should I have ready when asking about Nikah, funeral or Shahada services?",
      "How can I check whether a local Tabligh activity has been officially confirmed?",
    ],
  },
];

/**
 * First-use suggestions deliberately avoid asking the assistant to invent
 * live prayer times, current contact details, admissions status or event dates.
 * Users are directed to verification/enquiry routes for changing local facts.
 */
export const examplePrompts: string[] = [
  "Can you explain the five pillars of Islam?",
  "Show me Qur'an 2:255",
  "What are the Six Points of Tabligh?",
  "How can I learn about da'wah respectfully?",
  "Where can I check the current prayer and jamaat timetable?",
  "What does Zakaria Madrasah teach?",
  "What is Rida Boys High School?",
  "What is Rida Girls High School?",
  "What are the Five Masjid A'maals, and are they obligatory?",
  "How can I prepare an enquiry about Nikah or funeral services?",
  "How can I volunteer in my local community?",
  "What should a new Muslim know about visiting a masjid?",
];
