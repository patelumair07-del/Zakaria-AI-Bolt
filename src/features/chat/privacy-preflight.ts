/** Shared browser privacy nudge. Same detection as the Edge Function. */
import { findChatPrivacyFlags, type ChatPrivacyFlag } from "../../../supabase/functions/_shared/chat-privacy-guard.ts";

export type PrivacyFlag = ChatPrivacyFlag;
export interface PrivacyPreflight {
  flags: PrivacyFlag[];
  warning: string;
}

export function checkChatPrivacy(text: string): PrivacyPreflight | null {
  const flags = findChatPrivacyFlags(text);
  if (!flags.length) return null;
  return {
    flags,
    warning: `This message may contain ${flags.map(flag => flag === "credential" ? "a password or access credential" : flag === "contact" ? "contact information" : "a payment card number").join(", ")}. For privacy, Zakaria AI will not submit this message as written. Remove the private details before asking your Deen question. The check runs in your browser and on the server, but may miss other sensitive information.`,
  };
}
