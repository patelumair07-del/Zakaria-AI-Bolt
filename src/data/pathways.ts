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
    description: "Explore topics related to the masjid — prayer, facilities, and services. Verified local details will appear here once confirmed.",
    icon: "mosque",
    promptExamples: [
      "What can I learn about the masjid?",
      "How do I find Zakaria Masjid?",
    ],
  },
  {
    id: "islamic-learning",
    title: "Islamic Learning",
    description: "General Islamic knowledge, guidance on practices, and learning resources.",
    icon: "book",
    promptExamples: [
      "What are the five pillars of Islam?",
      "How do I start learning about Islam?",
    ],
  },
  {
    id: "tabligh-dawah",
    title: "Tabligh & Da'wah",
    description: "Sharing and inviting others to Islam through good character and teaching.",
    icon: "compass",
    promptExamples: [
      "What is Tabligh?",
      "How can I share Islam with my neighbours?",
    ],
  },
  {
    id: "rida",
    title: "Rida Boys & Rida Girls",
    description: "Explore youth-related topics within the Zakaria community. Verified programme details will appear here once confirmed.",
    icon: "users",
    promptExamples: [
      "What is there for young people in the community?",
      "Tell me about Rida Boys and Rida Girls",
    ],
  },
  {
    id: "community",
    title: "Community",
    description: "Explore ways to take part in community life. Verified events and support details will appear here once confirmed.",
    icon: "heart",
    promptExamples: [
      "How can I get involved in the community?",
      "What community activities can I find out about?",
    ],
  },
];

export const examplePrompts: string[] = [
  "What is Tabligh?",
  "What are the five pillars of Islam?",
  "How can I get involved in the community?",
];
