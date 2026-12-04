import type { InterfaceLanguage } from "./interface-language";

/**
 * Interface chrome only. Don't silently translate religious sources, user
 * messages, retrieved citations, consent statements, or legal disclosures.
 * Those require separate source/translation review.
 */
export const CHAT_COPY = {
  en: {
    regionLabel: "Chat with Zakaria AI",
    modeHeading: "How would you like to learn?",
    modeNote: "Your choice stays in this session",
    answerStyleLabel: "Answer style",
    examplesLabel: "Example prompts",
    inputLabel: "Type your question",
    inputPlaceholder: "Type your question…",
    sendLabel: "Send message",
    keyboardHint: "Press Enter to send · Shift+Enter for a new line",
    verifiedNotice: "Local mosque information is only provided when verified",
    clearChat: "Clear conversation",
    chatLog: "Chat messages",
    questionCount: (count: number) => `${count} ${count === 1 ? "question" : "questions"} in this conversation`,
  },
  ur: {
    regionLabel: "زکریا اے آئی سے گفتگو",
    modeHeading: "آپ کس انداز میں سیکھنا چاہیں گے؟",
    modeNote: "یہ انتخاب صرف اس نشست تک رہے گا",
    answerStyleLabel: "جواب کا انداز",
    examplesLabel: "مثالی سوالات",
    inputLabel: "اپنا سوال لکھیں",
    inputPlaceholder: "اپنا سوال لکھیں…",
    sendLabel: "پیغام بھیجیں",
    keyboardHint: "بھیجنے کے لیے Enter دبائیں · نئی سطر کے لیے Shift+Enter دبائیں",
    verifiedNotice: "مسجد کی مقامی معلومات صرف تصدیق ہونے پر دی جاتی ہیں",
    clearChat: "گفتگو صاف کریں",
    chatLog: "گفتگو کے پیغامات",
    questionCount: (count: number) => `اس گفتگو میں ${count} سوال`,
  },
} as const;

export function getChatInterfaceCopy(language: InterfaceLanguage) {
  return CHAT_COPY[language] ?? CHAT_COPY.en;
}

/** Only mode chrome is localized; the selected server behaviour is unchanged. */
export const ANSWER_MODE_COPY = {
  en: {
    clear: { label: 'Clear answer', description: 'A direct answer, key context and practical takeaway.' },
    study: { label: 'Study together', description: 'Break the idea down, explain key terms and finish with a recap and optional self-check.' },
    'scholar-prep': { label: 'Prepare for a scholar', description: 'Organise the question and what to ask a qualified scholar; no pretend fatwa.' },
  },
  ur: {
    clear: { label: 'واضح جواب', description: 'براہِ راست جواب، ضروری وضاحت اور عملی رہنمائی۔' },
    study: { label: 'مل کر سیکھیں', description: 'موضوع کو آسان حصوں میں سمجھیں، عربی اصطلاحات جانیں، خلاصہ پڑھیں اور ایک اختیاری سوال سے خود کو آزمائیں۔' },
    'scholar-prep': { label: 'عالم سے سوال کی تیاری', description: 'مستند عالم سے پوچھنے کے لیے سوال ترتیب دیں؛ خود فتویٰ نہیں۔' },
  },
} as const;

export function getLocalizedAnswerMode(language: InterfaceLanguage, id: keyof typeof ANSWER_MODE_COPY.en) {
  return ANSWER_MODE_COPY[language]?.[id] ?? ANSWER_MODE_COPY.en[id];
}
