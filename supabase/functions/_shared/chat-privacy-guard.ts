/**
 * Small shared client/server heuristic for accidental disclosure of common
 * contact information and credentials in public Islamic-learning chat.
 *
 * Never a complete DLP classifier. It intentionally does not infer sensitive
 * identity, religious affiliation, health, or other personal characteristics.
 * It does not contact any third party, log or retain text, or copy matches.
 */
export type ChatPrivacyFlag = "credential" | "contact" | "payment";

function plausibleLuhnCard(candidate: string): boolean {
  const digits = candidate.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19 || /^(\d)\1+$/.test(digits)) return false;
  let sum = 0;
  let double = false;
  for (let index = digits.length - 1; index >= 0; index--) {
    let digit = Number(digits[index]);
    if (double) { digit *= 2; if (digit > 9) digit -= 9; }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

export function findChatPrivacyFlags(text: unknown): ChatPrivacyFlag[] {
  if (typeof text !== "string" || !text.trim()) return [];
  const flags: ChatPrivacyFlag[] = [];
  if (/\b(?:password|passcode|pin|api[_ -]?key|secret[_ -]?key|access[_ -]?token|refresh[_ -]?token|client[_ -]?secret)\s*(?:is|=|:|-)\s*[^\s]{3,}/i.test(text) ||
      /\b(?:otp|one[ -]?time[ -]?(?:code|password)|verification[ -]?code|2fa[ -]?code)\s*(?:is|=|:|-)\s*\d{4,8}\b/i.test(text) ||
      /\b(?:sk-[A-Za-z0-9_-]{12,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|gsk_[A-Za-z0-9_-]{16,}|sb_secret_[A-Za-z0-9_-]{16,}|xox[baprs]-[A-Za-z0-9-]{15,}|AKIA[A-Z0-9]{16})\b/.test(text) ||
      /\bauthorization\s*:\s*bearer\s+[A-Za-z0-9._~-]{12,}\b/i.test(text) ||
      /-----BEGIN (?:ENCRYPTED |RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text)) flags.push("credential");
  if (/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(text) ||
      /(?<!\d)(?:(?:(?:\+44|0044)(?:\s*\(0\))?[\s-]?7\d{3}|07\d{3})[\s-]?\d{3}[\s-]?\d{3})(?!\d)/.test(text)) flags.push("contact");
  // Only valid card-length digit strings that pass checksum. No payment values
  // or excerpts are returned, even when the caller requests details.
  if ((text.match(/(?:\d[ -]?){13,19}/g) ?? []).some(plausibleLuhnCard)) flags.push("payment");
  return flags;
}

export const CHAT_PRIVACY_BLOCK_REPLY =
  "Your message may contain a password, access credential, contact detail, or payment-card number. For your privacy, I won't send it to the AI provider or a religious-source website. Please remove identifying details and ask your Deen question again. This check is limited and may miss other private information. For an urgent safety concern, seek local emergency or trusted-person support rather than sharing confidential details here.";

/** Browser history is not authenticated and can contain imported private data.
 * An unsafe earlier message must not be replayed to a third-party model—even
 * when the current message is clean and the user didn't expect past context. */
export function omitSensitiveChatHistory<T extends { content: string }>(history: T[]): T[] {
  return history.filter((turn) => findChatPrivacyFlags(turn.content).length === 0);
}
