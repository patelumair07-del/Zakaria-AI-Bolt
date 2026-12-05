import { boundedPublicRest, publicRestConfig, readPublicRestJson } from "./public-rest-client.ts";
import type { AuthSession } from "./account-api";
import type { ChatMessage } from "./chat/types";
import { parseChatSourceMeta } from "./chat/source-validation.ts";

const MAX_SAVED_CONVERSATIONS = 20;
const MAX_SAVED_MESSAGES = 100;
const MAX_MESSAGE_LENGTH = 2_000;

export interface SavedConversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

function config() {
  return publicRestConfig(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, import.meta.env.DEV === true);
}

function headers(session: AuthSession, json = false): Record<string, string> {
  if (!session?.user?.id || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(session.user.id) ||
      typeof session.access_token !== "string" || !session.access_token || /[\r\n]/.test(session.access_token)) {
    throw new Error("Sign in again before accessing saved conversations.");
  }
  const { key } = config();
  return {
    apikey: key,
    Authorization: `Bearer ${session.access_token}`,
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseSource(value: unknown) {
  return parseChatSourceMeta(value);
}

function parseMessages(value: unknown): ChatMessage[] | null {
  if (!Array.isArray(value) || value.length > MAX_SAVED_MESSAGES) return null;
  const messages: ChatMessage[] = [];
  for (const item of value) {
    if (!isRecord(item)) return null;
    if (
      typeof item.id !== "string" || item.id.length < 1 || item.id.length > 120 ||
      (item.role !== "user" && item.role !== "assistant") ||
      typeof item.content !== "string" || !item.content.trim() || item.content.length > MAX_MESSAGE_LENGTH ||
      (item.status !== "demo" && item.status !== "live") ||
      typeof item.timestamp !== "number" || !Number.isFinite(item.timestamp)
    ) return null;

    const safeSource = item.role === "assistant" && item.status === "live" && item.source ? parseSource(item.source) : null;
    messages.push({
      id: item.id,
      role: item.role,
      content: item.content,
      status: item.status,
      timestamp: item.timestamp,
      ...(safeSource && item.citationSafetyFallback !== true ? { source: safeSource } : {}),
      ...(item.role === "assistant" && item.citationSafetyFallback === true ? { citationSafetyFallback: true } : {}),
    });
  }
  return messages;
}

function parseSavedConversation(value: unknown): SavedConversation | null {
  if (!isRecord(value)) return null;
  const messages = parseMessages(value.messages);
  if (
    typeof value.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.id) ||
    typeof value.title !== "string" || !value.title.trim() || value.title.length > 120 ||
    !messages || messages.length === 0 ||
    typeof value.created_at !== "string" || !Number.isFinite(Date.parse(value.created_at)) ||
    typeof value.updated_at !== "string" || !Number.isFinite(Date.parse(value.updated_at))
  ) return null;
  return {
    id: value.id,
    title: value.title.trim(),
    messages,
    created_at: value.created_at,
    updated_at: value.updated_at,
  };
}

function getTitle(messages: ChatMessage[]): string {
  const firstQuestion = messages.find((message) => message.role === "user")?.content.trim();
  if (!firstQuestion) return "Saved conversation";
  return firstQuestion.length > 117 ? `${firstQuestion.slice(0, 117).trimEnd()}…` : firstQuestion;
}

/** Drop malformed and extra properties BEFORE saving, not after DB mutation. */
export function sanitizeSavedMessages(messages: ChatMessage[]): ChatMessage[] {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter((message) => Boolean(message) && typeof message.id === "string" && message.id.length > 0 && message.id.length <= 120 &&
      typeof message.timestamp === "number" && Number.isFinite(message.timestamp) &&
      (message.role === "user" || message.role === "assistant") &&
      (message.status === "live" || message.status === "demo") &&
      typeof message.content === "string" && message.content.trim().length > 0 &&
      message.content.length <= MAX_MESSAGE_LENGTH)
    .slice(-MAX_SAVED_MESSAGES)
    .map((message) => {
      const source = message.role === "assistant" && message.status === "live" && message.source ? parseSource(message.source) : null;
      return {
        id: message.id, role: message.role, content: message.content,
        status: message.status, timestamp: message.timestamp,
        ...(source && message.citationSafetyFallback !== true ? { source } : {}),
        ...(message.role === "assistant" && message.citationSafetyFallback === true ? { citationSafetyFallback: true } : {}),
      } as ChatMessage;
    });
}

export async function listSavedConversations(session: AuthSession, signal?: AbortSignal): Promise<SavedConversation[]> {
  const requestHeaders = headers(session);
  const { url } = config();
  return boundedPublicRest(`${url}/rest/v1/saved_conversations?select=id,title,messages,created_at,updated_at&user_id=eq.${encodeURIComponent(session.user.id)}&order=updated_at.desc&limit=${MAX_SAVED_CONVERSATIONS}`, {
    headers: requestHeaders,
  }, async (response) => {
    if (!response.ok) throw new Error("Could not load saved conversations. Please try again.");
    const body: unknown = await readPublicRestJson(response, 6 * 1024 * 1024);
    if (!Array.isArray(body) || body.length > MAX_SAVED_CONVERSATIONS) throw new Error("The saved-conversation response was invalid.");
    const parsed = body.map(parseSavedConversation);
    if (parsed.some((item) => item === null)) throw new Error("A saved conversation has invalid data and could not be loaded.");
    return parsed as SavedConversation[];
  }, { signal });
}

export async function saveConversation(session: AuthSession, inputMessages: ChatMessage[], signal?: AbortSignal): Promise<SavedConversation> {
  // Do not silently omit a completed AI answer and report the conversation as
  // saved. The persisted archive currently caps EVERY turn at 2,000 chars;
  // transient error/loading entries are intentionally not persisted.
  if (Array.isArray(inputMessages) && inputMessages.some((message) =>
    message && (message.role === "user" || message.role === "assistant") &&
    (message.status === "demo" || message.status === "live") &&
    typeof message.content === "string" && message.content.length > MAX_MESSAGE_LENGTH)) {
    throw new Error("This conversation contains a completed message that exceeds the 2,000-character saved-chat limit. Nothing was saved. You can copy the long answer separately, but this archive cannot store it.");
  }
  if (Array.isArray(inputMessages) && inputMessages.filter((message) =>
    message && (message.role === "user" || message.role === "assistant") &&
    (message.status === "live" || message.status === "demo")).length > MAX_SAVED_MESSAGES) {
    throw new Error("This conversation has more than 100 completed messages. Nothing was saved; the current archive cannot store the full conversation.");
  }
  const messages = sanitizeSavedMessages(inputMessages);
  if (messages.length === 0) throw new Error("Send at least one message before saving a conversation.");
  const { url } = config();
  return boundedPublicRest(`${url}/rest/v1/saved_conversations?select=id,title,messages,created_at,updated_at`, {
    method: "POST",
    headers: { ...headers(session, true), Prefer: "return=representation" },
    body: JSON.stringify({ user_id: session.user.id, title: getTitle(messages), messages }),
  }, async (response) => {
    if (!response.ok) throw new Error("Could not save this conversation. Please try again.");
    const body: unknown = await readPublicRestJson(response, 6 * 1024 * 1024);
    if (!Array.isArray(body) || body.length !== 1) throw new Error("The saved conversation could not be confirmed by the server.");
    const saved = parseSavedConversation(body[0]);
    if (!saved) throw new Error("The server returned invalid saved-conversation data.");
    return saved;
  }, { signal });
}

export async function deleteSavedConversation(session: AuthSession, id: string, signal?: AbortSignal): Promise<void> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new Error("Invalid saved conversation ID.");
  const requestHeaders = headers(session);
  const { url } = config();
  return boundedPublicRest(`${url}/rest/v1/saved_conversations?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(session.user.id)}`, {
    method: "DELETE", headers: { ...requestHeaders, Prefer: "return=minimal" },
  }, async (response) => {
    if (!response.ok) throw new Error("Could not delete this saved conversation. Please try again.");
  }, { signal });
}

/** Portable, private JSON download. It contains messages but NEVER auth tokens. */
export function createSavedConversationBackup(conversations: SavedConversation[], exportedAt = Date.now()): string {
  if (!Array.isArray(conversations) || conversations.length > MAX_SAVED_CONVERSATIONS ||
      !Number.isSafeInteger(exportedAt) || exportedAt < 1) {
    throw new Error("Cannot export the saved conversations safely.");
  }
  const validated = conversations.map(parseSavedConversation);
  if (validated.some((item) => item === null) ||
      new Set(validated.map((item) => item?.id)).size !== validated.length) {
    throw new Error("Saved-conversation export contains invalid or duplicate records.");
  }
  return JSON.stringify({
    format: "zakaria-ai-saved-conversations", version: 1, exportedAt,
    notice: "PRIVATE BACKUP. May contain sensitive questions and unverified AI answers. Keep it secure. The source URL checks do not certify religious accuracy.",
    conversations: validated,
  }, null, 2);
}


/** Read an exported backup locally without uploading or restoring to the server. */
export function parseSavedConversationBackup(raw: string): SavedConversation[] {
  if (typeof raw !== "string" || !raw.length || raw.length > 6_000_000) {
    throw new Error("The saved-chat backup is empty or exceeds the size limit.");
  }
  let decoded: unknown;
  try { decoded = JSON.parse(raw); } catch { throw new Error("The saved-chat backup contains invalid JSON."); }
  if (!isRecord(decoded) || decoded.format !== "zakaria-ai-saved-conversations" || decoded.version !== 1 ||
      !Number.isSafeInteger(decoded.exportedAt) || Number(decoded.exportedAt) < 1 ||
      !Array.isArray(decoded.conversations) || decoded.conversations.length > MAX_SAVED_CONVERSATIONS) {
    throw new Error("The saved-chat backup format is invalid.");
  }
  const items = decoded.conversations.map(parseSavedConversation);
  if (items.some((item) => item === null) || new Set(items.map((item) => item?.id)).size !== items.length) {
    throw new Error("The backup has invalid or duplicate saved conversations.");
  }
  return items as SavedConversation[];
}
