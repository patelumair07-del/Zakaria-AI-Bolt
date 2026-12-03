/**
 * v151 deterministic self-review + chat usability regression checks.
 * No paid model calls, remote websites, audio scoring or database traffic.
 * Compiled React and full browser checks run separately in Actions.
 */
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {STUDENT_TRACKS, getSelfReviewCards, nextSelfReviewIndex} from "../src/features/student/study-hub.ts";
import { isChatAudienceOverride, resolveChatAudienceCategory } from "../src/features/chat/audience-preference.ts";
import {verifySimplerChatDom, verifyStudentStudyDom} from "./smoke-built-browser.mjs";

const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const ui=read("src/components/StudentStudyHub.tsx");
const chat=read("src/components/ChatSection.tsx");
const hook=read("src/features/chat/use-zakaria-chat.ts");
const app=read("src/App.tsx");
const style=read("src/styles/v151-chat-review.css");
const main=read("src/main.tsx");
const browser=read("scripts/smoke-built-browser.mjs");
const tests=[];
const test=(title,fn)=>tests.push({title,fn});

test("all four original study courses remain",()=>assert.deepEqual(STUDENT_TRACKS.map(t=>t.id),["hifz","alim","sanatayn","foundations"]));
test("each track now has five deterministic review cards",()=>{for(const t of STUDENT_TRACKS)assert.equal(getSelfReviewCards(t.id).length,5)});
test("each original learning flashcard is still the first card",()=>{for(const t of STUDENT_TRACKS)assert.equal(getSelfReviewCards(t.id)[0],t.flashcard)});
test("all review cards have useful readable study guidance",()=>{for(const t of STUDENT_TRACKS)for(const c of getSelfReviewCards(t.id)){assert.ok(c.front.length>30);assert.ok(c.back.length>80)}});
test("each course deck has unique questions",()=>{for(const t of STUDENT_TRACKS){const items=getSelfReviewCards(t.id);assert.equal(new Set(items.map(c=>c.front)).size,5)}});
test("first unseen card advances one after current",()=>assert.equal(nextSelfReviewIndex([null,null,null],0),1));
test("unseen card wraps around after last",()=>assert.equal(nextSelfReviewIndex([null,null,null],2),0));
test("unseen card is selected before flagged revision",()=>assert.equal(nextSelfReviewIndex(["again",null,"comfortable"],2),1));
test("review revisits need-practice after all unseen",()=>assert.equal(nextSelfReviewIndex(["comfortable","again","comfortable"],0),1));
test("only current need-practice card can repeat",()=>assert.equal(nextSelfReviewIndex(["again","comfortable","comfortable"],0),0));
test("all comfortable returns completed sentinel",()=>assert.equal(nextSelfReviewIndex(["comfortable","comfortable","comfortable"],1),-1));
test("empty review array fails safely",()=>assert.equal(nextSelfReviewIndex([],0),-1));
test("out of range review index fails safely",()=>{assert.equal(nextSelfReviewIndex([null,null,null],-1),-1);assert.equal(nextSelfReviewIndex([null,null,null],3),-1)});
test("non-integer review index fails safely",()=>assert.equal(nextSelfReviewIndex([null,null,null],Number.NaN),-1));
test("student UI uses new local review deck",()=>assert.match(ui,/const reviewDeck = getSelfReviewCards\(track\)/));
test("student UI tracks confidence independently per course in session only",()=>{assert.match(ui,/cardDecisions:\(ReviewDecision\|null\)\[\]/);assert.match(ui,/const \[courses,setCourses\]=useState/);});
test("student UI never submits subjective grades to server",()=>assert.doesNotMatch(ui,/fetch\(|navigator\.mediaDevices|localStorage|saveGrade|scoreUpload/));
test("teacher-led framing and no recitation certification remain",()=>{assert.match(ui,/Teacher first, AI second/);assert.match(ui,/certify Hifz/);});
test("user must reveal guidance before marking confidence",()=>{assert.match(ui,/\{flashcardVisible && \(/);assert.match(ui,/markCard\("again"\)/);assert.match(ui,/markCard\("comfortable"\)/)});
test("study completion only after all cards feel comfortable",()=>assert.match(ui,/if \(next === -1\) setReviewFinished\(true\)/));
test("reselecting active study course preserves session data",()=>{
  const change=ui.slice(ui.indexOf("const changeTrack="),ui.indexOf("const markCard ="));
  assert.match(change,/if\(next===track\)return;/);
  assert.match(change,/setTrack\(next\)/);
  assert.doesNotMatch(change,/setCourses\(|setCompleted\(|setReference\(/);
});
test("changing courses preserves independently stored review decisions",()=>{
  assert.match(ui,/const \[courses,setCourses\]=useState/);
  assert.match(ui,/cardDecisions:getSelfReviewCards\(track\)\.map\(\(\)=>null\)/);
  assert.match(ui,/const \{completed,journeyCompleted,reference,hifzPortions,flashcardVisible,cardIndex,cardDecisions,reviewFinished\}=courses\[track\]/);
});
test("clear this session resets Hifz reminders and the review",()=>{assert.match(ui,/setReference\(""\)/);assert.match(ui,/updateCourse\("hifzPortions",\{sabaq:"",sabqi:"",manzil:""\}\)/);assert.match(ui,/restartReview\(\)/);});
test("student questions are still prepared, never auto-submitted",()=>{assert.match(ui,/onPrepareChat\(question\)/);assert.doesNotMatch(ui,/sendMessage\(/)});
test("chat Stop action connected through App",()=>{assert.match(app,/stopResponse, clearChat/);assert.match(app,/onStop=\{stopResponse\}/)});
test("stop invalidates async request before response append",()=>{const p=hook.slice(hook.indexOf("const stopResponse ="),hook.indexOf("const clearChat ="));assert.match(p,/requestGenerationRef\.current \+= 1/);assert.match(p,/activeAbortRef\.current\?\.abort\(\)/);assert.match(p,/setIsLoading\(false\)/)});
test("stop does not erase existing conversation",()=>{const p=hook.slice(hook.indexOf("const stopResponse ="),hook.indexOf("const clearChat ="));assert.doesNotMatch(p,/setMessages\(\[\]\)|clearChat\(/);assert.match(p,/previous\.filter\(message => message\.status !== "loading"\)/)});
test("stop adds honest retriable error instead of invented provider answer",()=>assert.match(hook,/createErrorMessage\("Response stopped\. Your question remains above/));
test("original stale response guard is still active",()=>assert.match(hook,/isCurrentRequest\(generation, requestGenerationRef\.current\)/));
test("chat has a working, loading-only stop button",()=>{assert.match(chat,/\{isLoading && \(/);assert.match(chat,/onClick=\{onStop\}>Stop response/);});
test("chat composer comes after the visible conversation",()=>assert.ok(chat.indexOf('className="v151-conversation"')<chat.indexOf('id="chat-input"')));
test("chat advanced controls are collapsible by default",()=>assert.match(chat,/<details className="v151-chat-settings">/));
test("chat still has default-off optional conversation history",()=>{assert.match(chat,/checked=\{includeChatHistory\}/);assert.match(chat,/Off by default/);});
test("chat audience defaults to the account category unless explicitly overridden",()=>{assert.equal(resolveChatAudienceCategory("teens",null),"teens");assert.equal(resolveChatAudienceCategory("teens","adults"),"adults");});
test("general chat audience explicitly disables profile age tailoring",()=>assert.equal(resolveChatAudienceCategory("elderly","general"),null));
test("chat audience selector accepts broad categories but never exact ages",()=>{for(const value of ["kids","teens","youth","adults","middle-aged","elderly","general",null])assert.equal(isChatAudienceOverride(value),true);for(const value of ["12","12 years old","unknown",13,undefined])assert.equal(isChatAudienceOverride(value),false);});
test("chat UI labels child audience as adult-supported and explains age privacy",()=>{assert.match(chat,/Children 5–12 — adult-supported explanation/);assert.match(chat,/presentation preference, not age verification/);assert.match(chat,/exact age is never sent/);});
test("chat audience choice is session-only and resets on account identity change",()=>{assert.match(app,/chatAudienceOverride/);assert.match(app,/resolveChatAudienceCategory\(ageCategory, chatAudienceOverride\)/);assert.match(app,/useEffect\(\(\) => \{ setChatAudienceOverride\(null\); \}, \[authSession\?\.user\.id\]\)/);});
test("chat request carries only the broad audience category",()=>{assert.match(hook,/audienceCategory: ageCategory/);assert.match(app,/useZakariaChat\(chatAudienceCategory/);});
test("Study together explains why follow-up prompts are hidden while context sharing is off",()=>{assert.match(chat,/answerMode === "study" && !includeChatHistory/);assert.match(chat,/earlier turns are not shared by default/);assert.match(style,/study-context-hint/);});
test("Study together follow-ups appear only for the latest live answer when context sharing is enabled",()=>{assert.match(chat,/isLatestAssistant && message\.status === "live" && answerMode === "study" && includeChatHistory/);assert.match(chat,/latestAssistantMessageId/);});
test("study follow-up actions prepare drafts and never auto-send",()=>{assert.match(chat,/onPrepareFollowUp\(\"Explain the previous answer/);assert.match(chat,/onPrepareFollowUp\(\"Give one simple/);assert.match(chat,/onPrepareFollowUp\(\"Ask me one question/);assert.ok(chat.includes("onPrepareFollowUp={onInputChange}"));assert.ok(!chat.includes("onPrepareFollowUp={sendMessage}"));});
test("study follow-up prompts disappear while a new answer is loading",()=>assert.match(chat,/message\.status === "live" && !isLoading && answerMode === "study"/));
test("study follow-up controls disclose that Send remains a separate user action",()=>{assert.match(chat,/it will not send until you press Send/);});
test("study follow-up controls have a labelled group and visible keyboard focus",()=>{assert.match(chat,/role=\"group\" aria-label=\"Study follow-up prompts\"/);assert.match(style,/study-followups-actions button:focus-visible/);});
test("the same explicit history-consent selector gates topic scope and provider context",()=>{const first=hook.match(/selectSharedChatHistory\(messages, false, includeHistory\)/g)||[];assert.equal(first.length,1);assert.match(hook,/selectSharedChatHistory\(messages, retrying, includeHistory\)/);});
test("live provider serialises only the sanitised history allowlist",()=>{const provider=read("src/zakaria-ai/provider/live.ts");assert.match(provider,/prepareChatHistoryForTransport\(request\.history \?\? \[\]\)/);assert.match(provider,/history: safeHistory/);assert.doesNotMatch(provider,/history: request\.history/);});
test("history consent resets when chat is cleared, a saved conversation is loaded, or account identity changes",()=>{assert.match(app,/setIncludeChatHistory\(false\)/);assert.match(app,/handleClearChat[\s\S]*?setIncludeChatHistory\(false\)/);assert.match(app,/handleLoadConversation[\s\S]*?setIncludeChatHistory\(false\)/);assert.match(app,/activeAccountIdRef\.current !== nextId[\s\S]*?setIncludeChatHistory\(false\)/);});
test("chat keeps all three answer presentation styles",()=>assert.match(chat,/DEEN_ANSWER_MODES\.map/));
test("chat keeps privacy gate before every send",()=>assert.match(chat,/checkChatPrivacy\(input\)/));
test("chat keeps source checks, notes and review reports",()=>{assert.match(chat,/parseChatSourceMeta/);assert.match(chat,/onSaveAnswer\(message\)/);assert.match(chat,/handleSubmitReviewProposal/);});
test("loading state has visible status text",()=>assert.match(chat,/Preparing your answer…/));
test("v151 styling loaded after v150 study styling",()=>assert.match(main,/v150-students\.css";\s*import "\.\/styles\/v151-chat-review\.css"/));
test("chat settings and stop keyboard focus are accessible",()=>{assert.match(style,/v151-chat-settings>summary:focus-visible/);assert.match(style,/v151-response-status button:focus-visible/);});
test("manual review controls fit phone screens",()=>assert.match(style,/\.v151-review-decisions\{flex-direction:column\}/));
test("dark theme remains supported",()=>assert.match(style,/data-zakaria-theme="forest"/));
test("actual built-browser suite checks student hub and Chat",()=>{assert.match(browser,/verifyStudentStudyDom\(student\.stdout\)/);assert.match(browser,/verifySimplerChatDom\(chat\.stdout\)/);});

const htmlChat='<html><main id="main-content"><section id="chat"><div class="v151-conversation">Conversation</div><textarea id="chat-input"></textarea><input id="chat-history-opt-in"/>Off by default.<details class="v151-chat-settings"><summary>Answer style, context &amp; privacy <span>Context sharing OFF</span></summary></details></section></main></html>';
test("valid simplified chat fixture accepted",()=>assert.equal(verifySimplerChatDom(htmlChat),true));
test("fixture with no conversation before composer rejected",()=>assert.equal(verifySimplerChatDom(htmlChat.replace('class="v151-conversation"','class="missing"')),false));
test("fixture missing chat settings rejected",()=>assert.equal(verifySimplerChatDom(htmlChat.replace('class="v151-chat-settings"','class="old-settings"')),false));
const htmlStudent='<html><main><section id="tab-panel-learning-goals"><h2 id="student-study-heading">Study with Zakaria AI</h2><div>Hifz Alim / Alimiyyah Sanatayn Qur\'an</div><p>Card 1 of 5</p><button>Reveal guidance</button><button>Explain step by step</button><button>Quiz me, one question at a time</button></section></main></html>';
test("valid student hub fixture accepted",()=>assert.equal(verifyStudentStudyDom(htmlStudent),true));
test("missing study route rejected",()=>assert.equal(verifyStudentStudyDom(htmlStudent.replace('tab-panel-learning-goals','tab-panel-other')),false));
let passed=0;for(const x of tests){x.fn();console.log("PASS v151 "+(++passed)+": "+x.title)}
console.log("v151 chat and active student review: "+passed+"/"+tests.length+" passed; local tests only.");
