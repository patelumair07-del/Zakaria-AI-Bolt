/**
 * v152 chat-first user workflow regression, offline source and pure contract
 * checks. The compiled React smoke separately verifies route DOM mounting.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isCurrentRequest } from "../src/features/chat/chat-helpers.ts";

const read=path=>readFileSync(new URL("../"+path, import.meta.url),"utf8");
const hook=read("src/features/chat/use-zakaria-chat.ts");
const view=read("src/components/ChatSection.tsx");
const app=read("src/App.tsx");
const css=read("src/styles/v152-chat-first.css");
const main=read("src/main.tsx");
const browser=read("scripts/smoke-built-browser.mjs");
const check=(label,fn)=>{fn();console.log("PASS v152: "+label);};
const checks=[];
function add(label,fn){checks.push({label,fn});}
add("request generation matcher rejects late results",()=>{
  assert.equal(isCurrentRequest(5,6),false);assert.equal(isCurrentRequest(7,7),true);
});
add("the chat hook has a public stop action",()=>assert.ok(hook.includes("const stopGenerating = useCallback(() => {")));
add("stop cannot operate without active request",()=>assert.ok(hook.includes("if (!inFlightRef.current) return;")));
add("stop invalidates generation BEFORE abort call",()=>{
  const code=hook.slice(hook.indexOf("const stopGenerating"),hook.indexOf("const retryLastMessage"));
  assert.ok(code.indexOf("requestGenerationRef.current += 1") < code.indexOf("activeAbortRef.current?.abort()"));
});
add("stop actually signals abort",()=>assert.ok(hook.includes("activeAbortRef.current?.abort();")));
add("stop discards active abort reference",()=>{
  const code=hook.slice(hook.indexOf("const stopGenerating"),hook.indexOf("const retryLastMessage"));
  assert.ok(code.includes("activeAbortRef.current = null;"));
});
add("stop resets in-flight lock",()=>{
  const code=hook.slice(hook.indexOf("const stopGenerating"),hook.indexOf("const retryLastMessage"));
  assert.ok(code.includes("inFlightRef.current = false;"));
});
add("stop resets loading state",()=>{
  const code=hook.slice(hook.indexOf("const stopGenerating"),hook.indexOf("const retryLastMessage"));
  assert.ok(code.includes("setIsLoading(false);"));
});
add("stop replaces loading message with retryable interruption",()=>{
  const code=hook.slice(hook.indexOf("const stopGenerating"),hook.indexOf("const retryLastMessage"));
  assert.ok(code.includes('createErrorMessage("Response stopped. You can retry this question.")'));
});
add("stop does not discard last question needed for retry",()=>{
  const code=hook.slice(hook.indexOf("const stopGenerating"),hook.indexOf("const retryLastMessage"));
  assert.ok(!code.includes("lastMessageRef.current ="));
});
add("stop is returned from the chat hook",()=>assert.ok(hook.includes("clearChat, stopGenerating, retryLastMessage")));
add("App binds stop to UI rather than clearing the conversation",()=>assert.ok(app.includes("onStop={stopGenerating}")));
add("stop button only shows during an active response",()=>assert.ok(view.includes("{isLoading && (") && view.includes('className="v152-chat-stop"')));
add("stop button has proper accessible name and type",()=>assert.ok(view.includes('type="button" onClick={onStop}') && view.includes('aria-label="Stop response"')));
add("stop button does not share send handler",()=>assert.ok(view.includes('onClick={onStop}') && view.includes('onClick={handleSafeSend}')));
add("the original privacy preflight is preserved",()=>assert.ok(view.includes("checkChatPrivacy(input)") && view.includes("Privacy check before sending")));
add("keyboard Enter-to-send and Shift Enter handling are preserved",()=>assert.ok(view.includes('e.key === "Enter" && !e.shiftKey')));
add("the example prompt handler no longer calls live provider",()=>{
  const region=app.slice(app.indexOf("const handleExampleClick"),app.indexOf("const handlePathwayClick"));
  assert.ok(region.includes("setInput(prompt);"));
  assert.ok(!region.includes("sendMessage(") && !region.includes("fetch("));
});
add("example suggestions do not send without review",()=>assert.ok(view.includes("onClick={() => onExampleClick(prompt)}") && view.includes("Pick a question to edit")));
add("example suggestions are displayed only on an empty conversation",()=>assert.ok(view.includes('messages.length === 0 && <div className="chat-examples"')));
add("conversation transcript renders ABOVE the composer",()=>{
  assert.ok(view.indexOf('className="chat-messages"') < view.indexOf('id="v152-chat-compose"'));
});
add("transcript retains live status for assistive technology",()=>assert.ok(view.includes('role="log" aria-live="polite"')));
add("all message source, reporting and safety actions remain untouched",()=>{
  assert.ok(view.includes("parseChatSourceMeta(message.source)") && view.includes("onSubmitReviewProposal"));
});
add("privacy summary is visible without opening the disclosure",()=>assert.ok(view.includes("Privacy: only send what you choose.")));
add("the full existing privacy warning remains accessible",()=>assert.ok(view.includes("privacy checks are incomplete") || view.includes("these checks are incomplete")));
add("history sharing opt-in remains voluntary and disabled by default in App",()=>{
  assert.ok(app.includes("useState(false)") && view.includes("onIncludeChatHistoryChange(event.target.checked)"));
});
add("the answer style and context state are visible in expandable summary",()=>{
  assert.ok(view.includes("getLocalizedAnswerMode(language, answerMode).label") && view.includes("Previous context:"));
});
add("the visible loading message accurately describes progress, not reasoning",()=>assert.ok(view.includes("Preparing a response. You can stop it at any time.")));
add("the responsive bottom composer is keyboard focusable",()=>{
  assert.ok(css.includes("position: sticky") && css.includes(".v152-chat-stop:focus-visible") && css.includes("@media (max-width: 540px)"));
});
add("reduced motion preferences still work",()=>assert.ok(css.includes("@media (prefers-reduced-motion: reduce)")));
add("dark and light colours use existing theme tokens",()=>assert.ok(css.includes("var(--white)") && css.includes("var(--ink-muted)") && css.includes("var(--green-800)")));
add("new CSS imports after student hub CSS",()=>assert.ok(main.indexOf("v152-chat-first.css") > main.indexOf("v151-study-sessions.css")));
add("browser smoke verifies actual compiled bottom composer",()=>assert.ok(browser.includes("v152-chat-compose")));
add("browser smoke checks draft-only suggested questions disclosure",()=>assert.ok(browser.includes("Pick a question to edit")));
add("existing student chat handoff continues to reset consent",()=>{
  const part=app.slice(app.indexOf("const handlePrepareStudentQuestion"),app.indexOf("const handlePromptClick"));
  assert.ok(part.includes("setIncludeChatHistory(false)"));
});
for(const x of checks)check(x.label,x.fn);
console.log("v152 chat UX checks: "+checks.length+"/"+checks.length+" passed (offline code contracts only).");
