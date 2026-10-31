/** Test-only: transpile source modules into a self-contained browser evaluation bundle. */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let ts;
try { ts = require('typescript'); }
catch {
  const tsc = fs.realpathSync(execFileSync('which',['tsc'],{encoding:'utf8'}).trim());
  ts = require(path.join(path.dirname(path.dirname(tsc)), 'lib/typescript.js'));
}
const modules = {
  surahs: 'src/zakaria-ai/quran/surahs.ts',
  reference: 'src/zakaria-ai/quran/reference-boundary.ts',
  review: 'src/features/source-review.ts',
  quiz: 'src/features/surah-practice.ts',
};
const compiled = Object.fromEntries(Object.entries(modules).map(([name,file]) => [name, ts.transpileModule(fs.readFileSync(file,'utf8'), {
  fileName: file,
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText]));
process.stdout.write(`(() => {
const raw = ${JSON.stringify(compiled)};
const loaded = {};
function load(name) {
 if (loaded[name]) return loaded[name].exports;
 const module = {exports:{}};
 loaded[name] = module;
 const resolve = (request) => {
  if (request.endsWith('surahs.ts')) return load('surahs');
  if (request.endsWith('reference-boundary.ts')) return load('reference');
  throw new Error('Unallowlisted browser fixture import: '+request);
 };
 new Function('module','exports','require',raw[name])(module,module.exports,resolve);
 return module.exports;
}
window.__zakariaV82 = { review: load('review'), quiz: load('quiz') };
})();`);
