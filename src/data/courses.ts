/**
 * Course catalog for Zakaria Masjid and Education Centre.
 *
 * Status meanings:
 * - "verified": confirmed as offered by Zakaria institutions.
 * - "proposed": under consideration — NOT confirmed. Never presented as available.
 *
 * Course details (schedules, ages, enrolment) are intentionally generic.
 * Verified specifics must be confirmed with Zakaria Masjid directly.
 * Do not invent schedule, fee, or enrolment details.
 */

export type CourseStatus = "verified" | "proposed";

export interface Course {
  id: string;
  name: string;
  category: string;
  description: string;
  status: CourseStatus;
}

export const courses: Course[] = [
  {
    id: "rida-boys",
    name: "Rida Boys",
    category: "Youth",
    description:
      "Weekend Islamic learning and activities for boys. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "rida-girls",
    name: "Rida Girls",
    category: "Youth",
    description:
      "Weekend Islamic learning and activities for girls. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "rida-early-years",
    name: "Rida Early Years",
    category: "Youth",
    description:
      "Foundational Islamic learning for young children. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "paradise-primary",
    name: "Paradise Primary",
    category: "School",
    description:
      "Primary education with an Islamic ethos. Verified details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "zakaria-madrasah",
    name: "Zakaria Madrasah",
    category: "Madrasah",
    description:
      "Evening and weekend Qur'an and Islamic studies classes. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "send-madresah",
    name: "SEND Madressah",
    category: "Madrasah",
    description:
      "Special educational needs and disabilities Islamic learning. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "hifz",
    name: "Hifz Programme",
    category: "Quran",
    description:
      "Memorisation of the Qur'an with structured guidance. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "naazirah",
    name: "Naazirah",
    category: "Quran",
    description:
      "Reading and recitation of the Qur'an from the text. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "alimiyyah",
    name: "Alimiyyah",
    category: "Advanced Studies",
    description:
      "Advanced Islamic scholarship programme covering Arabic, Fiqh, Hadith, and Tafsir. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "sanatayn",
    name: "Sanatayn",
    category: "Advanced Studies",
    description:
      "Two-year Islamic studies course for adults. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "tajweed",
    name: "Tajweed",
    category: "Quran",
    description:
      "Rules of Qur'anic recitation. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "arabic-language",
    name: "Arabic Language",
    category: "Language",
    description:
      "Classical and modern Arabic language classes. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "ladies-classes",
    name: "Ladies' Classes",
    category: "Community",
    description:
      "Islamic learning classes for sisters. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "dawah",
    name: "Da'wah Programme",
    category: "Community",
    description:
      "Inviting others to Islam through character and teaching. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "tabligh",
    name: "Tabligh Programme",
    category: "Community",
    description:
      "Community outreach and religious revival work. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "youth-programme",
    name: "Youth Programme",
    category: "Youth",
    description:
      "Structured activities and mentoring for young people. Verified schedule and enrolment details to be confirmed with the education office.",
    status: "verified",
  },
  {
    id: "proposed-online-classes",
    name: "Online Classes (proposed)",
    category: "Proposed",
    description:
      "Remote learning access for community members who cannot attend in person. This is a proposed enhancement, not a confirmed programme.",
    status: "proposed",
  },
  {
    id: "proposed-family-counselling",
    name: "Family Support (proposed)",
    category: "Proposed",
    description:
      "Islamic family guidance and support service. This is a proposed enhancement, not a confirmed programme.",
    status: "proposed",
  },
];

/** The 12 optional saved course checkmarks. */
export const CHECKMARK_COURSES: Course[] = courses.filter(
  (c) => c.status === "verified",
).slice(0, 12);

export function isCheckmarkCourse(courseId: string): boolean {
  return CHECKMARK_COURSES.some((c) => c.id === courseId);
}
