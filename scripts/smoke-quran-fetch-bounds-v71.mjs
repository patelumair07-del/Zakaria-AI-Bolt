import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readBoundedJsonResponse } from '../supabase/functions/_shared/bounded-json-response.ts';
let checks=0;
async function check(label,fn){await fn();checks++;console.log('PASS '+label)}
const edge=await readFile(new URL('../supabase/functions/zakaria-ai-chat/index.ts',import.meta.url),'utf8');
const start=edge.indexOf('async function lookupQuranVerse(');
const end=edge.indexOf('\nfunction ',start+15);
const segment=edge.slice(start,end>start?end:undefined);
await check('Quran lookup uses a fixed API base',()=>assert.match(segment,/const url = `\$\{QURAN_API_BASE\}/));
await check('Quran lookup disallows redirects',()=>assert.match(segment,/redirect: "error"/));
await check('Quran lookup sends no cookies',()=>assert.match(segment,/credentials: "omit"/));
await check('Quran lookup bypasses HTTP caching',()=>assert.match(segment,/cache: "no-store"/));
await check('Quran lookup enforces a 64KiB source limit',()=>assert.match(segment,/readBoundedJsonResponse\(response, 64 \* 1024, controller\.signal\)/));
await check('64KiB API source cap rejects oversize body',async()=>await assert.rejects(()=>readBoundedJsonResponse(new Response('a'.repeat(65_537)),64*1024),/size/));
await check('Quran API body JSON parses within the allowed cap',async()=>assert.deepEqual(await readBoundedJsonResponse(new Response('{"status":"OK"}'),64*1024),{status:'OK'}));
await check('Quran API invalid JSON does not return model data',async()=>await assert.rejects(()=>readBoundedJsonResponse(new Response('not JSON'),64*1024),SyntaxError));
console.log(`Quran fetch-limit checks: ${checks}/${checks} passed.`);
