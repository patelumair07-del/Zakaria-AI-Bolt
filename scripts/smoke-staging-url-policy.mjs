import assert from 'node:assert/strict';
import { validateStagingUrl } from './check-staging-release.mjs';

const accepted = [
  'https://deploy-preview-123--zakariaai.netlify.app/',
  'https://feature-branch--zakariaai.netlify.app/',
  'https://DEPLOY-PREVIEW-123--ZAKARIAAI.NETLIFY.APP/',
  'https://deploy-preview-123--zakariaai.netlify.app',
];
const rejected = [
  'https://zakariaai.netlify.app/',
  'https://example.com/',
  'https://deploy-preview-123--attacker-site.netlify.app/',
  'https://deploy-preview-123--another-team.netlify.app/',
  'https://deploy-preview-123--zakariaai.netlify.app.attacker.example/',
  'https://deploy-preview-123--zakariaai.netlify.app.evil/',
  'https://deploy-preview-123--zakariaai.netlify.app./',
  'https://localhost/',
  'https://127.0.0.1/',
  'https://[::1]/',
  'http://deploy-preview-123--zakariaai.netlify.app/',
  'https://deploy-preview-123--zakariaai.netlify.app:8443/',
  'https://deploy-preview-123--zakariaai.netlify.app/private',
  'https://deploy-preview-123--zakariaai.netlify.app/%2fprivate',
  'https://user:pass@deploy-preview-123--zakariaai.netlify.app/',
  'https://deploy-preview-123--zakariaai.netlify.app/?token=x',
  'https://deploy-preview-123--zakariaai.netlify.app/#fragment',
  'https://deploy-preview-123--zakariaai.netlify.app/?',
  'https://deploy-preview-123--zakariaai.netlify.app/#',
  'https:\\\\deploy-preview-123--zakariaai.netlify.app\\',
  'https://deploy-preview-123--zakariaai.netlify.app/.',
  'https://deploy-preview-123--zakariaai.netlify.app/%2e',
  '',
  ' ',
  'not-a-url',
  'deploy-preview-123--zakariaai.netlify.app',
];

for (const value of accepted) assert.equal(validateStagingUrl(value), new URL(value).origin, `expected accepted: ${value}`);
for (const value of rejected) assert.equal(validateStagingUrl(value), null, `expected rejected: ${value}`);
for (const value of [null, undefined, 0, 123, {}, []]) {
  assert.equal(validateStagingUrl(value), null, `expected non-string input rejected: ${String(value)}`);
}

const assertionCount = accepted.length + rejected.length + 6;
console.log(`${assertionCount}/${assertionCount} staging URL policy assertions passed.`);
