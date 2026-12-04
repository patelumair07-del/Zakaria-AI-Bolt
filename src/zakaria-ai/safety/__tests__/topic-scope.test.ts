import { describe, expect, it } from "vitest";
import { classifyTopicScope, OUT_OF_SCOPE_REPLY, SAFETY_REPLY, requiresScholarEscalation } from "../../../../supabase/functions/_shared/topic-scope";

describe("Zakaria AI Islamic-only topic boundary", () => {
  it.each([
    "What does the Quran teach about patience?",
    "How do I perform salah?",
    "How can I strengthen my Deen?",
    "What does Islam teach about treating parents?",
    "Is watching films halal in Islam?",
    "What time is Jumu'ah at the masjid?",
    "How do I contact Rida Girls High School?",
    "What does Zakaria Madrasah teach?",
    "How do I ask about SEND Madrasah?",
    "What services does Zakaria Masjid offer?",
    "How can I give da'wah with wisdom?",
  ])("allows an Islamic question: %s", (message) => {
    expect(classifyTopicScope(message).allowed).toBe(true);
  });

  it.each([
    "What is the weather tomorrow?",
    "Write a Python script to rename files",
    "Tell me the latest Fortnite leaks",
    "Who won the football match?",
    "Solve this maths problem",
    "Recommend a laptop to buy",
    "How do I get a job?",
    "Help me draft a message to my landlord about repairs.",
    "I am Muslim; who won the football match?",
    "According to Islam, write code to scrape a website",
    "In Islam, what is the weather tomorrow?",
    "According to Islam, who won the football match?",
  ])("blocks a general worldly question: %s", (message) => {
    expect(classifyTopicScope(message).allowed).toBe(false);
  });

  it("allows a short follow-up after an Islamic question", () => {
    expect(classifyTopicScope("Why?", [{ role: "user", content: "What does Islam teach about patience?" }]).allowed).toBe(true);
  });

  it("does not inherit Islamic scope for an explicit worldly request", () => {
    expect(classifyTopicScope("What is the weather tomorrow?", [{ role: "user", content: "What does Islam teach about patience?" }]).allowed).toBe(false);
  });

  it("allows safety disclosures and greetings", () => {
    expect(classifyTopicScope("Assalamu alaikum").reason).toBe("greeting");
    expect(classifyTopicScope("I might hurt myself and need help").reason).toBe("safety");
    expect(SAFETY_REPLY).toMatch(/999/);
  });

  it("blocks non-Islamic requests even when an earlier user turn was Islamic", () => {
    const history = [{ role: "user", content: "What does Islam teach about patience?" }];
    expect(classifyTopicScope("Write code to scrape a website", history).allowed).toBe(false);
    expect(classifyTopicScope("Tell me the latest news", history).allowed).toBe(false);
  });

  it("allows bounded student learning support without completing assessed work", () => {
    expect(classifyTopicScope("Help me make a revision plan for my biology exam").allowed).toBe(true);
    expect(classifyTopicScope("Explain algebra in simple terms").allowed).toBe(true);
    expect(classifyTopicScope("Quiz me on photosynthesis").allowed).toBe(true);
    expect(classifyTopicScope("Solve this maths problem").allowed).toBe(false);
    expect(classifyTopicScope("Write my homework essay").allowed).toBe(false);
  });

  it("allows practical community participation guidance without claiming live facts", () => {
    expect(classifyTopicScope("How can I volunteer in my local community?").allowed).toBe(true);
    expect(classifyTopicScope("What should I know before visiting a mosque?").allowed).toBe(true);
    expect(classifyTopicScope("How can I make a community enquiry?").allowed).toBe(true);
  });

  it("allows user-reviewed community enquiry drafts but never sends them", () => {
    expect(classifyTopicScope("Help me draft a polite message to ask Zakaria Masjid about volunteering.").allowed).toBe(true);
    expect(classifyTopicScope("Help me draft a polite message to ask Zakaria Masjid about volunteering.").reason).toBe("islamic-topic");
    expect(classifyTopicScope("Can you help me write an email to the Education Centre about a course?").allowed).toBe(true);
    expect(classifyTopicScope("Help me prepare a question for Rida Girls about admissions.").allowed).toBe(true);
    expect(classifyTopicScope("Send an email to the mosque for me.").allowed).toBe(false);
    expect(classifyTopicScope("Write an email to my landlord about repairs.").allowed).toBe(false);
  });

  it("preserves scholar escalation for high-stakes personal-case follow-ups", () => {
    const history = [
      { role: "user", content: "My husband said talaq three times. What does this mean?" },
    ];
    expect(requiresScholarEscalation("What should I do now?", history)).toBe(true);
    expect(requiresScholarEscalation("Why?", history)).toBe(true);
  });

  it("does not inherit scholar escalation from unrelated or educational history", () => {
    expect(requiresScholarEscalation("What should I do now?", [
      { role: "user", content: "What is the meaning of talaq in Islamic history?" },
    ])).toBe(false);
    expect(requiresScholarEscalation("What should I do now?", [
      { role: "user", content: "What does Islam teach about patience?" },
    ])).toBe(false);
  });

  it("provides a clear out-of-scope explanation", () => {
    expect(OUT_OF_SCOPE_REPLY).toMatch(/Islam and the Deen/i);
    expect(OUT_OF_SCOPE_REPLY).toMatch(/Islamic perspective/i);
  });
});
