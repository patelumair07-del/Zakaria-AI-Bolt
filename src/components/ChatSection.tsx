import type { InterfaceLanguage } from "../features/interface-language";
import { AGE_CATEGORIES, AGE_CATEGORY_LABELS, type AgeCategory } from "../features/daily-deen/age-groups";
import { getChatInterfaceCopy, getLocalizedAnswerMode } from "../features/interface-copy";
import { useEffect, useState } from "react";
import { SendIcon } from "./icons";
import { examplePrompts } from "../data/pathways";
import type { ChatMessage } from "../features/chat/types";
import type { ReviewProposalCategory, ReviewProposalDraft } from "../features/review-proposals-api";
import { MAX_CHAT_MESSAGE_LENGTH } from "../features/chat/limits";
import { formatAssistantHonorifics } from "../features/chat/honorific-formatting";
import { GlossaryText } from "./GlossaryText";
import { DEEN_ANSWER_MODES, type DeenAnswerMode } from "../features/chat/answer-mode";
import { describeAnswerEvidence } from "../features/chat/answer-evidence";
import { checkChatPrivacy, type PrivacyPreflight } from "../features/chat/privacy-preflight";
import { parseChatSourceMeta } from "../features/chat/source-validation";
import { parseChatKnowledgeSources } from "../features/chat/source-validation";

interface ChatSectionProps {
  messages: ChatMessage[];
  language: InterfaceLanguage;
  answerMode: DeenAnswerMode;
  audienceCategory: AgeCategory | null;
  audienceOverrideActive: boolean;
  onAudienceCategoryChange: (category: AgeCategory | "general") => void;
  onResetAudienceCategory: () => void;
  onAnswerModeChange: (mode: DeenAnswerMode) => void;
  includeChatHistory: boolean;
  onIncludeChatHistoryChange: (enabled: boolean) => void;
  isLoading: boolean;
  input: string;
  onInputChange: (value: string) => void;
  onSend: () => void;
  onRetry: () => void;
  onStop: () => void;
  onClearChat: () => void;
  onExampleClick: (prompt: string) => void;
  messagesEndRef: React.RefObject<HTMLDivElement>;
  isSignedIn: boolean;
  onSubmitReviewProposal: (draft: ReviewProposalDraft) => Promise<void>;
  onSaveAnswer: (message: ChatMessage) => void;
  savedAnswerIds: string[];
}

export function ChatSection({
  messages,
  language,
  answerMode,
  audienceCategory,
  audienceOverrideActive,
  onAudienceCategoryChange,
  onResetAudienceCategory,
  onAnswerModeChange,
  includeChatHistory,
  onIncludeChatHistoryChange,
  isLoading,
  input,
  onInputChange,
  onSend,
  onRetry,
  onStop,
  onClearChat,
  onExampleClick,
  messagesEndRef,
  isSignedIn,
  onSubmitReviewProposal,
  onSaveAnswer,
  savedAnswerIds,
}: ChatSectionProps) {
  const [privacyPrompt, setPrivacyPrompt] = useState<PrivacyPreflight | null>(null);
  // Reset the warning when the user edits the draft. No privacy override is
  // offered: even a direct programmatic send is separately gated in the hook.
  useEffect(() => { setPrivacyPrompt(null); }, [input]);
  const handleSafeSend = () => {
    if (!input.trim() || isLoading) return;
    const risk = checkChatPrivacy(input);
    if (risk) { setPrivacyPrompt(risk); return; }
    setPrivacyPrompt(null);
    onSend();
  };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      handleSafeSend();
    }
  };
  const questionCount = messages.filter((message) => message.role === "user").length;
  const copy = getChatInterfaceCopy(language);
  const latestAssistantMessageId = [...messages].reverse().find(
    (message) => message.role === "assistant" && message.status === "live",
  )?.id;

  return (
    <section className="chat-section" id="chat" aria-label={copy.regionLabel}>
      <div className="chat-card">
        <h2 className="chat-section-heading" lang={language}>{language === "ur" ? "میں آپ کی کیا مدد کر سکتا ہوں؟" : "How can I help?"}</h2>
        <p className="chat-section-sub" lang={language}>{language === "ur" ? "اسلامی تعلیم، مسجد اور کمیونٹی کی معلومات، پڑھائی میں مدد یا رضاکارانہ خدمات کے بارے میں پوچھیں۔ مقامی معلومات صرف تصدیق کے بعد فراہم کی جاتی ہیں۔" : "Ask about Islamic learning, mosque and community information, study support or volunteering. Live local details are only shared when verified."}</p>
        {language === "ur" && <p className="chat-language-disclosure" role="note" lang="ur" dir="rtl">اردو سہولت ابھی جزوی ہے۔ کچھ بٹن، مثالی سوالات اور رازداری کی تفصیلی معلومات انگریزی میں ہیں۔ قرآن، حدیث، حوالہ جات اور پچھلے جوابات کا خودکار ترجمہ نہیں کیا جاتا۔</p>}

        <div className="v151-conversation" role="region" aria-label="Current conversation">
        {messages.length > 0 && (
          <div className="chat-toolbar">
            <span lang={language} dir="auto">{copy.questionCount(questionCount)}</span>
            <button className="chat-clear-btn" type="button" lang={language} onClick={onClearChat}>
              {copy.clearChat}
            </button>
          </div>
        )}

        {messages.length > 0 && (
          <div className="chat-messages" role="log" aria-live="polite" aria-label={copy.chatLog}>
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                onRetry={onRetry}
                isLoading={isLoading}
                isSignedIn={isSignedIn}
                onSubmitReviewProposal={onSubmitReviewProposal}
                onSaveAnswer={onSaveAnswer}
                alreadySaved={savedAnswerIds.includes(msg.id)}
                answerMode={answerMode}
                includeChatHistory={includeChatHistory}
                isLatestAssistant={msg.id === latestAssistantMessageId}
                onPrepareFollowUp={onInputChange}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
        </div>

        {isLoading && (
          <div className="v151-response-status" role="status">
            <span>Preparing your answer…</span>
            <button type="button" onClick={onStop}>Stop response</button>
          </div>
        )}
        <div className="chat-input-row">
          <label htmlFor="chat-input" className="sr-only" lang={language}>{copy.inputLabel}</label>
          <textarea
            id="chat-input"
            className="chat-input"
            placeholder={copy.inputPlaceholder}
            value={input}
            dir="auto"
            lang={language}
            onChange={(e) => { setPrivacyPrompt(null); onInputChange(e.target.value); }}
            onKeyDown={handleKeyDown}
            rows={1}
            maxLength={MAX_CHAT_MESSAGE_LENGTH}
            aria-label={copy.inputLabel}
            disabled={isLoading}
          />
          <button
            type="button"
            className="chat-send-btn"
            onClick={handleSafeSend}
            disabled={!input.trim() || isLoading}
            aria-label={copy.sendLabel}
          >
            <SendIcon />
          </button>
        </div>

        {messages.length === 0 && (
        <div className="chat-examples" role="group" aria-label={copy.examplesLabel}>
          {examplePrompts.slice(0, 4).map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="chat-example-chip"
              onClick={() => onExampleClick(prompt)}
            >
              {prompt}
            </button>
          ))}
          {examplePrompts.length > 4 && (
            <details className="chat-more-examples">
              <summary>Show {examplePrompts.length - 4} more example questions</summary>
              <div className="chat-examples chat-examples-expanded">
                {examplePrompts.slice(4).map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="chat-example-chip"
                    onClick={() => onExampleClick(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </details>
          )}
        </div>

        )}
        {privacyPrompt && (
          <div className="chat-privacy-preflight" role="alert" aria-label="Check before sending private information">
            <strong>Privacy check before sending</strong>
            <p>{privacyPrompt.warning}</p>
            <div className="chat-privacy-actions">
              <button type="button" onClick={() => { setPrivacyPrompt(null); document.getElementById("chat-input")?.focus(); }}>Review and edit question</button>
            </div>
          </div>
        )}
        <div className="chat-input-meta">
          <span lang={language} dir="auto">{copy.keyboardHint}</span>
          <span>{input.length}/{MAX_CHAT_MESSAGE_LENGTH}</span>
        </div>

        <div className="chat-notice" lang={language} dir="auto">
          {copy.verifiedNotice}
        </div>

        <details className="v151-chat-settings">
          <summary>Answer style, context &amp; privacy <span>{includeChatHistory ? "Context sharing ON" : "Context sharing OFF"}</span></summary>
          <div className="v151-settings-inside">
        <div className="chat-guidance" role="note">
          <strong>A quick note on privacy:</strong> When live AI is configured, your current question is sent to the app server and may reach the configured AI provider. Earlier messages are shared only when you actively enable the option below. Messages are not saved to your account unless you explicitly save a conversation. Specific Qur’an or hadith reference lookups may contact their named source. Avoid sharing passwords or sensitive personal information. Recognised private messages are blocked on your device before submission, and sensitive older chat turns are omitted before provider requests; these checks are incomplete; read the account section’s privacy disclosure before creating an account. For an exact verse, try “Show me Qur'an 2:255”; the app returns the retrieved English translation directly, without AI rewriting it. Retrieval does not prove the accuracy of tafsir or interpretation.
        </div>

        <div className="v169-audience-choice">
          <label htmlFor="v169-chat-audience">Optional audience preference</label>
          <select id="v169-chat-audience" value={audienceCategory ?? "general"} disabled={isLoading}
            onChange={event => onAudienceCategoryChange(event.target.value === "general" ? "general" : event.target.value as AgeCategory)}>
            <option value="general">General explanation — no age tailoring</option>
            {AGE_CATEGORIES.map(category => (
              <option key={category} value={category}>
                {category === "kids" ? "Children 5–12 — adult-supported explanation" : AGE_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
          {audienceOverrideActive && <button type="button" className="v169-audience-reset" onClick={onResetAudienceCategory} disabled={isLoading}>Reset preference</button>}
          <p>Choose the intended audience for vocabulary and examples. This is a presentation preference, not age verification. Only a broad category is sent with your question; exact age is never sent. The children option is for adults preparing an age-appropriate explanation. Under-13 accounts are unavailable, and children should use the service with a responsible adult.</p>
        </div>

        <div className="deen-mode" aria-labelledby="deen-mode-heading">
          <div className="deen-mode-heading-row">
            <h3 id="deen-mode-heading" lang={language} dir="auto">{copy.modeHeading}</h3>
            <span className="deen-mode-note" lang={language} dir="auto">{copy.modeNote}</span>
          </div>
          <div className="deen-mode-options" role="group" aria-label={copy.answerStyleLabel}>
            {DEEN_ANSWER_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                className={`deen-mode-option ${answerMode === mode.id ? "selected" : ""}`}
                aria-pressed={answerMode === mode.id}
                onClick={() => onAnswerModeChange(mode.id)}
              >
                <span className="deen-mode-option-title" lang={language} dir="auto">{getLocalizedAnswerMode(language, mode.id).label}</span>
                <span className="deen-mode-option-description" lang={language} dir="auto">{getLocalizedAnswerMode(language, mode.id).description}</span>
              </button>
            ))}
          </div>
          {answerMode === "study" && !includeChatHistory && (
            <p className="study-context-hint" role="note">
              Optional follow-up study prompts need conversation context. Expand the privacy settings and enable context sharing if you want them; earlier turns are not shared by default.
            </p>
          )}
        </div>

        <div className="chat-history-choice">
          <label htmlFor="chat-history-opt-in" className="chat-history-label">
            <input
              id="chat-history-opt-in"
              type="checkbox"
              checked={includeChatHistory}
              onChange={(event) => onIncludeChatHistoryChange(event.target.checked)}
              disabled={isLoading}
            />
            <span>Send recent chat context with my next questions</span>
          </label>
          <p role="note">{includeChatHistory
            ? "On for this page session. Up to 20 earlier chat turns may be sent to the app server and AI provider, excluding recognised private, oversized or malformed turns. Turn it off at any time."
            : "Off by default. Only your new question is sent for a normal AI reply; earlier messages remain visible here but are not included in the request. Follow-up questions may need more context."}</p>
        </div>


          </div>
        </details>


      </div>
    </section>
  );
}

function MessageBubble({ message, onRetry, isLoading, isSignedIn, onSubmitReviewProposal, onSaveAnswer, alreadySaved, answerMode, includeChatHistory, isLatestAssistant, onPrepareFollowUp }: { message: ChatMessage; onRetry: () => void; isLoading: boolean; isSignedIn: boolean; onSubmitReviewProposal: (draft: ReviewProposalDraft) => Promise<void>; onSaveAnswer: (message: ChatMessage) => void; alreadySaved: boolean; answerMode: DeenAnswerMode; includeChatHistory: boolean; isLatestAssistant: boolean; onPrepareFollowUp: (prompt: string) => void }) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "unavailable">("idle");
  const [answerFeedback, setAnswerFeedback] = useState<"helpful" | "review" | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportCategory, setReportCategory] = useState("Potentially inaccurate or unsupported");
  const [reportNote, setReportNote] = useState("");
  const [suggestedCorrection, setSuggestedCorrection] = useState("");
  const [reportStatus, setReportStatus] = useState("");
  const [reportDraft, setReportDraft] = useState("");
  const [submissionBusy, setSubmissionBusy] = useState(false);
  const evidence = describeAnswerEvidence(message);
  const validatedSource = parseChatSourceMeta(message.source);
  const validatedKnowledgeSources = parseChatKnowledgeSources(message.knowledgeSources);
  const handleCopyReport = async () => {
    const sourceLines = [
      ...(validatedSource ? [`Attached source: ${validatedSource.reference} — ${validatedSource.sourceUrl}`] : []),
      ...validatedKnowledgeSources.map((source) => `Reviewed context supplied: ${source.title} — ${source.sourceUrl} (last checked ${source.checkedAt})`),
    ];
    const sourceLine = sourceLines.length ? sourceLines.join("\\n") : "No source record attached to this answer";
    const report = [
      "Zakaria AI answer review (user-prepared; not submitted automatically)",
      `Concern: ${reportCategory}`,
      `Source: ${sourceLine}`,
      `Answer excerpt: ${formatAssistantHonorifics(message.content).slice(0, 3000)}`,
      reportNote.trim() ? `Reviewer note: ${reportNote.trim().slice(0, 1000)}` : "",
      suggestedCorrection.trim() ? `Suggested correction (proposal only; requires review): ${suggestedCorrection.trim().slice(0, 2000)}` : "",
      "Please verify against reliable Islamic sources and consult a qualified scholar where appropriate.",
      "Privacy reminder: check this text before sharing; remove any personal or sensitive information.",
    ].filter(Boolean).join("\n\n");
    setReportDraft(report);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(report);
      setReportStatus("Review report copied. Check it before sharing; nothing was sent automatically.");
    } catch {
      setReportStatus("Clipboard access is unavailable. The report is shown below so you can select and copy it manually.");
    }
  };
  const handleSubmitReviewProposal = async () => {
    if (!isSignedIn) {
      setReportStatus("Sign in before submitting to the private reviewer queue. You can still copy this report without an account.");
      return;
    }
    const categoryMap: Record<string, ReviewProposalCategory> = {
      "Potentially inaccurate or unsupported": "accuracy",
      "Qur’an or hadith reference needs checking": "citation",
      "May be a personal fatwa or sensitive ruling": "personal_ruling",
      "Safeguarding or harmful advice concern": "safeguarding",
      "Unverified Zakaria Masjid information": "local_information",
      "Other concern": "other",
    };
    setSubmissionBusy(true);
    setReportStatus("");
    try {
      await onSubmitReviewProposal({
        category: categoryMap[reportCategory] ?? "other",
        answerExcerpt: formatAssistantHonorifics(message.content).slice(0, 3000),
        ...(message.source ? { source: message.source } : {}),
        reviewerNote: reportNote,
        suggestedCorrection,
      });
      setReportStatus("Submitted to the private reviewer queue. It has not changed the answer or published anything.");
    } catch (error) {
      setReportStatus(error instanceof Error ? error.message : "The report could not be submitted. Nothing was confirmed as saved.");
    } finally {
      setSubmissionBusy(false);
    }
  };

  const handleCopy = async () => {
    const sourceLines = [
      ...(validatedSource ? [`Source: ${validatedSource.reference} (${validatedSource.sourceUrl})`] : []),
      ...validatedKnowledgeSources.map((source) => `Reviewed context supplied: ${source.title} (${source.sourceUrl}; last checked ${source.checkedAt})`),
    ];
    const sourceLine = sourceLines.length ? `\\n\\n${sourceLines.join("\\n")}` : "";
    const text = `${formatAssistantHonorifics(message.content)}${sourceLine}`;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(text);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("unavailable");
    }
  };
  if (message.status === "loading") {
    return (
      <div className="msg msg-assistant msg-loading" aria-label="Loading response">
        <div className="msg-avatar">Z</div>
        <div className="msg-bubble">
          <span className="loading-dot" />
          <span className="loading-dot" />
          <span className="loading-dot" />
          <span className="v151-loading-label">Preparing a response…</span>
        </div>
      </div>
    );
  }

  const isUser = message.role === "user";
  const isError = message.status === "error";

  return (
    <div className={`msg ${isUser ? "msg-user" : "msg-assistant"} ${isError ? "msg-error" : ""}`}>
      <div className="msg-avatar">{isUser ? "You" : "Z"}</div>
      <div className="msg-bubble" dir="auto">
        {isUser || isError ? message.content : <GlossaryText text={formatAssistantHonorifics(message.content)} />}
        {!isUser && !isError && message.status === "demo" && (
          <span className="prototype-label">Not a live model answer — fixed safety/scope response or offline prototype; not scholarly verification</span>
        )}
        {!isUser && !isError && validatedSource && (
          <div
            className="msg-source"
            aria-label={validatedSource.sourceKind === "hadith" ? "Attached hadith source link details" : "Attached Qur’an translation source link details"}
          >
            <span className="msg-source-label">
              {validatedSource.sourceKind === "hadith" ? "Hadith record link (not independently authenticated):" : "Qur’an translation link (not tafsir or a ruling):"}
            </span>{" "}
            <span className="msg-source-ref">{validatedSource.reference}</span>
            {validatedSource.sourceKind === "hadith" ? (
              <>
                {" — "}
                <a href={validatedSource.sourceUrl} target="_blank" rel="noopener noreferrer" className="msg-source-link" aria-label={`Open retrieved hadith record: ${validatedSource.reference}`}>View retrieved hadith</a>
                {validatedSource.hadithGrade ? <p className="msg-source-note">Grade information returned by source: {validatedSource.hadithGrade}</p> : null}
                <p className="msg-source-note">Link points to a Sunnah.com record. The link format is validated, but saved/imported source metadata may be user supplied and does not itself prove retrieval, scholarly authentication or a fatwa. Numbering and grading can differ by edition or authority.</p>
              </>
            ) : (
              <>
                {" — "}
                <span className="msg-source-translation">{validatedSource.language ?? "English"} translation: {validatedSource.translation}</span>{" "}
                <a href={validatedSource.sourceUrl} target="_blank" rel="noopener noreferrer" className="msg-source-link" aria-label={`Open retrieved Qur’an translation: ${validatedSource.reference}`}>View retrieved translation</a>
                <p className="msg-source-note">The link format matches {validatedSource.retrievalProvider ?? "the source API"}. In saved/imported chats, metadata can be user supplied; this link is not proof of a successful retrieval, independently verified tafsir, or a religious ruling.</p>
              </>
            )}
          </div>
        )}
        {!isUser && !isError && validatedKnowledgeSources.length > 0 && (
          <details className="msg-knowledge-sources">
            <summary>Reviewed context supplied to the AI ({validatedKnowledgeSources.length})</summary>
            <p>These reviewed records were supplied as context for this response. This does not identify which individual claims came from each record or mean that a human or scholar approved the generated answer.</p>
            <ul>
              {validatedKnowledgeSources.map((source) => (
                <li key={source.sourceUrl}>
                  <a href={source.sourceUrl} target="_blank" rel="noopener noreferrer">{source.title}</a>
                  <span> — last checked {source.checkedAt}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
        {!isUser && !isError && evidence && (
          <details className={`answer-evidence answer-evidence--${evidence.kind}`}>
            <summary>Source &amp; trust check: {evidence.heading}</summary>
            <p>{evidence.explanation}</p>
            <p><strong>How to check:</strong> {evidence.nextStep}</p>
            {evidence.sourceUrl && <a href={evidence.sourceUrl} target="_blank" rel="noopener noreferrer">Open the attached source record</a>}
            <p className="answer-evidence-disclaimer">Zakaria AI is independent, not a scholar, and has no implied official mosque endorsement.</p>
          </details>
        )}
        {!isUser && !isError && isLatestAssistant && message.status === "live" && !isLoading && answerMode === "study" && includeChatHistory && (
          <div className="study-followups" role="group" aria-label="Study follow-up prompts">
            <p>Continue studying this answer. Choose a prompt to add it to the composer; it will not send until you press Send.</p>
            <div className="study-followups-actions">
              <button type="button" onClick={() => onPrepareFollowUp("Explain the previous answer in simpler steps, defining any important terms.")}>Explain more simply</button>
              <button type="button" onClick={() => onPrepareFollowUp("Give one simple, clearly illustrative example of the idea in your previous answer. Do not present it as religious evidence.")}>Give a simple example</button>
              <button type="button" onClick={() => onPrepareFollowUp("Ask me one question to check my understanding of the previous answer. Wait for my response before revealing the answer.")}>Test my understanding</button>
            </div>
          </div>
        )}
        {!isUser && !isError && (
          <>
          <div className="msg-actions">
            <button className="msg-copy-btn" type="button" onClick={() => void handleCopy()}>
              Copy answer
            </button>
            <button className="msg-copy-btn" type="button" onClick={() => onSaveAnswer(message)} disabled={alreadySaved} aria-label={alreadySaved ? "Already saved to study notebook" : "Save answer to study notebook"}>
              {alreadySaved ? "Saved to notebook" : "Save to notebook"}
            </button>
            <span className="msg-copy-status" role="status" aria-live="polite">
              {copyStatus === "copied" ? "Copied to this device’s clipboard." : copyStatus === "unavailable" ? "Clipboard access is unavailable in this browser." : ""}
            </span>
          </div>
          <div className="answer-feedback" role="group" aria-label="Answer feedback">
            <span className="answer-feedback-question">Was this answer useful?</span>
            <button type="button" className="answer-feedback-btn" aria-pressed={answerFeedback === "helpful"} onClick={() => setAnswerFeedback("helpful")}>Helpful</button>
            <button type="button" className="answer-feedback-btn" aria-pressed={answerFeedback === "review"} onClick={() => setAnswerFeedback("review")}>Needs review</button>
            {answerFeedback && <p className="answer-feedback-status" role="status">{answerFeedback === "helpful" ? "Thanks. This choice stays only in this open page; it is not sent or saved." : "Thanks. Please verify the answer with a trusted source or qualified scholar. This choice is not sent or saved."}</p>}
          </div>
          <div className="answer-report">
            <button type="button" className="answer-feedback-btn" aria-expanded={reportOpen} onClick={() => { setReportOpen((open) => !open); setReportStatus(""); }}>
              {reportOpen ? "Close answer review" : "Report a concern"}
            </button>
            {reportOpen && (
              <div className="answer-report-panel" role="region" aria-label="Prepare an answer review report">
                <p>Copying a report does not submit it. If you choose to submit, the answer excerpt and your notes are stored in the configured private review queue and shared with authorised reviewers. Remove personal or sensitive details first.</p>
                <label htmlFor={`report-category-${message.id}`}>What is the concern?</label>
                <select id={`report-category-${message.id}`} value={reportCategory} onChange={(event) => setReportCategory(event.target.value)}>
                  <option>Potentially inaccurate or unsupported</option>
                  <option>Qur’an or hadith reference needs checking</option>
                  <option>May be a personal fatwa or sensitive ruling</option>
                  <option>Safeguarding or harmful advice concern</option>
                  <option>Unverified Zakaria Masjid information</option>
                  <option>Other concern</option>
                </select>
                <label htmlFor={`report-note-${message.id}`}>Optional reviewer note (do not include personal details)</label>
                <textarea id={`report-note-${message.id}`} rows={3} maxLength={1000} value={reportNote} onChange={(event) => setReportNote(event.target.value)} placeholder="What should a reviewer check?" />
                <label htmlFor={`report-correction-${message.id}`}>Suggested correction or replacement (optional)</label>
                <textarea id={`report-correction-${message.id}`} rows={4} maxLength={2000} value={suggestedCorrection} onChange={(event) => setSuggestedCorrection(event.target.value)} placeholder="Suggest wording or a source to verify. This is a proposal, not an approved answer." />
                <p className="answer-feedback-status">Suggestions are proposals only. They never change the answer, update the knowledge base, or publish anything. Reviewer decisions are retained as audit records.</p>
                <button type="button" className="msg-copy-btn" onClick={() => void handleCopyReport()}>Copy review report</button>
                <button type="button" className="account-primary answer-report-submit" onClick={() => void handleSubmitReviewProposal()} disabled={!isSignedIn || submissionBusy}>
                  {submissionBusy ? "Submitting…" : "Submit to private reviewer queue"}
                </button>
                {!isSignedIn && <p className="answer-feedback-status">Sign in to submit this proposal securely. Copying the report remains available without an account.</p>}
                <p className="answer-feedback-status" role="status" aria-live="polite">{reportStatus}</p>
                {reportStatus.startsWith("Clipboard access is unavailable") && (
                  <div className="answer-report-fallback">
                    <label htmlFor={`report-fallback-${message.id}`}>Review report — select and copy manually</label>
                    <textarea id={`report-fallback-${message.id}`} value={reportDraft} readOnly rows={8} onFocus={(event) => event.currentTarget.select()} />
                  </div>
                )}
              </div>
            )}
          </div>
          </>
        )}
        {isError && message.retryable !== false && (
          <button
            type="button"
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
