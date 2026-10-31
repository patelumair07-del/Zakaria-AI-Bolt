/**
 * Explicit browser chat gateway selection. Staging is NOT a fallback to the
 * production path: the deployed staging function currently verifies JWTs.
 * A publishable key is public but is not a JWT. Refuse it before any fetch.
 */
import { isPublicSupabaseKey } from "../../features/auth-client-security.ts";

export type ChatGatewayMode = "public" | "staging-jwt";

export function resolveChatGateway(url: string, key: string, mode: unknown): {
  path: string;
  headers: Record<string, string>;
} {
  if (mode === undefined || mode === "" || mode === "public") {
    return { path: "/functions/v1/zakaria-ai-chat", headers: { apikey: key } };
  }
  if (mode !== "staging-jwt") {
    throw new Error("Unsupported chat gateway mode.");
  }
  const host = new URL(url).hostname;
  if (!/^[a-z0-9]{20,32}\.supabase\.(?:co|in)$/.test(host)) {
    throw new Error("Staging chat requires a canonical Supabase project origin.");
  }
  if (!isPublicSupabaseKey(key) || key.startsWith("sb_publishable_") || key.split(".").length !== 3) {
    throw new Error("JWT-verified staging chat requires a public legacy anon JWT; no request was sent.");
  }
  return {
    path: "/functions/v1/zakaria-ai-chat-staging",
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  };
}
