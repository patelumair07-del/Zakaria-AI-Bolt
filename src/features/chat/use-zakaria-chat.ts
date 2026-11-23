import { useCallback, useRef, useState } from "react";
import type { ChatMessage } from "./types";
import {
  createUserMessage,
  createAssistantMessage,
  createLoadingMessage,
  createErrorMessage,
} from "./demo-responses";
import { demoProvider } from "../../zakaria-ai/provider/demo";
import {
  liveProvider,
  ProviderNotConfiguredError,
  ProviderUnavailableError,
} from "../../zakaria-ai/provider/live";
import type { AiProvider } from "../../zakaria-ai/provider/types";
import type { ChatConnectionStatus } from "./display-safety";

/**
 * Chat hook — manages message state and the send flow.
 *
 * Two distinct failure modes:
 *
 * - ProviderNotConfigured: the edge function confirmed no AI provider is
 *   set up. Falls back to demo mode and caches that decision for the session.
 *   Demo responses are always labelled as prototype — never presented as
 *   genuine AI.
 *
 * - ProviderUnavailable: network failure, timeout, auth error, or server
 *   error. Shows a visible error message. Never falls back to demo, so
 *   users never mistake a demo response for a real AI answer after a
 *   live-provider failure.
 */

const activeProvider: AiProvider = liveProvider;
let liveProviderAvailable = true;

export function useZakariaChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ChatConnectionStatus>("unverified");
  const abortRef = useRef(false);
  const lastMessageRef = useRef<string>("");

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    abortRef.current = false;
    lastMessageRef.current = trimmed;
    setIsLoading(true);

    const userMsg = createUserMessage(trimmed);
    const loadingMsg = createLoadingMessage();
    setMessages((prev) => [...prev, userMsg, loadingMsg]);

    try {
      let result;
      if (liveProviderAvailable) {
        try {
          result = await activeProvider.generate({
            message: trimmed,
            history: messages,
          });
        } catch (err) {
          if (err instanceof ProviderNotConfiguredError) {
            // Provider not configured — safe to fall back to demo.
            // Demo responses are always labelled as prototype.
            liveProviderAvailable = false;
            result = await demoProvider.generate({ message: trimmed });
          } else if (err instanceof ProviderUnavailableError) {
            // Provider is configured but currently unreachable.
            // Show a visible error — never present demo as live AI.
            throw new Error(err.message);
          } else {
            throw err;
          }
        }
      } else {
        result = await demoProvider.generate({ message: trimmed });
      }

      if (abortRef.current) return;

      setConnectionStatus(result.mode === "live" ? "live" : "demo");
      const assistantMsg = createAssistantMessage(result.content, result.mode, result.source);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== loadingMsg.id),
        assistantMsg,
      ]);
    } catch (err) {
      if (abortRef.current) return;
      setConnectionStatus("unavailable");
      const errorText =
        err instanceof Error && err.message.length > 0
          ? err.message
          : "Something went wrong. Please try again in a moment.";
      const errorMsg = createErrorMessage(errorText);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== loadingMsg.id),
        errorMsg,
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, messages]);

  const clearChat = useCallback(() => {
    abortRef.current = true;
    setMessages([]);
    setIsLoading(false);
  }, []);

  const retryLastMessage = useCallback(() => {
    if (isLoading || !lastMessageRef.current) return;
    setMessages((prev) => prev.filter((m) => m.status !== "error"));
    sendMessage(lastMessageRef.current);
  }, [isLoading, sendMessage]);

  return { messages, isLoading, connectionStatus, sendMessage, clearChat, retryLastMessage };
}
