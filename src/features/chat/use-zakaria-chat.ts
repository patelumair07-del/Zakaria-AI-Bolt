import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage } from "./types";
import {
  createUserMessage,
  createAssistantMessage,
  createLoadingMessage,
  createErrorMessage,
} from "./demo-responses";
import {MAX_CHAT_LENGTH} from "../../zakaria-ai/provider/requestLimits";
import { demoProvider } from "../../zakaria-ai/provider/demo";
import {
  liveProvider,
  ProviderNotConfiguredError,
  ProviderUnavailableError,
} from "../../zakaria-ai/provider/live";
import type { AiProvider } from "../../zakaria-ai/provider/types";
import { subscribeSession } from "../rc35/stagingSession";
import type { ChatConnectionStatus } from "./display-safety";

/**
 * Chat hook — manages message state and the send flow.
 *
 * Two distinct failure modes:
 *
 * - ProviderNotConfigured: the edge function confirmed no AI provider is
 *   set up. Falls back to demo mode for that request only.
 *   Demo responses are always labelled as prototype — never presented as
 *   genuine AI.
 *
 * - ProviderUnavailable: network failure, timeout, auth error, or server
 *   error. Shows a visible error message. Never falls back to demo, so
 *   users never mistake a demo response for a real AI answer after a
 *   live-provider failure.
 */

const activeProvider: AiProvider = liveProvider;


export function useZakariaChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ChatConnectionStatus>("unverified");
  const requestId = useRef(0);
  const busy = useRef(false);
  const pending=useRef<AbortController|null>(null);
  const lastMessageRef = useRef<string>("");

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || trimmed.length>MAX_CHAT_LENGTH || busy.current) return;
    const controller=new AbortController();pending.current=controller;

    const ticket=++requestId.current;
    busy.current=true;
    lastMessageRef.current = trimmed;
    setIsLoading(true);

    const userMsg = createUserMessage(trimmed);
    const loadingMsg = createLoadingMessage();
    setMessages((prev) => [...prev, userMsg, loadingMsg]);

    try {
      let result;
      {
        try {
          result = await activeProvider.generate({
            message: trimmed,
            history: messages,
            signal:controller.signal,
          });
        } catch (err) {
          if(ticket!==requestId.current||controller.signal.aborted)return;
          if (err instanceof ProviderNotConfiguredError) {
            // Provider not configured — safe to fall back to demo.
            // Demo responses are always labelled as prototype.

            result = await demoProvider.generate({ message: trimmed });
          } else if (err instanceof ProviderUnavailableError) {
            // Provider is configured but currently unreachable.
            // Show a visible error — never present demo as live AI.
            throw new Error(err.message);
          } else {
            throw err;
          }
        }
      }

      if (ticket!==requestId.current) return;

      setConnectionStatus(result.mode === "live" ? "live" : "demo");
      const assistantMsg = createAssistantMessage(result.content, result.mode, result.source);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== loadingMsg.id),
        assistantMsg,
      ]);
    } catch (err) {
      if (ticket!==requestId.current) return;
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
      if(ticket===requestId.current){pending.current=null;busy.current=false;setIsLoading(false);}
    }
  }, [isLoading, messages]);

  const clearChat = useCallback(() => {
    requestId.current++;
    pending.current?.abort();pending.current=null;
    busy.current=false;
    lastMessageRef.current="";
    setConnectionStatus("unverified");
    setMessages([]);
    setIsLoading(false);
  }, []);

  useEffect(()=>{const unsubscribe=subscribeSession(clearChat);return()=>{unsubscribe();requestId.current++;pending.current?.abort();pending.current=null;busy.current=false;}},[clearChat]);

  const retryLastMessage = useCallback(() => {
    if (busy.current || !lastMessageRef.current) return;
    setMessages((prev) => prev.filter((m) => m.status !== "error"));
    sendMessage(lastMessageRef.current);
  }, [isLoading, sendMessage]);

  return { messages, isLoading, connectionStatus, sendMessage, clearChat, retryLastMessage };
}
