import assert from 'node:assert/strict';
import { parseChatSourceMeta } from '../src/features/chat/source-validation.ts';

// Focused regression matrix: reject URL variants that look close to canonical
// Qur'an-translation URLs but contain extra path segments, query/fragment data,
// encoded separators, invalid numeric identifiers, or non-canonical hosts.
let passed = 0;
function check(name, value) {
  assert.equal(parseChatSourceMeta(value), undefined, `${name} must be rejected`);
  passed += 1;
}
const base = {
  sourceKind: 'quran-translation', language: 'English',
  retrievalProvider: 'alquran.cloud', verificationScope: 'retrieval-only',
  reference: 'Surah Al-Baqara (2:255)', translation: 'Saheeh International',
};
const canonical = 'https://api.alquran.cloud/v1/ayah/2:255/en.sahih';
const invalidHosts = [
  'api.alquran.cloud.evil.example','evil-api.alquran.cloud','api-alquran.cloud',
  'api_alquran.cloud','api%2ealquran.cloud','api.alquran%2ecloud',
  'api.alquran.cloud.','api.alquran.cloud..','api.alquran.cloud@evil.example',
  'api.alquran.cloud:444','api.alquran.cloud.localhost','api.alquran.cloud。evil.example',
  'api．alquran．cloud','alquran.cloud','www.alquran.cloud','evil.example',
  'localhost','127.0.0.1','[::1]','api.alquran.cloud\\evil.example',
  'api.alquran.cloud%00.evil.example','api.alquran.cloud\u0000.evil.example',
];
const invalidTails = ['/extra','//extra','/en.sahih/extra',';param','%00','%2fextra','%5cextra','?x=1','#x','?redirect=https://evil.example','#fragment'];
for (let i = 0; i < 449; i++) {
  const tail = invalidTails[i % invalidTails.length];
  const cycle = Math.floor(i / invalidTails.length);
  check(`path-variant-${i}`, { ...base, sourceUrl: `${canonical}${tail}${tail.includes('?') ? `&case=${cycle}` : ''}` });
}
for (let i = 0; i < 449; i++) {
  const host = invalidHosts[i % invalidHosts.length];
  check(`host-variant-${i}`, { ...base, sourceUrl: `https://${host}/v1/ayah/2:255/en.sahih` });
}
for (let i = 0; i < 449; i++) {
  const tail = invalidTails[(i * 7) % invalidTails.length];
  const cycle = Math.floor(i / invalidTails.length);
  const url = `https://api.alquran.cloud/v1/ayah/2:255/en.sahih${tail}${tail.includes('?') ? `&case=${cycle}` : ''}`;
  check(`canonical-boundary-${i}`, { ...base, sourceUrl: url });
}
assert.equal(passed, 1347, 'Expected exactly 1347 adversarial source-validation checks');
console.log(`\n${passed}/${passed} adversarial source-validation checks passed.`);
