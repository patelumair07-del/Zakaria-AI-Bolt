import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage } from "./types";
import {
  createUserMessage,
  createAssistantMessage,
  createLoadingMessage,
  createErrorMessage,
} from "./demo-responses";
import {MAX_CHAT_LENGTH} from "../../zakaria-ai/provider/requestLimits";
import {generateChatReply,type ChatSendMode} from "./sendPolicy";
import { subscribeSession } from "../rc35/stagingSession";
import type { ChatConnectionStatus } from "./display-safety";

/** Local chat by default; live staging sends are explicit, single-question actions. */
export function useZakariaChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ChatConnectionStatus>("unverified");
  const requestId = useRef(0);
  const busy = useRef(false);
  const pending=useRef<AbortController|null>(null);
  const lastMessageRef = useRef<string>("");
  const lastMode=useRef<ChatSendMode>("offline");

  const sendMessage = useCallback(async (text: string,mode:ChatSendMode="offline") => {
    const trimmed = text.trim();
    if (!trimmed || trimmed.length>MAX_CHAT_LENGTH || busy.current) return;
    const controller=new AbortController();pending.current=controller;

    const ticket=++requestId.current;
    busy.current=true;
    lastMessageRef.current = trimmed;
    lastMode.current=mode;
    setIsLoading(true);

    const userMsg = createUserMessage(trimmed);
    const loadingMsg = createLoadingMessage();
    setMessages((prev) => [...prev, userMsg, loadingMsg]);

    try {
      const result=await generateChatReply(trimmed,mode,controller.signal);
      if (ticket!==requestId.current||controller.signal.aborted) return;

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
  }, []);

  const clearChat = useCallback(() => {
    requestId.current++;
    pending.current?.abort();pending.current=null;
    busy.current=false;
    lastMessageRef.current="";lastMode.current="offline";
    setConnectionStatus("unverified");
    setMessages([]);
    setIsLoading(false);
  }, []);

  useEffect(()=>{const unsubscribe=subscribeSession(clearChat);return()=>{unsubscribe();requestId.current++;pending.current?.abort();pending.current=null;busy.current=false;}},[clearChat]);

  const retryLastMessage = useCallback(() => {
    if (busy.current || !lastMessageRef.current) return;
    const mode=lastMode.current;
    if(mode==="staging-live"&&!window.confirm("Send this question again to the staging AI service? No conversation history will be included. A request may incur provider usage."))return;
    setMessages((prev) => prev.filter((m) => m.status !== "error"));
    void sendMessage(lastMessageRef.current,mode);
  }, [sendMessage]);

  return { messages, isLoading, connectionStatus, sendMessage, clearChat, retryLastMessage };
}
