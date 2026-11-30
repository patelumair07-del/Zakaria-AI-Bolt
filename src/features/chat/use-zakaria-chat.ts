import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChatMessage } from "./types";
import {
  createUserMessage,
  createAssistantMessage,
  createLoadingMessage,
  createErrorMessage,
  createCancelledMessage,
  createGuardedMessage,
} from "./demo-responses";
import {MAX_CHAT_LENGTH} from "../../zakaria-ai/provider/requestLimits";
import {generateChatReply,type ChatSendMode} from "./sendPolicy";
import { subscribeSession } from "../rc35/stagingSession";
import type { ChatConnectionStatus } from "./display-safety";
import { buildLiveConversationContext } from "./conversation-context";
import { evaluateChatAnswerPolicy } from "./answer-policy";
import {AI_RESPONSE_MODE_LABELS,DEFAULT_AI_RESPONSE_MODE,type AiResponseMode} from "./response-modes";

/** Local chat by default; sending earlier messages requires a separate user opt-in. */
export function useZakariaChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ChatConnectionStatus>("unverified");
  const [includeConversationContext, setIncludeConversationContext] = useState(false);
  const messagesRef = useRef<ChatMessage[]>([]);
  messagesRef.current = messages;
  const conversationContextPreview = useMemo(() => buildLiveConversationContext(messages), [messages]);
  const requestId = useRef(0);
  const busy = useRef(false);
  const pending=useRef<AbortController|null>(null);
  const lastMessageRef = useRef<string>("");
  const lastMode=useRef<ChatSendMode>("offline");
  const lastHistoryRef=useRef<ChatMessage[]>([]);
  const lastResponseMode=useRef<AiResponseMode>(DEFAULT_AI_RESPONSE_MODE);

  const sendMessage = useCallback(async (
    text: string,
    mode: ChatSendMode = "offline",
    historyOverride?: ChatMessage[],
    responseMode: AiResponseMode = DEFAULT_AI_RESPONSE_MODE,
  ) => {
    const trimmed = text.trim();
    if (!trimmed || trimmed.length>MAX_CHAT_LENGTH || busy.current) return;

    lastMessageRef.current = trimmed;
    const policy = evaluateChatAnswerPolicy(trimmed);
    if (!policy.allowModel) {
      setMessages((prev) => [...prev, createUserMessage(trimmed), createGuardedMessage(policy.message ?? "No reviewed source is connected to this question yet.")]);
      setConnectionStatus("guarded");
      return;
    }

    const controller=new AbortController();pending.current=controller;
    const ticket=++requestId.current;
    busy.current=true;
    lastMode.current=mode;
    lastResponseMode.current=responseMode;
    const history = mode === "staging-live"
      ? (historyOverride ?? (includeConversationContext ? buildLiveConversationContext(messagesRef.current) : []))
      : [];
    lastHistoryRef.current = history;
    setIsLoading(true);

    const userMsg = createUserMessage(trimmed);
    const loadingMsg = createLoadingMessage();
    setMessages((prev) => [...prev, userMsg, loadingMsg]);

    try {
      const result=await generateChatReply(trimmed,mode,controller.signal,history,responseMode);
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
  }, [includeConversationContext]);

  /** Abort the active provider request without clearing the conversation or marking the provider unavailable. */
  const stopResponse = useCallback(() => {
    if (!busy.current) return;
    requestId.current++;
    pending.current?.abort();
    pending.current=null;
    busy.current=false;
    setIsLoading(false);
    setMessages((prev) => [
      ...prev.filter((message) => message.status !== "loading"),
      createCancelledMessage(),
    ]);
  }, []);

  const clearChat = useCallback(() => {
    requestId.current++;
    pending.current?.abort();pending.current=null;
    busy.current=false;
    lastMessageRef.current="";lastMode.current="offline";lastHistoryRef.current=[];lastResponseMode.current=DEFAULT_AI_RESPONSE_MODE;
    setConnectionStatus("unverified");
    setIncludeConversationContext(false);
    messagesRef.current=[];
    setMessages([]);
    setIsLoading(false);
  }, []);

  useEffect(()=>{const unsubscribe=subscribeSession(clearChat);return()=>{unsubscribe();requestId.current++;pending.current?.abort();pending.current=null;busy.current=false;}},[clearChat]);

  const retryLastMessage = useCallback(() => {
    if (busy.current || !lastMessageRef.current) return;
    const mode=lastMode.current;
    const history=lastHistoryRef.current;
    const responseMode=lastResponseMode.current;
    const historyNotice=history.length ? " It will include " + history.length + " earlier message(s)." : "";
    if(mode==="staging-live"&&!window.confirm("Send this question again to the staging AI service using the "+AI_RESPONSE_MODE_LABELS[responseMode]+" style?"+historyNotice+" Do not include private information. A request may incur provider usage."))return;
    setMessages((prev) => prev.filter((m) => m.status !== "error" && m.status !== "cancelled"));
    void sendMessage(lastMessageRef.current,mode,history,responseMode);
  }, [sendMessage]);

  return {
    messages,
    isLoading,
    connectionStatus,
    includeConversationContext,
    conversationContextCount: conversationContextPreview.length,
    conversationContextPreview,
    setIncludeConversationContext,
    sendMessage,
    stopResponse,
    clearChat,
    retryLastMessage,
  };
}
