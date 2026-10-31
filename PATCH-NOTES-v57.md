# Zakaria AI v57 — UK-date timetable safety

- Hide a previously loaded timetable immediately when its service date no longer matches the current date in Europe/London, including during the gap before the next periodic refresh.
- Retain the fail-closed unavailable view, with an explanation and manual retry when yesterday's timetable is hidden.
- Show service date and fetch time, and allow refresh even while valid times are on screen.
- Clarify labels for configured live endpoint versus previously validated local cache; avoid implying the source independently confirms mosque endorsement.
- Extend dependency-free timetable checks by four assertions to 16/16 (aggregate 5,943/5,943 across 47 suites).

## Remaining release blockers

Full semantic typechecking, Vitest, production build, live integration and real-browser QA have not been completed here. The required npm dependency entrypoints are absent. Mosque approval and independently confirmed live timetable provenance remain outstanding.
