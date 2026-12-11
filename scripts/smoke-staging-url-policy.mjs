import assert from 'node:assert/strict';
import { validateStagingUrl } from './check-staging-release.mjs';

const accepted = [
  'https://deploy-preview-123--zakariaai.netlify.app/',
  'https://feature-branch--zakariaai.netlify.app/',
];
const rejected = [
  'https://zakariaai.netlify.app/',
  'https://example.com/',
  'https://deploy-preview-123--attacker-site.netlify.app/',
  'https://deploy-preview-123--another-team.netlify.app/',
  'https://localhost/',
  'https://127.0.0.1/',
  'http://deploy-preview-123--zakariaai.netlify.app/',
  'https://deploy-preview-123--zakariaai.netlify.app/private',
  'https://user:pass@deploy-preview-123--zakariaai.netlify.app/',
  'https://deploy-preview-123--zakariaai.netlify.app/?token=x',
  'https://deploy-preview-123--zakariaai.netlify.app/#fragment',
];

for (const value of accepted) assert.equal(validateStagingUrl(value), new URL(value).origin, `expected accepted: ${value}`);
for (const value of rejected) assert.equal(validateStagingUrl(value), null, `expected rejected: ${value}`);

console.log(`PASS: ${accepted.length} approved Netlify deploy-host cases and ${rejected.length} rejected-host cases.`);
