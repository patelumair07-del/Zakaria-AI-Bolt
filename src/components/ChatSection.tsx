import { SendIcon } from "./icons";
import { examplePrompts } from "../data/pathways";
import type { ChatMessage } from "../features/chat/types";

interface ChatSectionProps {
  messages: ChatMessage[];
  isLoading: boolean;
  input: string;
  onInputChange: (value: string) => void;
  onSend: () => void;
  onRetry: () => void;
  onExampleClick: (prompt: string) => void;
  messagesEndRef: React.RefObject<HTMLDivElement>;
}

export function ChatSection({
  messages,
  isLoading,
  input,
  onInputChange,
  onSend,
  onRetry,
  onExampleClick,
  messagesEndRef,
}: ChatSectionProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  return (
    <section className="chat-section" id="chat" aria-label="Chat with Zakaria AI">
      <div className="chat-card">
        <h2 className="chat-section-heading">Ask Zakaria AI anything</h2>
        <p className="chat-section-sub">Tap a suggestion or type your own question</p>

        <div className="chat-examples" role="group" aria-label="Example prompts">
          {examplePrompts.map((prompt) => (
            <button
              key={prompt}
              className="chat-example-chip"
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
            placeholder="Type your question…"
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            aria-label="Type your question"
            disabled={isLoading}
          />
          <button
            className="chat-send-btn"
            onClick={onSend}
            disabled={!input.trim() || isLoading}
            aria-label="Send message"
          >
            <SendIcon />
          </button>
        </div>

        <div className="chat-notice">
          <span className="chat-notice-dot" aria-hidden="true" />
          Live AI is connected
        </div>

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
  if (message.status === "loading") {
    return (
      <div className="msg msg-assistant msg-loading" aria-label="Loading response">
        <div className="msg-avatar">Z</div>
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
      <div className="msg-avatar">{isUser ? "You" : "Z"}</div>
      <div className="msg-bubble">
        {message.content}
        {!isUser && !isError && message.status === "demo" && (
          <span className="prototype-label">Prototype response — no live AI is connected</span>
        )}
        {!isUser && !isError && message.source && (
          <div className="msg-source">
            <span className="msg-source-label">Source:</span>{" "}
            <span className="msg-source-ref">{message.source.reference}</span>
            {" — "}
            <span className="msg-source-translation">{message.source.translation} translation</span>
            {" "}
            <a href={message.source.sourceUrl} target="_blank" rel="noopener noreferrer" className="msg-source-link">
              View verse
            </a>
          </div>
        )}
        {isError && (
          <button
            className="msg-retry-btn"
            onClick={onRetry}
            disabled={isLoading}
            aria-label="Retry last message"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  );
}
