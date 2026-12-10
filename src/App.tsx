import { lazy, Suspense, useCallback, useRef, useState, useEffect, type MouseEvent } from "react";
import { getInitialInterfaceLanguage, saveInterfaceLanguage, type InterfaceLanguage } from "./features/interface-language";
import { Header, type NavSection } from "./components/Header";
import { PageLoadBoundary } from "./components/PageLoadBoundary";
import { QuestionBuilder } from "./components/QuestionBuilder";
import { ExploreHighlights } from "./components/ExploreHighlights";


import { ManualSalahReminders } from "./components/ManualSalahReminders";
import { toggleWeeklyStudy, type WeeklyStudyId } from "./features/navigation/study-rhythm";
import { getTabFromHash, tabForId, tabPath } from "./features/navigation/full-tabs";
import { isMainPage } from "./features/navigation/main-pages";
import { FeatureDirectory } from "./components/FeatureDirectory";
import { StartHere } from "./components/StartHere";
import { JourneyDashboard } from "./components/JourneyDashboard";
import { HelpAndPrivacy } from "./components/HelpAndPrivacy";
import { HowItWorks } from "./components/HowItWorks";
import { RelatedPages } from "./components/RelatedPages";
import { toggleJourneyStep, type JourneyStepId } from "./features/navigation/journey-plan";
import { Hero } from "./components/Hero";
import { HomeQuickStart } from "./components/HomeQuickStart";

import { mayApplyNotebookImport } from "./features/study-notebook/import-guard";
import { affectsNotebookStorageKey } from "./features/study-notebook/storage-sync";
import type { ChatMessage } from "./features/chat/types";
import { STUDY_NOTEBOOK_KEY, studyNotebookKeyForAccount, parseStudyBookmarks, serializeStudyBookmarks, makeStudyBookmark, addStudyBookmark, updateStudyCheck, type StudyBookmark, parseStudyBackup, mergeStudyBackup } from "./features/study-notebook/notebook";

import { AccountPanel } from "./components/AccountPanel";
import { DailyDeen } from "./components/DailyDeen";
import { EMPTY_REFLECTION, type ReflectionDraft } from "./features/daily-deen/reflection-draft";
import { attachPrivatePageLifecycle } from "./features/privacy/page-lifecycle";
import { DailyDua } from "./components/DailyDua";
import { SalahTracker } from "./components/SalahTracker";
import { DeenPracticeTools } from "./components/DeenPracticeTools";
import type { AgeCategory } from "./features/daily-deen/age-groups";
import { Pathways } from "./components/Pathways";
import { About } from "./components/About";
import { Footer } from "./components/Footer";
import { AccessibilityControls } from "./components/AccessibilityControls";


import { DeenLearningGoals } from "./components/DeenLearningGoals";
import { StudentStudyHub } from "./components/StudentStudyHub";

import { VisitorGuide } from "./components/VisitorGuide";
import { SevenPageDepth } from "./components/SevenPageDepth";
import { PageMasthead } from "./components/PageMasthead";
import { useZakariaChat } from "./features/chat/use-zakaria-chat";
import { resolveChatAudienceCategory, type ChatAudienceOverride } from "./features/chat/audience-preference";
import type { DeenAnswerMode } from "./features/chat/answer-mode";
import type { Pathway } from "./data/pathways";
import type { PathwayId } from "./data/pathways";
import type { AuthSession } from "./features/account-api";
import { submitReviewProposal, type ReviewProposalDraft } from "./features/review-proposals-api";
import { ReviewerWorkspace } from "./components/ReviewerWorkspace";

// Load secondary pages on demand. Persistent auth and student workspaces stay mounted.
const OriginalVisionLibrary = lazy(() => import("./components/OriginalVisionLibrary").then(module => ({ default: module.OriginalVisionLibrary })));
const UnifiedProjectHistory = lazy(() => import("./components/UnifiedProjectHistory").then(module => ({ default: module.UnifiedProjectHistory })));
const ChatSection = lazy(() => import("./components/ChatSection").then(module => ({ default: module.ChatSection })));
const StudyNotebook = lazy(() => import("./components/StudyNotebook").then(module => ({ default: module.StudyNotebook })));
const CommunityHub = lazy(() => import("./components/CommunityHub").then(module => ({ default: module.CommunityHub })));
const JamaatDashboard = lazy(() => import("./components/JamaatDashboard").then(module => ({ default: module.JamaatDashboard })));
const SurahPractice = lazy(() => import("./components/SurahPractice").then(module => ({ default: module.SurahPractice })));
const QuranReferenceExplorer = lazy(() => import("./components/QuranReferenceExplorer").then(module => ({ default: module.QuranReferenceExplorer })));
const HadithStudyGuide = lazy(() => import("./components/HadithStudyGuide").then(module => ({ default: module.HadithStudyGuide })));
const DeenActivityHub = lazy(() => import("./components/DeenActivityHub").then(module => ({ default: module.DeenActivityHub })));
const ScholarQuestionPrep = lazy(() => import("./components/ScholarQuestionPrep").then(module => ({ default: module.ScholarQuestionPrep })));
const SourceReviewDesk = lazy(() => import("./components/SourceReviewDesk").then(module => ({ default: module.SourceReviewDesk })));

export default function App() {
  const [interfaceLanguage, setInterfaceLanguage] = useState<InterfaceLanguage>(getInitialInterfaceLanguage);
  const [activeSection, setActiveSection] = useState<NavSection>(() => getTabFromHash(window.location.hash));
  const shouldFocusRouteRef = useRef(false);
  const [input, setInput] = useState("");
  const [answerMode, setAnswerMode] = useState<DeenAnswerMode>("clear");
  // Not stored in localStorage: each visit starts with no earlier chat context shared.
  const [includeChatHistory, setIncludeChatHistory] = useState(false);
  const [activePathway, setActivePathway] = useState<PathwayId | null>(null);
  const [ageCategory, setAgeCategory] = useState<AgeCategory | null>(null);
  const [chatAudienceOverride, setChatAudienceOverride] = useState<ChatAudienceOverride>(null);
  const chatAudienceCategory = resolveChatAudienceCategory(ageCategory, chatAudienceOverride);
  const [bookmarks, setBookmarks] = useState<StudyBookmark[]>(() => {
    try { return parseStudyBookmarks(window.localStorage.getItem(STUDY_NOTEBOOK_KEY)); } catch { return []; }
  });
  const [notebookStatus, setNotebookStatus] = useState("");
  // Intentional session-only progress: no faith scores, uploads or persistent tracking.
  const [journeySteps, setJourneySteps] = useState<JourneyStepId[]>([]);
  const [weeklyChecked, setWeeklyChecked] = useState<WeeklyStudyId[]>([]);
  // Temporary in-memory draft, not persisted or sent. Clear on account switches.
  const [reflectionDraft, setReflectionDraft] = useState<ReflectionDraft>(EMPTY_REFLECTION);
  const notebookRef = useRef(bookmarks);
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const activeNotebookKeyRef = useRef(STUDY_NOTEBOOK_KEY);
  const activeAccountIdRef = useRef<string | null>(null);

  const { messages, isLoading, sendMessage, stopResponse, clearChat, retryLastMessage, replaceConversation } = useZakariaChat(chatAudienceCategory, answerMode, includeChatHistory);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setChatAudienceOverride(null); }, [authSession?.user.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Route titles and controlled focus aid keyboard and screen-reader navigation.
  // Do not steal focus on initial load; focus after an explicit in-app route change
  // or a Back/Forward navigation, after React has mounted the destination page.
  useEffect(() => {
    document.title = `${tabForId(activeSection).label} | Zakaria AI`;
    if (shouldFocusRouteRef.current) {
      shouldFocusRouteRef.current = false;
      document.getElementById("main-content")?.focus({ preventScroll: true });
    }
  }, [activeSection]);

  const handleSkipToContent = useCallback((event: MouseEvent<HTMLAnchorElement>) => {
    // Do not replace #/tab/... with #main-content: it would unintentionally
    // navigate to Home and could disrupt a recovery link.
    event.preventDefault();
    document.getElementById("main-content")?.focus();
  }, []);

  const handleLanguageChange = useCallback((language: InterfaceLanguage) => {
    setInterfaceLanguage(language);
    saveInterfaceLanguage(language);
  }, []);

  // Full tab changes preserve App-owned chat, privacy consent and notebook state.
  // Namespaced URL fragments make each tab linkable, and browser Back works.
  const handleNavigate = useCallback((section: NavSection) => {
    if (section !== activeSection) shouldFocusRouteRef.current = true;
    if (window.location.hash !== tabPath(section)) {
      window.history.pushState(null, "", tabPath(section));
    }
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [activeSection]);

  useEffect(() => {
    const restoreTab = () => {
      shouldFocusRouteRef.current = true;
      setActiveSection(getTabFromHash(window.location.hash));
      window.scrollTo({ top: 0, behavior: "auto" });
    };
    window.addEventListener("popstate", restoreTab);
    window.addEventListener("hashchange", restoreTab);
    return () => {
      window.removeEventListener("popstate", restoreTab);
      window.removeEventListener("hashchange", restoreTab);
    };
  }, []);

  const handleSend = useCallback(() => {
    if (!input.trim()) return;
    sendMessage(input);
    setInput("");
  }, [input, sendMessage]);

  const handleClearChat = useCallback(() => {
    clearChat();
    setIncludeChatHistory(false);
    setInput("");
  }, [clearChat]);

  // Leaving this document (including a browser Back/Forward-cache navigation)
  // must not resurrect private reflection text, chat content or consent when
  // the document is restored. In-app #/tab/... navigation does not fire pagehide
  // and keeps the normal seven-page continuity unchanged.
  useEffect(() => attachPrivatePageLifecycle(window, () => {
    clearChat();
    // Clear unsent questions and explicit history-sharing consent as well as
    // the transcript. Browser back/forward cache can otherwise restore both.
    setInput("");
    setIncludeChatHistory(false);
    setReflectionDraft(EMPTY_REFLECTION);
    setJourneySteps([]);
    setWeeklyChecked([]);
    setActivePathway(null);
  }), [clearChat]);

  const handleLoadConversation = useCallback((savedMessages: Parameters<typeof replaceConversation>[0]) => {
    // Loading historical account data does not constitute consent to transmit it.
    setIncludeChatHistory(false);
    replaceConversation(savedMessages);
    setInput("");
    setActivePathway(null);
    // Saved conversations open the dedicated chat screen instead of remaining
    // invisible behind the Account tab. Consent remains reset to OFF.
    handleNavigate("chat");
  }, [replaceConversation, handleNavigate]);

  // Sign-out/account switch must not show another account's loaded chat or
  // append a late provider answer from a previous session.
  const handleAuthSessionChange = useCallback((next: AuthSession | null) => {
    const nextId = next?.user.id ?? null;
    if (activeAccountIdRef.current !== nextId) {
      activeAccountIdRef.current = nextId;
      clearChat();
      setIncludeChatHistory(false);
      setInput("");
      setActivePathway(null);
      setJourneySteps([]);
      setWeeklyChecked([]);
      setReflectionDraft(EMPTY_REFLECTION);
      // Do not render another browser account's private study notes. The guest
      // notebook remains in its original key for backwards compatibility.
      let nextNotes: StudyBookmark[] = [];
      try {
        const nextKey = studyNotebookKeyForAccount(nextId);
        activeNotebookKeyRef.current = nextKey;
        nextNotes = parseStudyBookmarks(window.localStorage.getItem(nextKey));
      } catch {
        activeNotebookKeyRef.current = "zakaria-ai.study-notebook.unavailable";
      }
      notebookRef.current = nextNotes;
      setBookmarks(nextNotes);
      setNotebookStatus("Account changed. Showing only this browser account's separate study notes. Local storage is not encrypted.");
    }
    setAuthSession(next);
  }, [clearChat]);

  const handleSubmitReviewProposal = useCallback(async (draft: ReviewProposalDraft) => {
    if (!authSession) throw new Error("Sign in before submitting a report to the private reviewer queue.");
    await submitReviewProposal(authSession, draft);
  }, [authSession]);

  const persistNotebook = useCallback((next: StudyBookmark[], confirmation: string) => {
    try {
      const key = activeNotebookKeyRef.current;
      const serialized = serializeStudyBookmarks(next);
      window.localStorage.setItem(key, serialized);
      // Do not report a note as saved/deleted if the browser silently rejected
      // the change. Keep the previous visible notebook unchanged on failure.
      if (window.localStorage.getItem(key) !== serialized) {
        throw new Error("Notebook storage did not confirm the change.");
      }
      notebookRef.current = next;
      setBookmarks(next);
      setNotebookStatus(confirmation);
    } catch {
      setNotebookStatus("Could not save the change to this browser. Your existing saved notes were not changed.");
    }
  }, []);

  const handleSaveAnswer = useCallback((message: ChatMessage) => {
    const next = makeStudyBookmark(message, Date.now());
    if (!next) { setNotebookStatus("Only completed AI answers may be saved."); return; }
    const updated = addStudyBookmark(notebookRef.current, next);
    if (!updated) {
      setNotebookStatus("This answer is already saved, or the 30-note limit has been reached.");
      return;
    }
    persistNotebook(updated, "Saved on this browser only. Check the answer before relying on it.");
  }, [persistNotebook]);

  const handleImportNotebook = useCallback((raw: string, expectedAccountId: string | null) => {
    // A backup can take time to read or decrypt. Reject it if the session
    // changed while the old account's import was in flight.
    if (!mayApplyNotebookImport(expectedAccountId, activeAccountIdRef.current)) {
      setNotebookStatus("Account changed during backup import. No notes were imported.");
      return;
    }
    const imported = parseStudyBackup(raw);
    const merge = mergeStudyBackup(notebookRef.current, imported);
    if (merge.added === 0) {
      setNotebookStatus(`No new notes imported. ${merge.skippedDuplicates} duplicates; ${merge.skippedCapacity} over limit.`);
      return;
    }
    persistNotebook(merge.items, `Imported ${merge.added} notes locally. ${merge.skippedDuplicates} duplicates skipped; ${merge.skippedCapacity} exceeded the 30-note limit. Imported answers are NOT verified.`);
  }, [persistNotebook]);

  // Updates from another tab must not leave this tab displaying stale notes.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      // A storage event can also originate from another storage area/frame.
      // Only react to changes in this origin's localStorage notebook.
      try {
        if (event.storageArea !== window.localStorage) return;
      } catch { return; }
      // localStorage.clear() emits a null key. Ignoring it would leave deleted
      // private notes visible and permit a later edit to recreate them.
      if (!affectsNotebookStorageKey(event.key, activeNotebookKeyRef.current)) return;
      const next = parseStudyBookmarks(event.newValue);
      notebookRef.current = next;
      setBookmarks(next);
      setNotebookStatus(event.key === null
        ? "Site storage was cleared in another tab. The private notebook here was cleared too, so deleted notes cannot be restored by a later edit."
        : "Saved notes changed in another tab. Review before relying on them.");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const handleRemoveNote = useCallback((id: string) => {
    persistNotebook(notebookRef.current.filter((item) => item.id !== id), "Note removed from this browser.");
  }, [persistNotebook]);
  const handleCheckNote = useCallback((id: string, checked: boolean) => {
    persistNotebook(updateStudyCheck(notebookRef.current, id, checked), "Personal check updated (not scholarly certification).");
  }, [persistNotebook]);
  const handleClearNotebook = useCallback(() => {
    persistNotebook([], "All study notes deleted from this browser.");
  }, [persistNotebook]);

  const handleExampleClick = useCallback((prompt: string) => {
    sendMessage(prompt);
  }, [sendMessage]);

  const handlePathwayClick = useCallback((pathway: Pathway) => {
    setActivePathway((prev) => (prev === pathway.id ? null : pathway.id));
  }, []);

  const handlePrepareStudentQuestion = useCallback((prompt: string) => {
    // ChatGPT-like study mode with explicit human review BEFORE sending.
    setAnswerMode("study");
    setIncludeChatHistory(false);
    setInput(prompt);
    handleNavigate("chat");
  }, [handleNavigate]);

  const handlePromptClick = useCallback((prompt: string) => {
    sendMessage(prompt);
    setActivePathway(null);
    handleNavigate("chat");
  }, [sendMessage, handleNavigate]);

  return (
    <>
      <a className="v102-skip-link" href="#main-content" onClick={handleSkipToContent}>Skip to main content</a>
      <Header active={activeSection} onNavigate={handleNavigate} language={interfaceLanguage} onLanguageChange={handleLanguageChange} />
      <AccessibilityControls />
      <main className="app-main" id="main-content" tabIndex={-1}>
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{tabForId(activeSection).label} page</span>
        {/* Keep the account session mounted in a hidden pane so a tab change
            cannot silently sign out the user or reset private account state. */}
        {activeSection !== "account" && (
          <section
            className="full-page-tab"
            id={`tab-panel-${activeSection}`}
            role="region"
            aria-label={`${tabForId(activeSection).label} page`}
            tabIndex={0}
          >
            <PageLoadBoundary key={activeSection} onReturnHome={() => handleNavigate("home")}>
            <Suspense fallback={<div className="zakaria-page-loading" role="status" aria-live="polite">Loading requested page…</div>}>
            {activeSection === "home" ? (
              <>
                <Hero language={interfaceLanguage} />
                <HomeQuickStart onNavigate={handleNavigate} />
                <details className="v149-tools-disclosure">
                  <summary><span>Looking for something else?</span><strong>See all tools <span aria-hidden="true">↓</span></strong></summary>
                  <FeatureDirectory onNavigate={handleNavigate} />
                </details>
              </>
            ) : (
              <>
                <PageMasthead page={activeSection} />
                {activeSection === "start-here" && <StartHere onNavigate={handleNavigate} />}
                {activeSection === "journey" && <JourneyDashboard completed={journeySteps} onToggle={(id) => setJourneySteps(prev => toggleJourneyStep(prev, id))} onReset={() => setJourneySteps([])} onNavigate={handleNavigate} savedNotes={bookmarks.length} chatCount={messages.filter(message => message.role === "user").length} weeklyChecked={weeklyChecked} onWeeklyToggle={id => setWeeklyChecked(old => toggleWeeklyStudy(old, id))} onWeeklyReset={() => setWeeklyChecked([])} />}
                {activeSection === "quran-references" && <QuranReferenceExplorer onNavigate={handleNavigate} />}
                {activeSection === "hadith-guide" && <HadithStudyGuide onNavigate={handleNavigate} />}
                {activeSection === "help" && <HelpAndPrivacy onNavigate={handleNavigate} />}
                {activeSection === "how-it-works" && <HowItWorks onNavigate={handleNavigate} />}
                {activeSection === "chat" && <ChatSection
                  messages={messages}
                  language={interfaceLanguage}
                  answerMode={answerMode}
                  audienceCategory={chatAudienceCategory}
                  audienceOverrideActive={chatAudienceOverride !== null}
                  onAudienceCategoryChange={setChatAudienceOverride}
                  onResetAudienceCategory={() => setChatAudienceOverride(null)}
                  onAnswerModeChange={setAnswerMode}
                  includeChatHistory={includeChatHistory}
                  onIncludeChatHistoryChange={setIncludeChatHistory}
                  isLoading={isLoading}
                  input={input}
                  onInputChange={setInput}
                  onSend={handleSend}
                  onRetry={retryLastMessage}
                  onStop={stopResponse}
                  onClearChat={handleClearChat}
                  onExampleClick={handleExampleClick}
                  messagesEndRef={messagesEndRef}
                  isSignedIn={Boolean(authSession)}
                  onSubmitReviewProposal={handleSubmitReviewProposal}
                  onSaveAnswer={handleSaveAnswer}
                  savedAnswerIds={bookmarks.map((item) => item.id)}
                />}
                {activeSection === "chat" && <QuestionBuilder onUse={question => setInput(question)} />}
                {activeSection === "daily-deen" && <DailyDeen ageCategory={ageCategory} reflection={reflectionDraft} onReflectionChange={setReflectionDraft} />}
                {activeSection === "duas" && <DailyDua />}
                {activeSection === "deen-tools" && <DeenPracticeTools />}
                {activeSection === "salah" && <SalahTracker key={authSession?.user.id ?? "guest"} accountId={authSession?.user.id ?? null} />}
                {activeSection === "updates" && <CommunityHub onNavigate={handleNavigate} />}
                {activeSection === "jamaat" && <JamaatDashboard />}
                {activeSection === "source-review" && <SourceReviewDesk />}
                {activeSection === "surah" && <SurahPractice />}
                {activeSection === "learning-goals" && <details className="v150-optional-goals"><summary>My other private learning goals</summary><DeenLearningGoals /></details>}
                {activeSection === "activities" && <DeenActivityHub />}
                {activeSection === "notebook" && <StudyNotebook bookmarks={bookmarks} key={authSession?.user.id ?? "guest"} accountId={authSession?.user.id ?? null} onRemove={handleRemoveNote} onToggleChecked={handleCheckNote} onClear={handleClearNotebook} onImport={handleImportNotebook} status={notebookStatus} />}
                {activeSection === "explore" && <><ExploreHighlights onNavigate={handleNavigate} onPrepareChat={handlePrepareStudentQuestion} /><FeatureDirectory onNavigate={handleNavigate} /><details className="v153-vision-disclosure"><summary>All 100 original-vision requirements and roadmap</summary><OriginalVisionLibrary onNavigate={handleNavigate} /><UnifiedProjectHistory /></details><Pathways
                  activePathway={activePathway}
                  onPathwayClick={handlePathwayClick}
                  onPromptClick={handlePromptClick}
                  onClosePanel={() => setActivePathway(null)}
                /></>}
                {activeSection === "visitor" && <VisitorGuide />}
                {activeSection === "scholar" && <ScholarQuestionPrep />}
                {activeSection === "about" && <About />}
              </>
            )}
          {isMainPage(activeSection) ? (
            <details className="v149-page-more">
              <summary><span>Want to go deeper?</span><strong>More guides and next steps <span aria-hidden="true">↓</span></strong></summary>
              <SevenPageDepth current={activeSection} onNavigate={handleNavigate} />
              <RelatedPages current={activeSection} onNavigate={handleNavigate} />
            </details>
          ) : (
            <>
              <SevenPageDepth current={activeSection} onNavigate={handleNavigate} />
              {activeSection !== "home" && <RelatedPages current={activeSection} onNavigate={handleNavigate} />}
            </>
          )}
            </Suspense>
            </PageLoadBoundary>
          </section>
        )}
        {/* Keep the private study workspace mounted during page navigation. */}
        <section className="v155-study-preserved" hidden={activeSection !== "learning-goals"} aria-label="Student Study Hub workspace">
          <StudentStudyHub key={authSession?.user.id ?? "guest"} onPrepareChat={handlePrepareStudentQuestion} onNavigate={handleNavigate} accountId={authSession?.user.id ?? null} isPageActive={activeSection === "learning-goals"} />
        </section>
        {/* Retain user-confirmed prayer setup when switching between existing tabs. */}
        <section className="v154-reminder-preserved" hidden={activeSection !== "home"}>
          <ManualSalahReminders key={authSession?.user.id ?? "guest"} />
        </section>
        <section
          id="tab-panel-account"
          className="full-page-tab"
          role="region"
          tabIndex={0}
          aria-label="My Account page"
          hidden={activeSection !== "account"}
        >
          <div className="full-page-heading">
            <p className="full-page-kicker">Zakaria AI / My space</p>
            <h1>My Account</h1>
            <p>Manage your optional account, privacy and saved conversations.</p>
          </div>
          <AccountPanel messages={messages} onLoadConversation={handleLoadConversation} onAgeCategoryChange={setAgeCategory} onAuthSessionChange={handleAuthSessionChange} />
          {authSession && <ReviewerWorkspace key={authSession.user.id} session={authSession} />}
        </section>
      </main>
      <Footer />
    </>
  );
}
