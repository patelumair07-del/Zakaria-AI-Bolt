import { useCallback, useRef, useState, useEffect } from "react";
import { Header } from "./components/Header";
import { Link, useLocation } from "react-router-dom";
import { RC32TodayOverview } from "./components/RC32TodayOverview";
import { RC32RevisionPlanner } from "./components/RC32RevisionPlanner";
import "./styles/rc32-tools.css";
import { Hero } from "./components/Hero";
import { ChatSection } from "./components/ChatSection";
import { Pathways } from "./components/Pathways";
import { About } from "./components/About";
import { Footer } from "./components/Footer";
import { useZakariaChat } from "./features/chat/use-zakaria-chat";
import type { Pathway } from "./data/pathways";
import type { PathwayId } from "./data/pathways";

function LegacyLanding() {
  const [input, setInput] = useState("");
  const [activePathway, setActivePathway] = useState<PathwayId | null>(null);

  const { messages, isLoading, connectionStatus, sendMessage, retryLastMessage } = useZakariaChat();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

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
        <details className="rc32-shortcuts"><summary>Personal learning tools</summary><p><Link to="/today">Today overview</Link> · <Link to="/revision">Personal revision calendar</Link></p></details>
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

/** Native, URL-addressable tools; existing app and historical RC31 fallback remain unchanged. */
export default function App(){
 const {pathname}=useLocation();
 if(pathname==='/today')return <><Header/><main className="app-main"><RC32TodayOverview/></main><Footer/></>;
 if(pathname==='/revision')return <><Header/><main className="app-main"><RC32RevisionPlanner/></main><Footer/></>;
 return <LegacyLanding/>;
}
