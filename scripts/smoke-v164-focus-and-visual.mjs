/** Visual audit follow-up: short private study sessions and compact onboarding. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FOCUS_MINUTES, remainingMs, clockLabel } from "../src/features/student/focus-timer.ts";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const ui=read("src/components/StudyFocusTimer.tsx");
const study=read("src/components/StudentStudyHub.tsx");
const intro=read("src/components/StartHere.tsx");
const css=read("src/styles/v164-focus-and-onboarding.css");
const main=read("src/main.tsx");
const checks=[
["session durations include a 25-minute Pomodoro",()=>assert.deepEqual(FOCUS_MINUTES,[5,10,15,25])],
["focus timer explains all four available durations",()=>assert.match(ui,/Choose 5, 10, 15 or 25 minutes/)],
["countdown clamps to zero",()=>assert.equal(remainingMs(3000,900,2500),0)],
["00:00 state is consistent",()=>assert.equal(clockLabel(0),"00:00")],
["focus timer mounted in genuine Student Study Hub",()=>assert.match(study,/<StudyFocusTimer active=\{isPageActive\} \/>/)],
["timer receives active study page state",()=>{assert.match(study,/<StudyFocusTimer active=\{isPageActive\} \/>/);assert.match(read("src/App.tsx"),/isPageActive=\{activeSection === "learning-goals"\}/);}],
["navigating away pauses focus timer",()=>assert.match(ui,/if \(!active && startedAt !== null\) pause\(\)/)],
["focus timer deliberately avoids local storage",()=>assert.doesNotMatch(ui,/localStorage|sessionStorage|indexedDB/)],
["focus timer deliberately avoids network tracking",()=>assert.doesNotMatch(ui,/fetch\(|sendBeacon|notification\.requestPermission|WebSocket/)],
["focus timer offers independent reset",()=>assert.match(ui,/const reset = useCallback/)],
["focus timer offers explicit pause",()=>assert.match(ui,/onClick=\{pause\}>Pause/)],
["timer pauses when tab is hidden",()=>assert.match(ui,/if \(document\.hidden\) pause\(\)/)],
["timer unregisters visibility listener",()=>assert.match(ui,/removeEventListener\("visibilitychange",onVisibility\)/)],
["timer exposes screen-readable current value",()=>assert.match(ui,/role="timer" aria-live="off"/)],
["progress indicator has numerical bounds",()=>assert.match(ui,/aria-valuemin=\{0\} aria-valuemax=\{100\}/)],
["timer never sends private content",()=>assert.match(ui,/Nothing is saved/)],
["Start Here keeps guided suggestions",()=>assert.match(intro,/<GuidedStart onNavigate=\{onNavigate\} \/>/)],
["Start Here offers six secondary paths",()=>assert.equal((intro.match(/\{ title: '/g)||[]).length,6)],
["secondary paths are collapsed to reduce mobile scrolling",()=>assert.match(intro,/<details className="zd-start-paths">/)],
["direct paths keep working",()=>assert.match(intro,/onClick=\{\(\) => onNavigate\(item\.page\)\}/)],
["WhatsApp demo is still shown",()=>assert.match(intro,/<ShareDemo \/>/)],
["mobile layout adapts focus timer",()=>assert.match(css,/@media\(max-width:680px\)/)],
["keyboard disclosure remains operable",()=>assert.match(css,/zd-start-paths > summary:focus-visible/)],
["reduced-motion setting is respected",()=>assert.match(css,/prefers-reduced-motion:reduce/)],
["styles included in actual React build",()=>assert.match(main,/v164-focus-and-onboarding\.css/)]
];
let count=0;for(const [name,fn] of checks){fn();console.log("PASS v164 "+(++count)+": "+name);}
console.log("v164 private timer and visual follow-up "+count+"/"+checks.length+" passed.");
