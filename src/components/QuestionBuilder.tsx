import { useState } from 'react';
const topics = [
  { id: 'quran', label: 'Qur’an', question: 'Please help me understand a Qur’an verse using its surah and ayah reference. Explain what needs checking in a reliable tafsir.' },
  { id: 'hadith', label: 'Hadith', question: 'How can I verify a hadith reference, grading and context before relying on it?' },
  { id: 'salah', label: 'Salah', question: 'Could you explain a basic salah learning topic and flag anything that requires a qualified scholar?' },
  { id: 'dua', label: 'Dua', question: 'How should I check the source and meaning of a dua before learning it?' },
] as const;
export function QuestionBuilder({ onUse }: { onUse: (text: string) => void }) {
  const [topic, setTopic] = useState<string>('quran');
  const question = topics.find(item => item.id === topic)?.question ?? topics[0].question;
  return <section className="v104-question-builder" aria-labelledby="v104-builder-title">
    <h3 id="v104-builder-title">Ask with sources in mind</h3>
    <p>Choose a starter. It fills the chat box; it does not send anything until you press Send.</p>
    <div className="v104-topic-grid" role="group" aria-label="Question type">{topics.map(item => <button type="button" key={item.id} className={topic === item.id ? 'v104-topic-active' : ''} aria-pressed={topic === item.id} onClick={() => setTopic(item.id)}>{item.label}</button>)}</div>
    <p className="v104-question-preview">{question}</p>
    <button type="button" className="page-outline-btn" onClick={() => onUse(question)}>Use this question ↗</button>
  </section>;
}
