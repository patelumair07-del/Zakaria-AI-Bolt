import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MAIN_PAGES } from '../src/features/navigation/main-pages.ts';
import {
  EMPTY_REFLECTION, REFLECTION_PROMPTS,
  updateReflectionDraft, updateReflectionPrompt,
  formatReflectionText, reflectionExportFilename,
} from '../src/features/daily-deen/reflection-draft.ts';

const app=fs.readFileSync('src/App.tsx','utf8');
const daily=fs.readFileSync('src/components/DailyDeen.tsx','utf8');
const component=fs.readFileSync('src/components/PrivateReflectionWorkspace.tsx','utf8');
const help=fs.readFileSync('src/components/HelpAndPrivacy.tsx','utf8');
const header=fs.readFileSync('src/components/Header.tsx','utf8');
const checks=[];
const add=(name,fn)=>checks.push({name,fn});
add('seven original main pages unchanged',()=>assert.deepEqual(MAIN_PAGES.map(page=>page.label),['Daily reflection','Your journey','Ask Zakaria AI','Explore','How it works','Community','Start here ↗']));
add('header uses exact seven primary pages',()=>assert.match(header,/const QUICK_LINKS = MAIN_PAGES/));
add('empty draft is blank',()=>assert.equal(EMPTY_REFLECTION.draft,''));
add('empty draft starts with prompt zero',()=>assert.equal(EMPTY_REFLECTION.prompt,0));
add('empty reflection state is frozen',()=>assert.ok(Object.isFrozen(EMPTY_REFLECTION)));
add('prompts count three',()=>assert.equal(REFLECTION_PROMPTS.length,3));
add('prompts are distinct',()=>assert.equal(new Set(REFLECTION_PROMPTS).size,3));
add('prompts point to source and qualified guidance',()=>assert.ok(REFLECTION_PROMPTS.some(x=>/source/i.test(x))&&REFLECTION_PROMPTS.some(x=>/scholar/i.test(x))));
add('draft mutation retains prompt',()=>assert.equal(updateReflectionDraft({prompt:2,draft:''},'test').prompt,2));
add('draft mutation sets text',()=>assert.equal(updateReflectionDraft(EMPTY_REFLECTION,'A reflection').draft,'A reflection'));
add('draft no automatic trimming',()=>assert.equal(updateReflectionDraft(EMPTY_REFLECTION,'  a  ').draft,'  a  '));
add('draft limits to 2000',()=>assert.equal(updateReflectionDraft(EMPTY_REFLECTION,'x'.repeat(4000)).draft.length,2000));
add('draft limit allows exactly 2000',()=>assert.equal(updateReflectionDraft(EMPTY_REFLECTION,'x'.repeat(2000)).draft.length,2000));
add('draft supports Urdu',()=>assert.match(updateReflectionDraft(EMPTY_REFLECTION,'الحمد لله').draft,/الحمد/));
add('draft supports emoji',()=>assert.match(updateReflectionDraft(EMPTY_REFLECTION,'🤲').draft,/🤲/));
add('prompt update retains text',()=>assert.equal(updateReflectionPrompt({prompt:0,draft:'a'},2).draft,'a'));
for(let i=0;i<3;i++) add(`prompt ${i} accepted`,()=>assert.equal(updateReflectionPrompt(EMPTY_REFLECTION,i).prompt,i));
for(const invalid of [-1,3,999,NaN,0.5,Infinity])add(`invalid prompt ${invalid} rejected`,()=>assert.strictEqual(updateReflectionPrompt(EMPTY_REFLECTION,invalid),EMPTY_REFLECTION));
add('export contains personal note disclaimer',()=>assert.match(formatReflectionText(EMPTY_REFLECTION),/Not a verified religious source/));
add('export includes selected prompt',()=>assert.match(formatReflectionText({prompt:2,draft:'hello'}),new RegExp(REFLECTION_PROMPTS[2].replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))));
add('export includes user text',()=>assert.match(formatReflectionText({prompt:0,draft:'my note'}),/my note/));
add('export limits long drafts',()=>assert.ok(formatReflectionText({prompt:0,draft:'x'.repeat(5000)}).length<2500));
add('export removes control characters',()=>assert.doesNotMatch(formatReflectionText({prompt:0,draft:'abc\u0000\u0007\u007f'}),/[\u0000\u0007\u007f]/));
add('export retains line breaks',()=>assert.match(formatReflectionText({prompt:0,draft:'one\ntwo'}),/one\ntwo/));
add('export falls back to safe prompt',()=>assert.match(formatReflectionText({prompt:-9,draft:'text'}),/Prompt: What lesson/));
add('filename only uses date not note content',()=>assert.equal(reflectionExportFilename(new Date('2026-10-29T12:00:00.000Z')),'zakaria-private-reflection-2026-10-29.txt'));
add('invalid date filename safe',()=>assert.equal(reflectionExportFilename(new Date('invalid')),'zakaria-private-reflection-undated.txt'));
add('reflection stored in App component state',()=>assert.match(app,/useState<ReflectionDraft>\(EMPTY_REFLECTION\)/));
add('reflection passed to Daily Deen',()=>assert.match(app,/reflection=\{reflectionDraft\} onReflectionChange=\{setReflectionDraft\}/));
add('daily page passes reflection through',()=>assert.match(daily,/<PrivateReflectionWorkspace reflection=\{reflection\} onReflectionChange=\{onReflectionChange\}/));
add('account changes reset reflection',()=>assert.match(app,/setReflectionDraft\(EMPTY_REFLECTION\);\s*\/\/ Do not render another browser account/));
add('reflection component no localStorage',()=>assert.doesNotMatch(component,/localStorage|sessionStorage|indexedDB|caches\.open/));
add('reflection component no fetch or send',()=>assert.doesNotMatch(component,/\bfetch\(|sendMessage\(|sendBeacon\(|XMLHttpRequest/));
add('reflection file has no API keys',()=>assert.doesNotMatch(component,/GROQ_API_KEY|SUPABASE_SERVICE_ROLE_KEY/));
add('copy is explicit button',()=>assert.match(component,/onClick=\{copy\}>Copy by choice/));
add('download is explicit button',()=>assert.match(component,/onClick=\{download\}>Download \.txt/));
add('clear is explicit button',()=>assert.match(component,/onClick=\{reset\}>Clear reflection/));
add('clear resets to empty state',()=>assert.match(component,/onReflectionChange\(EMPTY_REFLECTION\)/));
add('download creates text not HTML',()=>assert.match(component,/text\/plain;charset=utf-8/));
add('download filename computed safely',()=>assert.match(component,/reflectionExportFilename\(new Date\(\)\)/));
add('download revokes blob URL',()=>assert.match(component,/URL\.revokeObjectURL\(url\)/));
add('copy requires secure context',()=>assert.match(component,/window\.isSecureContext/));
add('export warns it is unencrypted',()=>assert.match(component,/NOT encrypted/));
add('reflection privacy is explained',()=>assert.match(component,/(?:Leaving|refreshing).*changing accounts clears the draft/));
add('help FAQ covers reflection lifespan',()=>assert.match(help,/What happens to my private reflections/));
add('help FAQ warns export unencrypted',()=>assert.match(help,/exported \.txt files are not encrypted/));
let passed=0;
for(const test of checks){try{test.fn();passed++;console.log('PASS '+test.name);}catch(err){console.error('FAIL '+test.name);throw err;}}
console.log(`\n${passed}/${checks.length} v105 reflection lifecycle, privacy and navigation checks passed.`);
