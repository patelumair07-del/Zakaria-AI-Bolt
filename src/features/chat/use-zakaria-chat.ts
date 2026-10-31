import type { AgeCategory } from "../daily-deen/age-groups";
import { useCallback, useRef, useState } from "react";
import type { ChatMessage } from "./types";
import type { DeenAnswerMode } from "./answer-mode";
import { selectSharedChatHistory, isCurrentRequest } from "./chat-helpers";
import {
  createUserMessage,
  createAssistantMessage,
  createLoadingMessage,
  createErrorMessage,
} from "./demo-responses";
import { demoProvider } from "../../zakaria-ai/provider/demo";
import { generateWithSafeDemoFallback } from "./provider-mode-policy";
import { liveProvider } from "../../zakaria-ai/provider/live";
import type { AiProvider } from "../../zakaria-ai/provider/types";
import { validateChatMessage } from "./limits";
import { prepareLoadedChatMessages } from "./transport-history";
import { findChatPrivacyFlags, CHAT_PRIVACY_BLOCK_REPLY } from "../../../supabase/functions/_shared/chat-privacy-guard.ts";
import { classifyTopicScope, OUT_OF_SCOPE_REPLY, SAFETY_REPLY, getSafetyResponse, needsSecondarySafeguardingCheck, getFixedSafetyResponseForCategory } from "../../../supabase/functions/_shared/topic-scope.ts";

/**
 * Chat hook — manages message state and the send flow.
 *
 * A retry reuses the existing user message rather than appending a duplicate.
 * Each request has a generation token, so a response from a cleared/older chat
 * cannot leak into the current conversation. An in-flight ref also closes the
 * small window before React has rendered the loading state.
 */
const activeProvider: AiProvider = liveProvider;

export function useZakariaChat(ageCategory: AgeCategory | null = null, answerMode: DeenAnswerMode = "clear", includeHistory = false) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const requestGenerationRef = useRef(0);
  const inFlightRef = useRef(false);
  const activeAbortRef = useRef<AbortController | null>(null);
  const lastMessageRef = useRef<string>("");
  const lastScopeDecisionRef = useRef<{ scope: ReturnType<typeof classifyTopicScope>; secondarySafetyCheck: boolean } | null>(null);

  const runMessage = useCallback(async (text: string, retrying: boolean, cachedDecision?: { scope: ReturnType<typeof classifyTopicScope>; secondarySafetyCheck: boolean }) => {
    const trimmed = text.trim();
    if (!trimmed || inFlightRef.current) return;
    const validationError = validateChatMessage(trimmed);
    if (validationError) {
      lastMessageRef.current = "";
      setMessages((prev) => [...prev, createErrorMessage(validationError, false)]);
      return;
    }

    const historyForScope = selectSharedChatHistory(messages, false, includeHistory);
    // Retries reuse the original scope/safeguarding decision so a changing classifier
    // or conversation history cannot route the same message through a different branch.
    const decision = cachedDecision ?? {
      scope: classifyTopicScope(trimmed, historyForScope),
      secondarySafetyCheck: false,
    };
    if (!cachedDecision) {
      decision.secondarySafetyCheck = !decision.scope.allowed && needsSecondarySafeguardingCheck(trimmed);
    }
    const { scope, secondarySafetyCheck } = decision;
    // This is a second browser-side gate: scripted callers, example prompts
    // and retry paths can bypass the visible ChatSection warning. Do not send,
    // echo into the chat transcript, or persist flagged private input here.
    // Immediate safeguarding disclosures still get the fixed local safety reply.
    if (scope.reason !== "safety" && findChatPrivacyFlags(trimmed).length > 0) {
      lastMessageRef.current = "";
      lastScopeDecisionRef.current = null;
      setMessages((prev) => [...prev, createAssistantMessage(CHAT_PRIVACY_BLOCK_REPLY, "demo")]);
      return;
    }
    if ((!scope.allowed || scope.reason === "safety") && !secondarySafetyCheck) {
      // Do not send unrelated worldly questions to either the live model or
      // the prototype fallback. Safety disclosures receive immediate, concise
      // crisis guidance instead of being blocked by the Islamic-only boundary.
      lastMessageRef.current = "";
      const reply = scope.reason === "safety" ? (scope.safetyCategory ? getFixedSafetyResponseForCategory(scope.safetyCategory) : (getSafetyResponse(trimmed, historyForScope) ?? SAFETY_REPLY)) : OUT_OF_SCOPE_REPLY;
      const hidePrivateSafetyInput = scope.reason === "safety" && findChatPrivacyFlags(trimmed).length > 0;
      setMessages((prev) => [
        ...prev,
        // Keep urgent support available, but don't echo a private disclosure
        // into the visible chat history if it contains recognised identifiers.
        ...(hidePrivateSafetyInput ? [] : [createUserMessage(trimmed)]),
        createAssistantMessage(reply, "demo"),
      ]);
      return;
    }

    inFlightRef.current = true;
    const generation = ++requestGenerationRef.current;
    const requestAbort = new AbortController();
    activeAbortRef.current = requestAbort;
    lastMessageRef.current = trimmed;
    lastScopeDecisionRef.current = decision;
    setIsLoading(true);

    const loadingMsg = createLoadingMessage();
    if (retrying) {
      setMessages((prev) => [
        ...prev.filter((m) => m.status !== "error" && m.status !== "loading"),
        loadingMsg,
      ]);
    } else {
      const userMsg = createUserMessage(trimmed);
      setMessages((prev) => [...prev, userMsg, loadingMsg]);
    }

    const providerHistory = selectSharedChatHistory(messages, retrying, includeHistory);

    try {
      let result;
      // Recheck the live provider on every turn. Only the local development
      // server may fall back to prototype replies when the model is unconfigured;
      // the production build shows a retriable error instead.
      result = await generateWithSafeDemoFallback(
        () => activeProvider.generate({
          message: trimmed,
          signal: requestAbort.signal,
          history: secondarySafetyCheck ? [] : providerHistory,
          category: secondarySafetyCheck ? undefined : ageCategory ?? undefined,
          answerMode: secondarySafetyCheck ? undefined : answerMode,
        }),
        () => demoProvider.generate({ message: trimmed, signal: requestAbort.signal }),
        import.meta.env.DEV === true,
        requestAbort.signal,
      );

      if (!isCurrentRequest(generation, requestGenerationRef.current)) return;
      const assistantMsg = createAssistantMessage(result.content, result.mode, result.source, result.citationSafetyFallback === true);
      setMessages((prev) => [...prev.filter((m) => m.id !== loadingMsg.id), assistantMsg]);
    } catch (err) {
      if (!isCurrentRequest(generation, requestGenerationRef.current)) return;
      if (needsSecondarySafeguardingCheck(trimmed)) {
        const fallback = getFixedSafetyResponseForCategory("generalSupport");
        setMessages((prev) => [...prev.filter((m) => m.id !== loadingMsg.id), createAssistantMessage(fallback, "demo")]);
      } else {
        const errorText = err instanceof Error && err.message.length > 0
          ? err.message
          : "Something went wrong. Please try again in a moment.";
        const errorMsg = createErrorMessage(errorText);
        setMessages((prev) => [...prev.filter((m) => m.id !== loadingMsg.id), errorMsg]);
      }
    } finally {
      // An older request must never clear the loading state for a newer one.
      if (isCurrentRequest(generation, requestGenerationRef.current)) {
        inFlightRef.current = false;
        activeAbortRef.current = null;
        setIsLoading(false);
      }
    }
  }, [messages, ageCategory, answerMode, includeHistory]);

  const sendMessage = useCallback((text: string) => runMessage(text, false), [runMessage]);

  const clearChat = useCallback(() => {
    // Invalidates any request still in flight; its eventual result is ignored.
    requestGenerationRef.current += 1;
    activeAbortRef.current?.abort();
    activeAbortRef.current = null;
    inFlightRef.current = false;
    lastMessageRef.current = "";
    lastScopeDecisionRef.current = null;
    setMessages([]);
    setIsLoading(false);
  }, []);

  /**
   * Explicit user interruption: stop pending network work and invalidate
   * its generation before aborting, so a late provider response cannot appear
   * after the user has stopped the request. Keep the question for retry.
   * This cannot guarantee the remote provider did not already process bytes.
   */
  const stopGenerating = useCallback(() => {
    if (!inFlightRef.current) return;
    requestGenerationRef.current += 1;
    activeAbortRef.current?.abort();
    activeAbortRef.current = null;
    inFlightRef.current = false;
    setIsLoading(false);
    setMessages((prev) => prev.map((message) => message.status === "loading"
      ? createErrorMessage("Response stopped. You can retry this question.")
      : message));
  }, []);

  const retryLastMessage = useCallback(() => {
    if (inFlightRef.current || !lastMessageRef.current) return;
    runMessage(lastMessageRef.current, true, lastScopeDecisionRef.current ?? undefined);
  }, [runMessage]);

  const replaceConversation = useCallback((nextMessages: ChatMessage[]) => {
    // Loading a saved conversation invalidates any in-flight request so an old
    // response cannot be appended to the conversation the user just opened.
    requestGenerationRef.current += 1;
    activeAbortRef.current?.abort();
    activeAbortRef.current = null;
    inFlightRef.current = false;
    lastMessageRef.current = "";
    lastScopeDecisionRef.current = null;
    setMessages(prepareLoadedChatMessages(nextMessages));
    setIsLoading(false);
  }, []);

  return { messages, isLoading, sendMessage, clearChat, stopGenerating, retryLastMessage, replaceConversation };
}
