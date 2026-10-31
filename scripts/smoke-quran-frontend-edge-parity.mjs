/**
 * Catches drift between browser and Supabase Edge Qur'an verse-count metadata.
 * Dependency-free, deterministic. This does NOT verify translation or tafsir.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SURAHS } from '../src/zakaria-ai/quran/surahs.ts';

let checks = 0;
function eq(actual, expected, message) { assert.equal(actual, expected, message); checks++; }
function ok(condition, message) { assert.ok(condition, message); checks++; }

const edge = readFileSync(new URL('../supabase/functions/zakaria-ai-chat/index.ts', import.meta.url), 'utf8');
const sourceMatch = edge.match(/const SURAH_AYAH_COUNTS:\s*Record<number,\s*number>\s*=\s*\{([^}]*)\};/);
ok(Boolean(sourceMatch), 'edge verse-count declaration must remain identifiable');
const pairs = [...sourceMatch[1].matchAll(/\b(\d+)\s*:\s*(\d+)\s*(?:,|$)/g)];
const parsed = new Map();
for (const [, number, count] of pairs) {
  const key = Number(number);
  ok(!parsed.has(key), `edge surah ${number} must not have duplicate verse counts`);
  parsed.set(key, Number(count));
}
eq(parsed.size, 114, 'edge must represent all 114 surahs');
eq(SURAHS.length, 114, 'frontend must represent all 114 surahs');
for (let idx = 0; idx < 114; idx++) {
  const frontend = SURAHS[idx];
  eq(frontend.number, idx + 1, `surah order ${idx + 1}`);
  eq(parsed.get(frontend.number), frontend.numberOfAyahs, `frontend/edge verse count matches for ${idx + 1}`);
  ok(Number.isSafeInteger(frontend.numberOfAyahs) && frontend.numberOfAyahs > 0, `surah ${idx+1} has a valid upper bound`);
}
ok(/ayah\s*<=\s*max/.test(edge), 'edge must enforce upper boundary of surah');
ok(/ayah\s*<\s*1/.test(edge), 'edge must enforce minimum verse number');
ok(/redirect:\s*["']error["']/.test(edge), 'edge verse lookup rejects redirects');
console.log(`${checks}/${checks} frontend–Edge Qur'an verse-boundary parity checks passed.`);
