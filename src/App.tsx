import { useCallback, useRef, useState, useEffect } from "react";
import { Header } from "./components/Header";
import { Link, useLocation } from "react-router-dom";
import { RC32TodayOverview } from "./components/RC32TodayOverview";
import { RC32RevisionPlanner } from "./components/RC32RevisionPlanner";
import { RC32ProgressDashboard } from "./components/RC32ProgressDashboard";
import { RC32FeatureRoadmap } from "./components/RC32FeatureRoadmap";
import "./styles/rc32-tools.css";
import { Hero } from "./components/Hero";
import { ChatSection } from "./components/ChatSection";
import { Pathways } from "./components/Pathways";
import { About } from "./components/About";
import { Footer } from "./components/Footer";
import { useZakariaChat } from "./features/chat/use-zakaria-chat";
import type { Pathway } from "./data/pathways";
import type { PathwayId } from "./data/pathways";

function BoltLanding() {
  const { hash } = useLocation();
  const [input, setInput] = useState("");
  const [activePathway, setActivePathway] = useState<PathwayId | null>(null);

  const { messages, isLoading, connectionStatus, sendMessage, retryLastMessage } = useZakariaChat();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (hash !== "#explore") return;
    const section = document.getElementById("explore");
    if (!section) return;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    section.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: "start" });
  }, [hash]);

  const handleSend = useCallback(() => {
    if (!input.trim()) return;
    sendMessage(input);
    setInput("");
  }, [input, sendMessage]);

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

  return (
    <>
      <Header />
      <main className="app-main">
        <Hero />
        <details className="rc32-shortcuts"><summary>Personal learning tools</summary><p><Link to="/today">Today overview</Link> · <Link to="/revision">Personal revision calendar</Link> · <Link to="/progress">IP / LPR progress</Link> · <Link to="/roadmap">New feature proposals</Link></p><p>These are three native tools plus a proposal browser. The original RC31 app and its 24 route IDs remain a separate preserved offline application; migration is not complete. Saved data does not automatically cross website origins.</p></details>
        <ChatSection
          connectionStatus={connectionStatus}
          messages={messages}
          isLoading={isLoading}
          input={input}
          onInputChange={setInput}
          onSend={handleSend}
          onRetry={retryLastMessage}
          onExampleClick={handleExampleClick}
          messagesEndRef={messagesEndRef}
        />
        <Pathways
          activePathway={activePathway}
          onPathwayClick={handlePathwayClick}
          onPromptClick={handlePromptClick}
          onClosePanel={() => setActivePathway(null)}
        />
        <About />
      </main>
      <Footer />
    </>
  );
}

/** Three URL-addressable native tools; no RC31 canonical route is yet replaced here. The original standalone RC31 and RC32 fallback remain external to this Bolt app. */
export default function App(){
 const {pathname}=useLocation();
 if(pathname==='/today')return <><Header/><main className="app-main"><RC32TodayOverview/></main><Footer/></>;
 if(pathname==='/revision')return <><Header/><main className="app-main"><RC32RevisionPlanner/></main><Footer/></>;
 if(pathname==='/progress')return <><Header/><main className="app-main"><RC32ProgressDashboard/></main><Footer/></>;
 if(pathname==='/roadmap')return <><Header/><main className="app-main"><RC32FeatureRoadmap/></main><Footer/></>;
 return <BoltLanding/>;
}
