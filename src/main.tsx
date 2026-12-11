import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/global.css";
import "./styles/v128-editorial.css";
import "./styles/v149-simple.css";
import "./styles/v150-students.css";
import "./styles/v158-study-backup.css";
import "./styles/v151-chat-review.css";
import "./styles/v153-original-vision.css";
import "./styles/v154-consolidation.css";
import "./styles/v161-share-demo.css";
import "./styles/v162-performance-accessibility.css";
import "./styles/v163-guided-start.css";
import "./styles/v164-focus-and-onboarding.css";
import "./styles/v165-community-pathways.css";
import "./styles/v166-family-learning-planner.css";
import "./styles/v167-visitor-preparation.css";
import "./styles/v167-learning-journeys.css";
import "./styles/v167-study-resources.css";
import "./styles/v168-topic-workbench.css";
import "./styles/v169-tabligh-learning.css";
import "./styles/v170-reviewer-workspace.css";
import "./styles/v172-active-recall.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
      // Offline support is an enhancement; registration failure must not break the app.
      console.warn("Zakaria AI offline shell registration failed.", error);
    });
  });
}
