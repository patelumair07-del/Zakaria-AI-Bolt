/** User-selected teaching styles. These modes shape presentation, never religious authority. */
export const AI_RESPONSE_MODES = ["balanced","explain","simplify","quiz","revision","compare","vocabulary"] as const;
export type AiResponseMode = typeof AI_RESPONSE_MODES[number];
export const DEFAULT_AI_RESPONSE_MODE: AiResponseMode = "balanced";
export const AI_RESPONSE_MODE_LABELS: Record<AiResponseMode,string> = {
  balanced: "Balanced answer",
  explain: "Teach me step by step",
  simplify: "Explain simply",
  quiz: "Quiz me",
  revision: "Help me revise",
  compare: "Compare ideas",
  vocabulary: "Arabic vocabulary",
};
export function isAiResponseMode(value: unknown): value is AiResponseMode {
  return typeof value === "string" && (AI_RESPONSE_MODES as readonly string[]).includes(value);
}
