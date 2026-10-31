/**
 * v94 pre-deployment configuration contract. Checks SOURCE and CI config only.
 * Passing here is not proof that a live host or database has these settings.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const file = (name) => readFileSync(new URL('../'+name,import.meta.url),'utf8');
// Supabase TOML permits comment-only lines between a function section and its key.
// Strip only full-line comments before testing the exact section/key pairing.
const config = file('supabase/config.toml').replace(/^[ \t]*#.*$/gm, '');
const chat = file('supabase/functions/zakaria-ai-chat/index.ts');
const headers = file('public/_headers');
const ci = file('.github/workflows/zakaria-ai-ci.yml');
const gitignore = file('.gitignore');
const pkg = JSON.parse(file('package.json'));
const lock = JSON.parse(file('package-lock.json'));
let checks = 0;
function gate(name, actual) { assert.ok(actual,`Release config gate failed: ${name}`);checks++; console.log(`PASS ${name}`); }
gate('account deletion requires verified JWT', /\[functions\.zakaria-account-delete\]\s*verify_jwt = true/.test(config));
gate('public chat intentionally does not claim JWT auth', /\[functions\.zakaria-ai-chat\]\s*verify_jwt = false/.test(config));
gate('public timetable intentionally does not claim JWT auth', /\[functions\.zakaria-timetable\]\s*verify_jwt = false/.test(config));
gate('chat rate-limit failure closes requests', chat.includes('if (rateLimitResult.unavailable)') && chat.includes('if (!rateLimitResult.allowed)') && chat.includes('503'));
gate('chat anonymous requests require a derived identifier', chat.includes('if (!clientId)') && chat.includes('hashClientIdentifier(rawClientId, supabaseServiceKey)'));
gate('chat responses disallow caching', chat.includes('"Cache-Control": "no-store, max-age=0"'));
gate('browser credential validation rejects private Supabase secrets', file('src/features/auth-client-security.ts').includes("key.startsWith('sb_secret_')"));
gate('server privacy check runs before optional classifier', chat.indexOf('if (findChatPrivacyFlags(message).length)') < chat.indexOf('if (!scope.allowed && needsSecondarySafeguardingCheck(message))'));
gate('same client/server detector is imported by browser provider', file('src/zakaria-ai/provider/live.ts').includes('from "../../../supabase/functions/_shared/chat-privacy-guard.ts"'));
gate('production headers deny framing and MIME sniffing', headers.includes("frame-ancestors 'none'") && headers.includes('X-Content-Type-Options: nosniff'));
gate('production HTML is no-store, hashed assets cache immutable', headers.includes('Cache-Control: no-store') && headers.includes('max-age=31536000, immutable'));
gate('real environment files excluded from source control', gitignore.includes('.env.*') && gitignore.includes('!.env.example'));
gate('locked npm dependency tree is present', lock.lockfileVersion===3 && lock.packages['']?.name===pkg.name);
gate('CI requires the actual production build', ci.includes('run: npm run build'));
gate('CI requires a real compiled React browser smoke', ci.includes('run: npm run smoke:browser'));
gate('CI requires live PostgreSQL migration/RLS test against disposable DB', ci.includes('run: bash scripts/test-postgres-migrations.sh'));
gate('CI requires build output auditing', ci.includes('run: npm run verify:dist'));
gate('CI supports separately invoked deployed HTTPS staging check', ci.includes('run: node scripts/check-staging-release.mjs'));
assert.equal(checks,18);
console.log(`v94 release configuration checks passed: ${checks}/${checks}`);
console.log('Scope: source/config integrity only. Production browser, DB, Groq, mosque verification and HTTPS staging are NOT verified.');
