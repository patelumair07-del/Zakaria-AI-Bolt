import { PathwayIcon } from "./icons";
import { pathways, type Pathway } from "../data/pathways";
import type { PathwayId } from "../data/pathways";

interface PathwaysProps {
  activePathway: PathwayId | null;
  onPathwayClick: (pathway: Pathway) => void;
  onPromptClick: (prompt: string) => void;
  onClosePanel: () => void;
}

export function Pathways({ activePathway, onPathwayClick, onPromptClick, onClosePanel }: PathwaysProps) {
  const activeData = activePathway ? pathways.find((p) => p.id === activePathway) : null;

  return (
    <section className="pathways-section" id="explore" aria-label="Community pathways">
      <h2 className="pathways-heading">Explore pathways</h2>
      <p className="pathways-sub">Tap a card to see example questions you can ask</p>

      <div className="pathways-grid" role="group" aria-label="Community pathways">
        {pathways.map((pathway) => (
          <button
            key={pathway.id}
            type="button"
            className={`pathway-card ${activePathway === pathway.id ? "active" : ""}`}
            onClick={() => onPathwayClick(pathway)}
            aria-expanded={activePathway === pathway.id}
            aria-controls={activePathway === pathway.id ? "pathway-details-panel" : undefined}
            aria-label={`${pathway.title} — ${pathway.description}`}
          >
            <div className="pathway-icon">
              <PathwayIcon name={pathway.icon} />
            </div>
            <div className="pathway-title">{pathway.title}</div>
            <div className="pathway-desc">{pathway.description}</div>
          </button>
        ))}
      </div>

      {activeData && (
        <div id="pathway-details-panel" className="pathway-panel" role="region" aria-label={`${activeData.title} details`}>
          <div className="pathway-panel-header">
            <h3 className="pathway-panel-title">{activeData.title}</h3>
            <button
              type="button"
              className="pathway-panel-close"
              onClick={onClosePanel}
              aria-label="Close panel"
            >
              ×
            </button>
          </div>
          <p className="pathway-panel-desc">{activeData.description}</p>
          <div className="pathway-prompts-label">Try asking:</div>
          {activeData.promptExamples.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="pathway-prompt"
              onClick={() => onPromptClick(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
