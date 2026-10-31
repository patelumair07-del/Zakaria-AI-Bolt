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
      "What are the prayer times at Zakaria Masjid today?",
      "How do I enquire about Nikah, funeral or Shahada services?",
      "What is the contact number for Zakaria Masjid and the Education Centre?",
    ],
  },
  {
    id: "islamic-learning",
    title: "Islamic Learning",
    description: "Qur’an learning, Madrasah, SEND learning support, ladies’ classes and adult Islamic studies.",
    icon: "book",
    promptExamples: [
      "What are the five pillars of Islam?",
      "What does Zakaria Madrasah teach, and how do I enquire?",
      "How can I ask about SEND Madrasah?",
      "Does Zakaria offer adult Islamic classes such as Sanatain?",
      "What learning is described on the ladies’ Islamic classes page?",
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
      "What are the Five Masjid A'maals, and are they obligatory?",
      "What are Imaan, Salah, Ilm and Dhikr, Ikram, Ikhlas and Da'wah?",
      "What is gasht, Ta'leem and Mashwara?",
      "What should I know before sharing an Islamic teaching?",
      "How do I enquire about local Tabligh at Zakaria Masjid?",
    ],
  },
  {
    id: "rida",
    title: "Rida Boys & Rida Girls",
    description: "Find source-linked information about Rida Boys High School, Rida Girls High School and Rida Early Years Nursery. Admissions, vacancies and term details must be confirmed with each institution.",
    icon: "users",
    promptExamples: [
      "What is Rida Boys High School and how do I contact it?",
      "What is Rida Girls High School and how do I contact it?",
      "What does Rida Early Years Nursery offer?",
      "What should I confirm before applying to a Rida school?",
    ],
  },
  {
    id: "community",
    title: "Community",
    description: "Explore published community aims, education and service enquiry routes. Current events, welfare support and programme availability must be confirmed through official channels.",
    icon: "heart",
    promptExamples: [
      "How can I ask about volunteering or community outreach?",
      "How do I contact Zakaria Education Centre about classes?",
      "How can I ask about Nikah, funeral or Shahada services?",
      "What local Tabligh arrangements are confirmed by Zakaria Masjid?",
    ],
  },
];

export const examplePrompts: string[] = [
  "What are the prayer times at Zakaria Masjid?",
  "What does Zakaria Madrasah teach, and how do I enquire?",
  "What is Rida Boys High School and how do I contact it?",
  "What is Rida Girls High School and how do I contact it?",
  "What are the Six Points of Tabligh?",
  "What are the Five Masjid A'maals?",
  "How can I learn about da'wah respectfully?",
  "How can I ask about Nikah or funeral services?",
  "How can I volunteer or support the community?",
  "What should a new Muslim know about visiting a masjid?",
  "Can you explain the five pillars of Islam?",
  "Show me Qur'an 2:255",
];
