/** Transpile every project TypeScript/TSX file to detect syntax-level diagnostics. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";

const require = createRequire(import.meta.url);
function loadTypeScript() {
  try { return require("typescript"); } catch { /* continue to global TypeScript if present */ }
  try {
    const command = process.platform === "win32" ? "where" : "which";
    const executable = execFileSync(command, ["tsc"], { encoding: "utf8" }).split(/\r?\n/)[0].trim();
    const realExecutable = fs.realpathSync(executable);
    const packageRoot = path.dirname(path.dirname(realExecutable));
    return require(path.join(packageRoot, "lib", "typescript.js"));
  } catch {
    console.error("TypeScript is unavailable. Run npm ci first, then npm run syntax:scan.");
    process.exit(2);
  }
}
const ts = loadTypeScript();

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceRoots = ["src", "supabase/functions"];
const files = [];
const ignored = new Set(["node_modules", "dist", "coverage", ".git"]);

function collect(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      if (!ignored.has(entry.name)) collect(full);
    } else if (entry.isFile() && /\.(?:ts|tsx)$/.test(entry.name) && !/\.d\.ts$/.test(entry.name)) {
      files.push(full);
    }
  }
}

for (const folder of sourceRoots) collect(path.join(root, folder));
let errors = 0;
for (const file of files) {
  const source = fs.readFileSync(file, "utf8");
  const output = ts.transpileModule(source, {
    fileName: file,
    reportDiagnostics: true,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
      jsx: ts.JsxEmit.ReactJSX,
      allowImportingTsExtensions: true,
    },
  });
  for (const diagnostic of output.diagnostics ?? []) {
    if (diagnostic.category !== ts.DiagnosticCategory.Error) continue;
    errors += 1;
    const location = diagnostic.file && diagnostic.start !== undefined
      ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start)
      : null;
    const suffix = location ? `:${location.line + 1}:${location.character + 1}` : "";
    console.error(`${path.relative(root, file)}${suffix}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, " ")}`);
  }
}

if (errors > 0) {
  console.error(`Syntax scan failed: ${errors} error(s) across ${files.length} TypeScript/TSX files.`);
  process.exitCode = 1;
} else {
  console.log(`PASS: ${files.length} TypeScript/TSX files transpiled with zero syntax diagnostics.`);
  console.log("This scan does not prove semantic types, module resolution, browser behaviour, or a successful production build.");
}
