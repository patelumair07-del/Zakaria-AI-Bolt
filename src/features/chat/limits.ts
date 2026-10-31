/** Keep the browser input limit aligned with the Supabase edge function. */
export const MAX_CHAT_MESSAGE_LENGTH = 2000;

/** Return a user-facing validation message, or null when the input is acceptable. */
export function validateChatMessage(text: string): string | null {
  if (!text.trim()) return "Please enter a question before sending.";
  if (text.trim().length > MAX_CHAT_MESSAGE_LENGTH) {
    return `Please keep each message to ${MAX_CHAT_MESSAGE_LENGTH} characters or fewer.`;
  }
  return null;
}
