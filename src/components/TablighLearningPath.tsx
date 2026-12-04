import { useState } from "react";
import { getTablighLearningFramework, type TablighFramework } from "../features/tabligh/learning-path";

const FRAMEWORK_OPTIONS: ReadonlyArray<{ id: TablighFramework; label: string; description: string }> = [
  { id: "six-points", label: "The Six Points", description: "A Tablighi teaching framework for personal Deen improvement." },
  { id: "five-amaals", label: "Five Masjid A'maals", description: "A commonly published organisational framework for mosque-based effort." },
];

export function TablighLearningPath({ onPrepareChat }: { onPrepareChat: (prompt: string) => void }) {
  const [framework, setFramework] = useState<TablighFramework>("six-points");
  const [activeIndex, setActiveIndex] = useState(0);
  const current = getTablighLearningFramework(framework);
  const active = current.topics[activeIndex];

  const changeFramework = (next: TablighFramework) => {
    setFramework(next);
    setActiveIndex(0);
  };

  return (
    <section className="v169-tabligh-path" aria-labelledby="v169-tabligh-title">
      <div className="v169-tabligh-heading">
        <p className="full-page-kicker">DA'WAH &amp; TABLIGH LEARNING</p>
        <h2 id="v169-tabligh-title">Explore the Tabligh frameworks</h2>
        <p>Work through source-linked summaries at your own pace. These are educational introductions, not a syllabus, fatwa or confirmation of local mosque arrangements.</p>
      </div>

      <div className="v169-tabligh-tabs" role="group" aria-label="Choose a Tabligh framework">
        {FRAMEWORK_OPTIONS.map(option => (
          <button key={option.id} type="button" aria-pressed={framework === option.id}
            className={framework === option.id ? "is-active" : ""}
            onClick={() => changeFramework(option.id)}>
            <strong>{option.label}</strong>
            <span>{option.description}</span>
          </button>
        ))}
      </div>

      {current.overview && (
        <details className="v169-tabligh-overview">
          <summary>Read the framework's scope and limitations</summary>
          <p>{current.overview.content}</p>
          {current.overview.sourceReference?.kind === "url" && (
            <a href={current.overview.sourceReference.url} target="_blank" rel="noopener noreferrer">
              Source: {current.overview.sourceTitle}
            </a>
          )}
          {current.overview.lastCheckedAt && <small>Source checked: {current.overview.lastCheckedAt}</small>}
        </details>
      )}

      {active ? (
        <article className="v169-tabligh-topic">
          <div className="v169-tabligh-topic-meta" aria-live="polite">
            <span>{FRAMEWORK_OPTIONS.find(option => option.id === framework)?.label}</span>
            <span>Topic {activeIndex + 1} of {current.topics.length}</span>
          </div>
          <h3>{active.title}</h3>
          <p>{active.content}</p>
          <div className="v169-tabligh-source">
            <strong>Source and provenance</strong>
            <span>{active.sourceTitle}</span>
            {active.sourceReference?.kind === "url" ? (
              <a href={active.sourceReference.url} target="_blank" rel="noopener noreferrer">Open original educational source ↗</a>
            ) : active.sourceReference?.kind === "text" ? (
              <span>{active.sourceReference.reference}</span>
            ) : null}
            {active.lastCheckedAt && <small>Source checked: {active.lastCheckedAt}</small>}
          </div>
          <button type="button" className="v169-tabligh-prepare" onClick={() => onPrepareChat(
            `Help me study "${active.title}" as a Tablighi learning topic. Use source-linked material where available, distinguish this movement framework from universal Islamic obligations, cite religious references accurately, and say clearly when you cannot verify something. Do not invent current Zakaria Masjid programmes or schedules.`
          )}>Prepare a study question in Ask Zakaria AI</button>
          <div className="v169-tabligh-controls">
            <button type="button" className="secondary" disabled={activeIndex === 0}
              onClick={() => setActiveIndex(index => Math.max(0, index - 1))}>Previous topic</button>
            <button type="button" disabled={activeIndex >= current.topics.length - 1}
              onClick={() => setActiveIndex(index => Math.min(current.topics.length - 1, index + 1))}>Next topic</button>
          </div>
        </article>
      ) : (
        <p role="status">This source-linked framework is unavailable until its records are present.</p>
      )}

      <p className="v169-tabligh-boundary">
        <strong>Important:</strong> The Six Points and Five Masjid A'maals are distinct Tablighi frameworks. They are not the Five Pillars of Islam, and organisational targets are not automatically universal religious obligations. These source records were checked for educational summarisation; that is not qualified scholarly review or Zakaria Masjid endorsement. Nothing here confirms that Zakaria Masjid currently runs a particular jamaat, gasht, ta'leem or mashwara schedule. Confirm local arrangements through authorised official channels.
      </p>
    </section>
  );
}
