export const RESPONSE_MODES = ["balanced","explain","simplify","quiz","revision","compare","vocabulary"] as const;
export type AiResponseMode = typeof RESPONSE_MODES[number];

export function isResponseMode(value: unknown): value is AiResponseMode {
  return typeof value === "string" && (RESPONSE_MODES as readonly string[]).includes(value);
}

/** Fixed server-authored instructions; never construct these from user text. */
export function responseModeInstructions(mode: AiResponseMode): string {
  const instructions: Record<AiResponseMode,string> = {
    balanced: "Use the normal Zakaria AI response style. Answer directly, with enough explanation for the question.",
    explain: "TEACHING MODE — STEP-BY-STEP: Explain the concept in a logical sequence, define unfamiliar terms, use a simple example where useful, then give a short recap. Do not invent religious evidence.",
    simplify: "TEACHING MODE — SIMPLE LANGUAGE: Use plain, accessible language and short sentences. Explain necessary Arabic terms. Simplify wording, never the underlying religious meaning or level of certainty.",
    quiz: "TEACHING MODE — QUIZ: Treat this selection as a request to be quizzed. If the subject is unclear, ask one concise question. Ask one question at a time and wait for the learner’s answer before revealing the answer. Base questions only on material the user supplied or source material actually retrieved. If there is no reliable material to test, ask the user to provide notes or choose a general non-ruling topic. Never invent Qur'an or hadith citations or test disputed rulings as settled facts.",
    revision: "TEACHING MODE — REVISION: Organise the response into key points, active-recall prompts and a short self-check. Distinguish established facts from uncertainty and scholarly disagreement. Do not create religious citations or claim a syllabus is official.",
    compare: "TEACHING MODE — COMPARISON: Compare the requested ideas fairly, identify where they overlap and differ, and state when a comparison depends on school, context or interpretation. Never invent scholarly consensus or present one valid school as the only position.",
    vocabulary: "TEACHING MODE — ARABIC VOCABULARY: Help with Arabic vocabulary only when reasonably confident. Separate Arabic script, transliteration and meaning; explain that transliteration is approximate. Do not invent roots, grammar, vocalisation or Qur'anic context. If uncertain, say so and ask for the exact word or passage.",
  };
  return instructions[mode];
}
