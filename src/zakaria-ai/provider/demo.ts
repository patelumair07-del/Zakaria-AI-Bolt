/**
 * Demo AI provider.
 *
 * The only provider wired up in this stage. Returns clearly-labelled
 * prototype responses — no live AI model is connected. This keeps the
 * chat interface working while the real provider architecture is in place.
 */

import type { AiProvider, AiProviderRequest, AiProviderResponse } from "./types";

const demoRules: Array<{ keywords: string[]; response: string }> = [
  {
    keywords: ["prayer time", "jumu'ah", "jumua", "jumuah", "namaz time", "salah time", "prayer times"],
    response:
      "I don't currently have verified Zakaria Masjid prayer or Jumu'ah times. " +
      "Please check the masjid notice board or official channel for accurate times. " +
      "[Prototype response — no live AI is connected.]",
  },
  {
    keywords: ["tabligh", "dawah", "da'wah"],
    response:
      "Tabligh and Da'wah refer to the effort of inviting people towards Islam through good character, remembrance, and sharing its teachings. " +
      "For guidance specific to your situation, please speak with a qualified scholar. " +
      "[Prototype response — no live AI is connected.]",
  },
  {
    keywords: ["quran", "qur'an", "verse", "ayah", "hadith", "prophet said"],
    response:
      "I'm not able to provide specific Qur'an verses or hadith in this prototype. " +
      "For accurate references, please consult a qualified scholar or a verified source. " +
      "[Prototype response — no live AI is connected.]",
  },
  {
    keywords: ["programme", "program", "event", "announcement", "class", "schedule"],
    response:
      "I don't currently have verified information about Zakaria Masjid programmes or events. " +
      "Please check the masjid notice board or official channel for current details. " +
      "[Prototype response — no live data is connected.]",
  },
  {
    keywords: ["rida boys", "rida girls", "rida"],
    response:
      "Rida Boys and Rida Girls are community pathways within the Zakaria community. " +
      "I don't have verified programme details yet. " +
      "For current activities, please contact the community organisers through official channels. " +
      "[Prototype response — no live data is connected.]",
  },
  {
    keywords: ["contact", "phone", "email", "address", "number"],
    response:
      "I don't have verified contact details for Zakaria Masjid. " +
      "Please obtain contact information from an official source. " +
      "[Prototype response — no live data is connected.]",
  },
  {
    keywords: ["islam", "muslim", "faith", "belief", "five pillars", "shahada"],
    response:
      "Islam is founded on five pillars: the declaration of faith (Shahada), prayer (Salah), charity (Zakat), fasting (Sawm), and pilgrimage (Hajj). " +
      "For a deeper understanding, please consult a qualified scholar. " +
      "[Prototype response — no live AI is connected.]",
  },
  {
    keywords: ["ramadan", "fasting", "sawm", "fast"],
    response:
      "Ramadan is the month of fasting in Islam, observed from dawn to sunset. " +
      "For specific rulings or guidance, please consult a qualified scholar. " +
      "[Prototype response — no live AI is connected.]",
  },
];

const defaultResponse =
  "Thanks for your question! I'm not connected to a live AI model yet, so I can't give you a real answer at the moment. " +
  "When this prototype is connected, I'll be able to help with general Islamic guidance and verified Zakaria community information. " +
  "For religious rulings, please consult a qualified scholar. " +
  "[Prototype response — no live AI is connected.]";

const DELAY_MS = 700;

export const demoProvider: AiProvider = {
  id: "demo",
  name: "Demo Provider (no live AI)",
  isLive: false,

  generate(request: AiProviderRequest): Promise<AiProviderResponse> {
    const lower = request.message.toLowerCase();
    const match = demoRules.find((rule) =>
      rule.keywords.some((kw) => lower.includes(kw)),
    );

    return new Promise((resolve) => {
      setTimeout(
        () =>
          resolve({
            content: match?.response ?? defaultResponse,
            mode: "demo",
          }),
        DELAY_MS,
      );
    });
  },
};
