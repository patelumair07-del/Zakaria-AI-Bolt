import assert from "node:assert/strict";
import { formatAssistantHonorifics } from "../src/features/chat/honorific-formatting.ts";

let passed = 0;
function check(name, actual, expected) {
  assert.equal(actual, expected, name);
  passed += 1;
  console.log(`PASS ${name}`);
}
check("adds honorific after Prophet Muhammad", formatAssistantHonorifics("Prophet Muhammad taught kindness."), "Prophet Muhammad (peace be upon him) taught kindness.");
check("adds SWT after Allah", formatAssistantHonorifics("Trust Allah."), "Trust Allah (SWT).");
check("preserves existing English honorifics", formatAssistantHonorifics("Allah (SWT) and Prophet Muhammad (SAW)."), "Allah (SWT) and Prophet Muhammad (SAW).");
check("preserves Arabic honorific glyph", formatAssistantHonorifics("Prophet Muhammad ﷺ."), "Prophet Muhammad ﷺ.");
check("is idempotent", formatAssistantHonorifics(formatAssistantHonorifics("Allah and Prophet Muhammad")), "Allah (SWT) and Prophet Muhammad (peace be upon him)");
check("does not alter inline code", formatAssistantHonorifics("Use `Allah` in this code example."), "Use `Allah` in this code example.");
check("does not alter fenced code", formatAssistantHonorifics("```txt\nAllah\n```\nAllah is mentioned."), "```txt\nAllah\n```\nAllah (SWT) is mentioned.");
check("does not alter markdown blockquotes", formatAssistantHonorifics("> Allah said\nAllah is merciful."), "> Allah said\nAllah (SWT) is merciful.");
check("does not alter straight quoted text", formatAssistantHonorifics('The source says "Allah is merciful"; trust Allah.'), 'The source says "Allah is merciful"; trust Allah (SWT).');
check("does not alter curly quoted text", formatAssistantHonorifics("The excerpt says “Prophet Muhammad spoke”; remember Allah."), "The excerpt says “Prophet Muhammad spoke”; remember Allah (SWT).");
check("leaves user text outside this helper's intended call path", formatAssistantHonorifics("Allah"), "Allah (SWT)");
check("handles empty content", formatAssistantHonorifics(""), "");
check("does not match Allah inside a longer word", formatAssistantHonorifics("Allahabad is a place."), "Allahabad is a place.");
check("does not duplicate parentheses honorific", formatAssistantHonorifics("Allah (ﷻ)"), "Allah (ﷻ)");
check("keeps source references and URLs", formatAssistantHonorifics("Source: https://example.org/Allah and Allah."), "Source: https://example.org/Allah and Allah (SWT).");
console.log(`\nPASS: ${passed}/15 honorific formatting assertions`);
