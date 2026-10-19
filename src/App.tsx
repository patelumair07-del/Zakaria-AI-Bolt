import { useCallback, useRef, useState, useEffect } from "react";
import { Header, type NavSection } from "./components/Header";
import { Hero } from "./components/Hero";
import { ChatSection } from "./components/ChatSection";
import { Pathways } from "./components/Pathways";
import { About } from "./components/About";
import { Footer } from "./components/Footer";
import { useZakariaChat } from "./features/chat/use-zakaria-chat";
import type { Pathway } from "./data/pathways";
import type { PathwayId } from "./data/pathways";

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>("home");
  const [input, setInput] = useState("");
  const [activePathway, setActivePathway] = useState<PathwayId | null>(null);

  const { messages, isLoading, sendMessage, retryLastMessage } = useZakariaChat();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleNavigate = useCallback((section: NavSection) => {
    setActiveSection(section);
    const el = document.getElementById(section);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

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
      <Header active={activeSection} onNavigate={handleNavigate} />
      <main className="app-main">
        <Hero />
        <ChatSection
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
