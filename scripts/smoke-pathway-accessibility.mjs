import fs from "node:fs";
import assert from "node:assert/strict";

const source = fs.readFileSync("src/components/Pathways.tsx", "utf8");
let passed = 0;
function check(name, condition) {
  assert.ok(condition, name);
  passed++;
  console.log(`PASS ${name}`);
}

check("pathway cards are explicit non-submit buttons", /<button[\\s\\S]*?type="button"[\\s\\S]*?className=\{\`pathway-card/.test(source));
check("expanded pathway exposes the associated details panel", /aria-expanded=\{activePathway === pathway.id\}[\\s\\S]*?aria-controls=\{activePathway === pathway.id \? "pathway-details-panel" : undefined\}/.test(source));
check("details panel has the stable controlled id", /id="pathway-details-panel" className="pathway-panel"/.test(source));
check("close action is an explicit button", /type="button"[\\s\\S]*?className="pathway-panel-close"/.test(source));
check("suggested prompt actions are explicit buttons", /key=\{prompt\}[\\s\\S]*?type="button"[\\s\\S]*?className="pathway-prompt"/.test(source));
check("pathway cards preserve their accessible labels", /aria-label=\{\`\$\{pathway.title\} — \$\{pathway.description\}\`\}/.test(source));
check("pathway prompt selection still invokes the existing callback", /onClick=\{\(\) => onPromptClick\(prompt\)\}/.test(source));

console.log(`Explore pathway accessibility smoke test passed: ${passed}/${passed} assertions.`);
