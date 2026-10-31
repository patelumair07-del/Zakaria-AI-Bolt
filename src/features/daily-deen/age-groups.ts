export const AGE_CATEGORIES = ["kids", "teens", "youth", "adults", "middle-aged", "elderly"] as const;
export type AgeCategory = typeof AGE_CATEGORIES[number];

export function getAgeCategory(age: number): AgeCategory | null {
  if (!Number.isInteger(age) || age < 5 || age > 120) return null;
  if (age <= 12) return "kids";
  if (age <= 17) return "teens";
  if (age <= 24) return "youth";
  if (age <= 44) return "adults";
  if (age <= 64) return "middle-aged";
  return "elderly";
}

export const AGE_CATEGORY_LABELS: Record<AgeCategory, string> = {
  kids: "Kids (5–12)",
  teens: "Teens (13–17)",
  youth: "Youth (18–24)",
  adults: "Adults (25–44)",
  "middle-aged": "Middle-aged (45–64)",
  elderly: "Elderly (65+)",
};

export function isAgeCategory(value: unknown): value is AgeCategory {
  return typeof value === "string" && (AGE_CATEGORIES as readonly string[]).includes(value);
}
