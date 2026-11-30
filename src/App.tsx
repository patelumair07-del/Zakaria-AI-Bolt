import { lazy, Suspense, useCallback, useRef, useState, useEffect, type ReactNode } from "react";
import { Header } from "./components/Header";
import { Link, Navigate, useLocation } from "react-router-dom";
import { legacyDestination, NATIVE_PREVIEW_PATHS, destinationFor as destinationForHome } from "./features/rc32/route-registry";
import "./styles/rc32-tools.css";
import "./styles/rc104-purpose-gateway.css";
import { RC104PurposeGateway } from "./components/RC104PurposeGateway";
import { Hero } from "./components/Hero";
import { ChatSection } from "./components/ChatSection";
import { Pathways } from "./components/Pathways";
import { About } from "./components/About";
import { Footer } from "./components/Footer";
import { subscribeSession, stagingLiveAiAvailable } from "./features/rc35/stagingSession";
import { useZakariaChat } from "./features/chat/use-zakaria-chat";
import type { Pathway } from "./data/pathways";
import type { PathwayId } from "./data/pathways";
import {AI_RESPONSE_MODE_LABELS,type AiResponseMode} from "./features/chat/response-modes";

const RC32TodayOverview = lazy(() => import("./components/RC32TodayOverview").then(m => ({ default: m.RC32TodayOverview })));
const RC32RevisionPlanner = lazy(() => import("./components/RC32RevisionPlanner").then(m => ({ default: m.RC32RevisionPlanner })));
const RC101RecallDeckBuilder = lazy(() => import("./components/RC101RecallDeckBuilder").then(m => ({ default: m.RC101RecallDeckBuilder })));
const RC32ProgressDashboard = lazy(() => import("./components/RC32ProgressDashboard").then(m => ({ default: m.RC32ProgressDashboard })));
const RC103LearnerProgressDashboard = lazy(() => import("./components/RC103LearnerProgressDashboard").then(m => ({ default: m.RC103LearnerProgressDashboard })));
const RC32FeatureRoadmap = lazy(() => import("./components/RC32FeatureRoadmap").then(m => ({ default: m.RC32FeatureRoadmap })));
const HelpPrivacyCentre = lazy(() => import("./components/HelpPrivacyCentre").then(m => ({ default: m.HelpPrivacyCentre })));
const RC32NativeLearning = lazy(() => import("./components/RC32NativeLearning").then(m => ({ default: m.RC32NativeLearning })));
const RC32NativeDawah = lazy(() => import("./components/RC32NativeDawah").then(m => ({ default: m.RC32NativeDawah })));
const RC32EncryptedBackup = lazy(() => import("./components/RC32EncryptedBackup").then(m => ({ default: m.RC32EncryptedBackup })));
const RC31FallbackLauncher = lazy(() => import("./components/RC31FallbackLauncher").then(m => ({ default: m.RC31FallbackLauncher })));
const RC35PrayerTools = lazy(() => import("./components/RC35PrayerTools").then(m => ({ default: m.RC35PrayerTools })));
const RC38Community = lazy(() => import("./components/RC38Community").then(m => ({ default: m.RC38Community })));
const AllTools = lazy(() => import("./components/RC38Community").then(m => ({ default: m.AllTools })));
const RC37Learning = lazy(() => import("./components/RC37Learning").then(m => ({ default: m.RC37Learning })));
const RC36KnowledgeTools = lazy(() => import("./components/RC36KnowledgeTools").then(m => ({ default: m.RC36KnowledgeTools })));
const RC35Account = lazy(() => import("./components/RC35Account").then(m => ({ default: m.RC35Account })));

const RC37_ROUTES = ["daily-deen", "duas", "hadith-guide", "deen-tools", "journey", "start-here"] as const;
type LearningRoute = typeof RC37_ROUTES[number];
const RC38_ROUTES = ["updates", "visitor", "notebook", "how-it-works"] as const;
type CommunityRoute = typeof RC38_ROUTES[number];

function Deferred({ children, label = "Loading page…" }: { children: ReactNode; label?: string }) {
  return <Suspense fallback={<p className="rc32-preview-note" role="status" aria-live="polite">{label}</p>}>{children}</Suspense>;
}

function BoltLanding() {
  const { hash, pathname } = useLocation();
  const nativeHome=pathname==="/"||pathname==="/home";
  const [input, setInput] = useState("");
  const [activePathway, setActivePathway] = useState<PathwayId | null>(null);

  const { messages, isLoading, connectionStatus, includeConversationContext, conversationContextCount, conversationContextPreview, setIncludeConversationContext, sendMessage, stopResponse, retryLastMessage, clearChat } = useZakariaChat();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  useEffect(()=>subscribeSession(()=>{setInput("");setActivePathway(null)}),[]);

  useEffect(() => {
    if(messages.length)messagesEndRef.current?.scrollIntoView({ behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches?"instant":"smooth" });
  }, [messages]);

  useEffect(() => {
    const sectionId=hash==="#explore"||pathname==="/explore"?"explore":
      hash==="#chat"||pathname==="/ask"?"chat":
      hash==="#about"||pathname==="/about"?"about":null;
    if(!sectionId)return;
    const section=document.getElementById(sectionId);
    if(!section)return;
    const reduceMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches??false;
    const frame=requestAnimationFrame(()=>section.scrollIntoView({behavior:reduceMotion?"instant":"smooth",block:"start"}));
    return()=>cancelAnimationFrame(frame);
  }, [hash,pathname]);

  const handleSend = useCallback(() => {
    if (!input.trim()) return;
    sendMessage(input);
    setInput("");
  }, [input, sendMessage]);

  const handleLiveSend=useCallback((responseMode:AiResponseMode)=>{
    if(!input.trim()||isLoading||!stagingLiveAiAvailable())return;
    const contextNotice=includeConversationContext?" " + conversationContextCount + " earlier eligible message(s) from this chat will also be sent (maximum 8).":" No conversation history will be included.";
    if(!window.confirm("Send this question to the staging AI service using the "+AI_RESPONSE_MODE_LABELS[responseMode]+" style?"+contextNotice+" Do not send private information. A request may incur provider usage."))return;
    if(!stagingLiveAiAvailable())return;
    void sendMessage(input,"staging-live",undefined,responseMode);setInput("");
  },[input,isLoading,sendMessage,includeConversationContext,conversationContextCount]);

  const handleExampleClick = useCallback((prompt: string) => {
    sendMessage(prompt);
  }, [sendMessage]);

  const handlePathwayClick = useCallback((pathway: Pathway) => {
    setActivePathway((prev) => (prev === pathway.id ? null : pathway.id));
  }, []);

  const handlePromptClick = useCallback((prompt: string) => {
    sendMessage(prompt);
    setActivePathway(null);
  }, [sendMessage]);

  const chatSection = <ChatSection
    connectionStatus={connectionStatus}
    messages={messages}
    isLoading={isLoading}
    input={input}
    onInputChange={setInput}
    onSend={handleSend}
    onLiveSend={stagingLiveAiAvailable()?handleLiveSend:undefined}
    includeConversationContext={includeConversationContext}
    conversationContextCount={conversationContextCount}
    conversationContextPreview={conversationContextPreview}
    onConversationContextChange={setIncludeConversationContext}
    onRetry={retryLastMessage}
    onStop={stopResponse}
    onClear={()=>{clearChat();setInput("");}}
    onExampleClick={handleExampleClick}
    messagesEndRef={messagesEndRef}
  />;
  const pathwaysSection = <Pathways
    activePathway={activePathway}
    onPathwayClick={handlePathwayClick}
    onPromptClick={handlePromptClick}
    onClosePanel={() => setActivePathway(null)}
  />;
  const previewNote = <aside className="rc32-preview-note" role="note">This is a limited Bolt preview section, not a certified replacement for an original RC31 route. The standalone RC31 application retains all 24 historical destinations.</aside>;

  return (
    <>
      <Header />
      <main className="app-main" id="main-content" tabIndex={-1}>
        <Hero />
        {nativeHome ? <>
          <RC104PurposeGateway />
          <details
            className="rc104-home-extras"
            open={hash === "#chat" || hash === "#explore" || hash === "#about"}
          >
            <summary>Explore more: learning pathways, AI chat and project information</summary>
            {chatSection}
            {pathwaysSection}
            <About />
          </details>
        </> : pathname === "/ask" ? <>{previewNote}{chatSection}</> : pathname === "/explore" ? <>{previewNote}{pathwaysSection}</> : <>{previewNote}<About /></>}
      </main>
      <Footer />
    </>
  );
}

const PAGE_TITLES: Record<string, string> = {
 "/": "Home", "/home": "Home", "/ask": "Ask Zakaria AI", "/explore": "Explore learning pathways", "/about": "About",
 "/today": "Today overview", "/learning-goals": "Learning Goals", "/activities": "Dawah & Tabligh preparation",
 "/backup": "Encrypted backups", "/help": "Help & privacy", "/legacy-fallback": "Original route directory",
 "/revision": "Revision planner & practice", "/my-progress": "My learning progress", "/progress": "Development progress",
 "/roadmap": "Feature roadmap", "/salah": "Salah planning", "/jamaat": "Jamaat information", "/account": "Account",
 "/surah": "Surah study", "/quran-references": "Qur’an reference finder", "/scholar": "Prepare a scholar question",
 "/source-review": "Source review", "/daily-deen": "Daily Deen", "/duas": "Qur’anic duas",
 "/hadith-guide": "Hadith study guide", "/deen-tools": "Personal Deen tools", "/journey": "Learning journey",
 "/start-here": "Start here", "/updates": "Community updates", "/visitor": "Visitor information",
 "/notebook": "Personal notebook", "/how-it-works": "How it works", "/tools": "Learning tools",
};
 
/** Three URL-addressable native tools; no RC31 canonical route is yet replaced here. The original standalone RC31 and RC32 fallback remain external to this Bolt app. */
export default function App(){
 const {pathname,hash,search}=useLocation();
 useEffect(() => {
  const page = PAGE_TITLES[pathname] ?? (pathname === "/" ? "Home" : "Page not found");
  const params = new URLSearchParams(search);
  const course = params.get("course");
  const courseTitles: Record<string, string> = {
   hifz: "Hifz study plan", alim: "Alimiyyah study plan", sanatayn: "Sanatayn study plan",
   naazirah: "Naazirah & Tajweed study plan", arabic: "Arabic foundations study plan",
  };
  const resolvedPage = pathname === "/learning-goals" && course && courseTitles[course]
   ? courseTitles[course] : page;
  document.title = resolvedPage === "Home" ? "Zakaria AI — Dewsbury" : resolvedPage + " | Zakaria AI — Dewsbury";
 }, [pathname, hash, search]);
 const original=legacyDestination(pathname,hash);
 if(original&&NATIVE_PREVIEW_PATHS[original]&&pathname!==NATIVE_PREVIEW_PATHS[original]&&!(pathname==="/home"&&original==="home"))return <Navigate replace to={NATIVE_PREVIEW_PATHS[original]+search}/>;
 if(pathname==="/salah"||pathname==="/jamaat")return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading prayer tools…"><RC35PrayerTools jamaat={pathname==="/jamaat"}/></Deferred></main><Footer/></>;
 if(pathname==="/account")return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading account tools…"><RC35Account/></Deferred></main><Footer/></>;
 if(original&&hash.startsWith("#/tab/")&&(pathname==="/"||pathname==="/home"))return <Navigate replace to={destinationForHome(original)+search}/>;
 if(original&&!NATIVE_PREVIEW_PATHS[original])return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading preserved route…"><RC31FallbackLauncher targetRoute={original}/></Deferred></main><Footer/></>;
 if(pathname==="/surah"||pathname==="/quran-references"||pathname==="/scholar"||pathname==="/source-review")return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading knowledge tools…"><RC36KnowledgeTools key={pathname} route={pathname.slice(1) as "surah"|"quran-references"|"scholar"|"source-review"}/></Deferred></main><Footer/></>;
 if(RC37_ROUTES.some(route=>pathname==="/"+route))return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading learning tools…"><RC37Learning key={pathname} route={pathname.slice(1) as LearningRoute}/></Deferred></main><Footer/></>;
 if(RC38_ROUTES.some(route=>pathname==="/"+route))return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading community tools…"><RC38Community key={pathname} route={pathname.slice(1) as CommunityRoute}/></Deferred></main><Footer/></>;
 if(pathname==="/tools")return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading tools directory…"><AllTools/></Deferred></main><Footer/></>;
 if(pathname==='/today')return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading today overview…"><RC32TodayOverview/></Deferred></main><Footer/></>;
 if(pathname==='/learning-goals')return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading learning workspace…"><RC32NativeLearning/></Deferred></main><Footer/></>;
 if(pathname==='/activities')return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading Dawah tools…"><RC32NativeDawah/></Deferred></main><Footer/></>;
 if(pathname==='/backup')return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading encrypted backup tools…"><RC32EncryptedBackup/></Deferred></main><Footer/></>;
 if(pathname==='/help')return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading help and privacy…"><HelpPrivacyCentre/></Deferred></main><Footer/></>;
 if(pathname==='/legacy-fallback')return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading preserved route directory…"><RC31FallbackLauncher/></Deferred></main><Footer/></>;
 if(pathname==='/revision')return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading revision planner…"><RC32RevisionPlanner/></Deferred><Deferred label="Loading private recall deck…"><RC101RecallDeckBuilder/></Deferred></main><Footer/></>;
 if(pathname==='/my-progress')return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading personal learning progress…"><RC103LearnerProgressDashboard/></Deferred></main><Footer/></>;
 if(pathname==='/progress')return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading progress dashboard…"><RC32ProgressDashboard/></Deferred></main><Footer/></>;
 if(pathname==='/roadmap')return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><Deferred label="Loading feature roadmap…"><RC32FeatureRoadmap/></Deferred></main><Footer/></>;

 if(["/","/home","/ask","/explore","/about"].includes(pathname))return <BoltLanding/>;
 return <><Header/><main className="app-main" id="main-content" tabIndex={-1}><section className="rc32-tool"><h1>Page not found</h1><p>This address is not a recognised Zakaria AI destination.</p><Link to="/">Return Home</Link> · <Link to="/legacy-fallback">Original route directory</Link></section></main><Footer/></>;
}
