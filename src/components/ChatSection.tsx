import {useMemo,useState} from "react";
import {suggestStudyIntent} from "../features/chat/intelligence/intent-router";
import {detectLanguageHint} from "../features/chat/intelligence/language-profile";
import {AI_RESPONSE_MODES,AI_RESPONSE_MODE_LABELS,DEFAULT_AI_RESPONSE_MODE,type AiResponseMode} from "../features/chat/response-modes";
import {RC53LocalGuide} from "./RC53LocalGuide";
import {RC57SourceAssistant} from "./RC57SourceAssistant";
import {MAX_CHAT_LENGTH} from "../zakaria-ai/provider/requestLimits";
import { SendIcon, HeaderLogo } from "./icons";
import { examplePrompts } from "../data/pathways";
import type { ChatMessage } from "../features/chat/types";
import { formatChatMessageForCopy } from "../features/chat/message-copy";
import { CONNECTION_LABELS, safeQuranCitationUrl, type ChatConnectionStatus } from "../features/chat/display-safety";

interface ChatSectionProps {
  connectionStatus: ChatConnectionStatus;
  messages: ChatMessage[];
  isLoading: boolean;
  input: string;
  onInputChange: (value: string) => void;
  onSend: () => void;
  onLiveSend?:(mode:AiResponseMode)=>void;
  includeConversationContext: boolean;
  conversationContextCount: number;
  conversationContextPreview: ChatMessage[];
  onConversationContextChange: (enabled: boolean) => void;
  onRetry: () => void;
  onStop: () => void;
  onClear?: () => void;
  onExampleClick: (prompt: string) => void;
  messagesEndRef: React.RefObject<HTMLDivElement>;
}

export function ChatSection({
  connectionStatus,
  messages,
  isLoading,
  input,
  onInputChange,
  onSend,
  onLiveSend,
  includeConversationContext,
  conversationContextCount,
  conversationContextPreview,
  onConversationContextChange,
  onRetry,
  onStop,
  onClear,
  onExampleClick,
  messagesEndRef,
}: ChatSectionProps) {
  const [responseMode,setResponseMode]=useState<AiResponseMode>(DEFAULT_AI_RESPONSE_MODE);
  const intentHint=useMemo(()=>suggestStudyIntent(input),[input]);
  const languageHint=useMemo(()=>detectLanguageHint(input),[input]);
  const intentLabel=intentHint.intent.replace(/_/g," ");
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode!==229) {
      e.preventDefault();
      onSend();
    }
  };

  return (
    <section className="chat-section" id="chat" aria-label="Chat with Zakaria AI">
      <div className="chat-card">
        <div className="zakaria-chat-identity"><span className="zakaria-chat-mark"><HeaderLogo/></span><div><p className="zakaria-chat-name">Zakaria AI</p><p className="zakaria-chat-role">Independent community companion</p></div></div>
        <h2 className="chat-section-heading">Ask Zakaria AI</h2>
        <p className="chat-section-sub">Ask about Islamic learning, worship, education, Zakaria Masjid information and community life. Source-sensitive questions are held back until reviewed evidence can be used safely. Ask a qualified scholar for religious rulings.</p>

        <RC57SourceAssistant/>
        <RC53LocalGuide/>
        <div className="chat-examples" role="group" aria-label="Example prompts">
          {examplePrompts.map((prompt) => (
            <button
              key={prompt}
              className="chat-example-chip"
              disabled={isLoading}
              onClick={() => onExampleClick(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="chat-input-row">
          <label htmlFor="chat-input" className="sr-only">Type your question</label>
          <textarea
            id="chat-input"
            className="chat-input"
            placeholder="Ask Zakaria AI about learning, worship or community life…"
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={MAX_CHAT_LENGTH}
            rows={1}
            aria-label="Type your question"
            disabled={isLoading}
          />
          <button
            className="chat-send-btn"
            onClick={onSend}
            disabled={!input.trim() || input.length>MAX_CHAT_LENGTH || isLoading}
            aria-label="Send message"
          >
            <SendIcon />
          </button>
        </div>
        {isLoading&&<button type="button" className="chat-stop-btn" onClick={onStop} aria-label="Stop current response">Stop response</button>}

        {input.trim().length>0&&<div className="rc101-chat-hints" role="note" aria-label="On-device study suggestions"><span>On-device suggestion: <strong>{intentLabel}</strong></span><span>Script hint: <strong>{languageHint.hint}</strong></span>{intentHint.requiresReviewedSources&&<span className="rc101-source-hint">This topic requires reviewed evidence; the chat will not generate an ungrounded answer.</span>}</div>}

        {onLiveSend&&<div className="chat-live-controls">
          <label htmlFor="ai-response-mode">How should Zakaria AI help?</label>
          <select id="ai-response-mode" value={responseMode} disabled={isLoading} onChange={(event)=>{const value=event.target.value;if((AI_RESPONSE_MODES as readonly string[]).includes(value))setResponseMode(value as AiResponseMode);}}>
            {AI_RESPONSE_MODES.map((mode)=><option key={mode} value={mode}>{AI_RESPONSE_MODE_LABELS[mode]}</option>)}
          </select>
          <label className="chat-context-toggle">
            <input type="checkbox" checked={includeConversationContext} disabled={isLoading} onChange={(event)=>onConversationContextChange(event.target.checked)}/>
            Include earlier messages for context
          </label>
          {includeConversationContext && <details className="chat-context-preview">
            <summary>Review the {conversationContextCount} message(s) eligible to be shared</summary>
            {conversationContextPreview.length === 0 ? <p>No earlier eligible messages are available. Your current question will still be sent if you confirm.</p> : <ol>
              {conversationContextPreview.map((item) => <li key={item.id}>
                <strong>{item.role === "user" ? "You" : "Previous live AI answer"}</strong>
                <p>{item.content}</p>
              </li>)}
            </ol>}
            <p>Local demo answers, errors and unfinished responses are excluded.</p>
          </details>}
          <p className="chat-privacy-note">Off by default. When enabled, the next live request will include {conversationContextCount} earlier eligible message(s) from this chat (maximum 8). Local demo replies, notebooks and saved study records are excluded. Nothing is sent until you choose the staging AI action and confirm.</p>
          <button type="button" disabled={!input.trim()||input.length>MAX_CHAT_LENGTH||isLoading} onClick={()=>onLiveSend(responseMode)}>Send this question to staging AI</button>
        </div>}
        <p className="chat-privacy-note">{input.length}/{MAX_CHAT_LENGTH} characters · regular Send uses the local prototype.</p>
        <div className="chat-notice">
          <span className="chat-notice-dot" aria-hidden="true" />
          <span role="status" aria-live="polite">{CONNECTION_LABELS[connectionStatus]}</span>
        </div>

        {onClear&&(messages.length>0||input.length>0)&&<button type="button" onClick={()=>{if(window.confirm("Clear this chat and cancel any pending request? Already transmitted text cannot be recalled."))onClear()}}>Clear private chat</button>}
        <p className="chat-privacy-note">Regular Send, example prompts and learning shortcuts stay local. The separate staging AI action sends only the current question by default. Earlier conversation context is an optional, off-by-default setting. Do not include private information. This independent prototype is not a Fatwa service.</p>

        {messages.length > 0 && (
          <div className="chat-messages" role="log" aria-live="polite" aria-label="Chat messages">
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} onRetry={onRetry} isLoading={isLoading} />
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>
    </section>
  );
}

function MessageBubble({ message, onRetry, isLoading }: { message: ChatMessage; onRetry: () => void; isLoading: boolean }) {
  const [copyStatus,setCopyStatus]=useState<"idle"|"copied"|"failed">("idle");
  const copyAnswer=async()=>{
    try {
      if(!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(formatChatMessageForCopy(message, message.source ? safeQuranCitationUrl(message.source) : null));
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  };
  if (message.status === "loading") {
    return (
      <div className="msg msg-assistant msg-loading" aria-label="Loading response">
        <div className="msg-avatar" aria-label="Zakaria AI"><HeaderLogo/></div>
        <div className="msg-bubble">
          <span className="loading-dot" />
          <span className="loading-dot" />
          <span className="loading-dot" />
        </div>
      </div>
    );
  }

  const isUser = message.role === "user";
  const isError = message.status === "error";

  return (
    <div className={`msg ${isUser ? "msg-user" : "msg-assistant"} ${isError ? "msg-error" : ""}`}>
      <div className="msg-avatar" aria-label={isUser?"You":"Zakaria AI"}>{isUser ? "You" : <HeaderLogo/>}</div>
      <div className="msg-bubble">
        {message.status === "cancelled"&&<span className="prototype-label">Response stopped</span>}
        {message.status === "guarded"&&<span className="prototype-label">Source-safety hold · no AI answer generated</span>}
        {message.content}
        {!isUser && !isError && message.status === "demo" && (
          <span className="prototype-label">Prototype response — no live AI is connected</span>
        )}
        {!isUser && !isError && message.source && (() => {
          const safeUrl = safeQuranCitationUrl(message.source);
          return safeUrl ? (
            <div className="msg-source">
              <span className="msg-source-label">Reference link (text not independently checked):</span>{" "}
              <span className="msg-source-ref">{message.source.reference}</span>
              {" — "}
              <span className="msg-source-translation">{message.source.translation} translation</span>{" "}
              <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="msg-source-link">
                Open Qur'an reference
              </a>
            </div>
          ) : <p className="msg-source" role="note">The source link could not be validated and was withheld.</p>;
        })()}
        {!isUser&&!isError&&message.status!=="cancelled"&&message.content.trim().length>0&&<div className="msg-copy-row"><button type="button" className="msg-copy-btn" onClick={()=>void copyAnswer()}>{copyStatus==="copied"?"Copied":"Copy answer"}</button><span role="status" aria-live="polite">{copyStatus==="failed"?"Copy unavailable in this browser. You can select the answer text manually.":""}</span></div>}
        {(isError || message.status === "cancelled") && (
          <button
            className="msg-retry-btn"
            onClick={onRetry}
            disabled={isLoading}
            aria-label={isError ? "Retry last message" : "Send last message again"}
          >
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
