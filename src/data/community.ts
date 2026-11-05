/**
 * Community announcements and services.
 *
 * Status:
 * - "verified": confirmed activity or service.
 * - "proposed": under consideration — NOT confirmed. Never presented as active.
 *
 * Do not invent dates, times, contacts, or locations for any entry.
 */

export type AnnouncementStatus = "verified" | "proposed";

export interface Announcement {
  id: string;
  title: string;
  summary: string;
  status: AnnouncementStatus;
}

export const announcements: Announcement[] = [
  {
    id: "ann-volunteer",
    title: "Volunteering opportunities",
    summary:
      "Zakaria community welcomes volunteers for teaching, events, and welfare support. Verified roles and contact details to be confirmed with the office.",
    status: "verified",
  },
  {
    id: "ann-welfare",
    title: "Welfare support",
    summary:
      "Community welfare support for families in need. Verified access and referral details to be confirmed with the office.",
    status: "verified",
  },
  {
    id: "ann-jumua",
    title: "Jumu'ah prayer",
    summary:
      "Weekly Friday congregational prayer at Zakaria Masjid. Verified Khutbah times to be confirmed with the masjid directly.",
    status: "verified",
  },
  {
    id: "ann-proposed-app",
    title: "Community app (proposed)",
    summary:
      "A dedicated mobile app for announcements and prayer reminders is under consideration. This is a proposed enhancement, not a confirmed service.",
    status: "proposed",
  },
];
