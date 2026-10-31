/** Basic hand-off hygiene scan; this is not a substitute for a professional secret scanner. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const excludedDirectories = new Set([".git", "node_modules", "dist", "coverage", ".next", "build"]);
const allowedEnvNames = new Set([".env.example"]);
const allowedSecretlessExample = (name) => name.endsWith(".example");
const findings = [];
const maxFileBytes = 5 * 1024 * 1024;

const secretPatterns = [
  { name: "Groq-style API key", regex: /\bgsk_[A-Za-z0-9]{20,}\b/g },
  { name: "OpenAI-style secret key", regex: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/g },
  { name: "GitHub personal access token", regex: /\b(?:ghp_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/g },
  { name: "AWS access key ID", regex: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: "Slack token", regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g },
  { name: "Google API key", regex: /\bAIza[0-9A-Za-z_-]{30,}\b/g },
  { name: "private key block", regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g },
  { name: "JWT-like token", regex: /\beyJ[A-Za-z0-9_-]{50,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\b/g },
];

function isRealEnvFile(name) {
  if (!name.startsWith(".env")) return false;
  if (allowedEnvNames.has(name) || allowedSecretlessExample(name)) return false;
  return name === ".env" || name.startsWith(".env.");
}

function visit(directory) {
  let entries;
  try {
    entries = fs.readdirSync(directory, { withFileTypes: true });
  } catch (error) {
    findings.push({ file: path.relative(root, directory), type: `could not read (${error.code ?? "error"})` });
    return;
  }

  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const fullPath = path.join(directory, entry.name);
    const relative = path.relative(root, fullPath).split(path.sep).join("/");
    if (entry.isDirectory()) {
      if (!excludedDirectories.has(entry.name)) visit(fullPath);
      continue;
    }
    if (!entry.isFile()) continue;

    if (isRealEnvFile(entry.name)) {
      findings.push({ file: relative, type: "local environment file must not be in a hand-off" });
      continue;
    }
    if (entry.name.endsWith(".zip") || entry.size > maxFileBytes) continue;

    let content;
    try { content = fs.readFileSync(fullPath, "utf8"); }
    catch { continue; }
    if (content.includes("\u0000")) continue;

    for (const pattern of secretPatterns) {
      pattern.regex.lastIndex = 0;
      if (pattern.regex.test(content)) findings.push({ file: relative, type: pattern.name });
    }
  }
}

visit(root);
if (findings.length > 0) {
  console.error(`Potential hand-off secret/file issue(s): ${findings.length}`);
  for (const item of findings) console.error(`- ${item.file}: ${item.type}`);
  console.error("Inspect findings manually. No secret values are printed by this script.");
  process.exitCode = 1;
} else {
  console.log("PASS: no disallowed .env files or recognised high-confidence key/token patterns found.");
  console.log("Limitation: this heuristic scan cannot prove the absence of every credential or personal datum.");
}
