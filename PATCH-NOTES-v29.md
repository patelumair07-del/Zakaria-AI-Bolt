# Zakaria AI v29 — review-driven demo improvements

## Website preview changes
- Added a keyboard focus trap to the local report dialog and returns focus to the triggering control when closed.
- Added a visible 550 ms “preparing a demo reply” indicator. This is a presentation delay only; replies remain hard-coded demo responses.
- Persisted the manual theme choice in localStorage and journey progress in sessionStorage, with guarded storage access.
- Added a partial Urdu toggle for the hero and chat welcome. It is explicitly not a complete translation and does not translate emergency guidance or all interface content.
- Added follow-up chips after demo answers, introductory glossary definitions, and a visible future school-of-thought limitation.
- Added “Copy report JSON” after creating a local report draft; it does not submit the report anywhere.
- Expanded crisis keyword routing for phrases such as “I want to die”, “killing myself”, “overdose”, and “abuse”; crisis text states the demo is unmonitored, includes UK resources, and tells users outside the UK to contact local services.
- Added the required code comment warning that keyword matching is not a real crisis classifier and that live deployment needs tested classification and human escalation.
- Added inline privacy / limitations link, under-18 reminder, hero limitations link, and a “what this project will not do” card.
- Added an answer status region and per-answer accessible label; reduced reliance on making the entire chat container a live region.
- Improved muted text contrast and added reduced-motion CSS.
- Added a toast timer cancellation to prevent old timers hiding newer messages.

## Boundaries and limitations
- This is still a static standalone demo, not the live React application. These interactions have not been ported into React.
- Urdu is partial and machine-unverified. It is not suitable for crisis communication or religious guidance until reviewed by fluent speakers.
- Crisis matching is a heuristic demo only and can miss disclosures or produce false positives.
- Report JSON is copied/downloaded locally only. No inbox, imam, reviewer, or backend is connected.
- Theme persistence stores a UI preference in the browser. Journey progress is tab-session-only.
- Demo answers remain hard-coded, unsourced, and not scholar-reviewed. Do not present this as ready for public pilot or religious advice.
