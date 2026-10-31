/**
 * Original-code regression of the gateway identifier boundary. No live
 * Supabase/Groq/network claim is made by this offline smoke test.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseClientIp, getClientIdentifier, hashClientIdentifier } from '../supabase/functions/_shared/client-identifier.ts';
import { extractClientIp } from '../src/zakaria-ai/rate-limit/logic.ts';

let count = 0;
function test(name, fn) { fn(); ++count; console.log(`PASS v136 ${count}: ${name}`); }
const req = headers => new Request('https://example.test/', { headers });
const mockHeaders = headers => ({get: name => headers[name] ?? null});
const good = ['203.0.113.4','0.0.0.0','255.255.255.255','2001:db8::1','::1','::ffff:192.0.2.1'];
const bad = ['unknown','example.com','192.0.2.1:443','256.0.0.1','999.1.1.1','192.168.001.1','1.2.3','1.2.3.4.5','-1.2.3.4','+1.2.3.4','1.2.3.4/24','[2001:db8::1]','2001:db8::1%eth0','2001:db8:::1','not-an-ip', 'x'.repeat(257)];
test('proxy header is untrusted by default even when it has valid IPv4', () => assert.equal(getClientIdentifier(req({'x-forwarded-for':good[0]})),null));
test('real-ip header is untrusted by default even when it has valid IPv6', () => assert.equal(getClientIdentifier(req({'x-real-ip':good[3]})),null));
test('frontend legacy helper also rejects untrusted proxy headers', () => assert.equal(extractClientIp(mockHeaders({'x-forwarded-for':good[0]})),null));
test('correctly configured gateway can accept ordinary IPv4', () => assert.equal(getClientIdentifier(req({'x-forwarded-for':good[0]}),true),good[0]));
test('forwarding chains are rejected even after explicit gateway trust', () => assert.equal(getClientIdentifier(req({'x-forwarded-for':'203.0.113.4, 10.0.0.1'}),true),null));
test('whitespace and commas cannot disguise forwarding chains', () => assert.equal(getClientIdentifier(req({'x-forwarded-for':' 203.0.113.4  , 10.0.0.1'}),true),null));
test('blank forwarded header must not fall back to real-ip', () => assert.equal(getClientIdentifier(req({'x-forwarded-for':' ','x-real-ip':'203.0.113.9'}),true),null));
test('missing headers cannot create a common unknown-user bucket', () => assert.equal(getClientIdentifier(req({}),true),null));
test('all common valid raw addresses parse with valid, normalized output', () => { for(const ip of good) assert.ok(parseClientIp(ip),ip); });
test('IPv6 normalization is deterministic', () => assert.equal(parseClientIp('2001:0DB8:0:0:0:0:0:1'),'2001:db8::1'));
test('IPv4 mapped IPv6 normalization is deterministic', () => assert.equal(parseClientIp('::ffff:192.0.2.1'),'::ffff:c000:201'));
test('rejects malformed and out-of-range IP inputs', () => {for(const s of bad) assert.equal(parseClientIp(s),null,s)});
test('rejects malformed forwarded header even if alternative real-ip exists', () => assert.equal(getClientIdentifier(req({'x-forwarded-for':'malicious','x-real-ip':'203.0.113.9'}),true),null));
test('rejects malformed real-ip fallback', () => assert.equal(getClientIdentifier(req({'x-real-ip':'203.0.113.8:443'}),true),null));
test('rejects arbitrarily long forwarded values', () => assert.equal(getClientIdentifier(req({'x-forwarded-for':'x'.repeat(257)}),true),null));
test('IPv6 works in both trusted gateway headers', () => { assert.equal(getClientIdentifier(req({'x-forwarded-for':'2001:DB8::1'}),true),'2001:db8::1');assert.equal(getClientIdentifier(req({'x-real-ip':'::1'}),true),'::1'); });
test('frontend legacy helper also refuses forwarding chains', () => assert.equal(extractClientIp(mockHeaders({'x-forwarded-for':'203.0.113.4, 10.0.0.1'}),true),null));
test('frontend legacy helper rejects malformed identifiers, even when trusted', () => {for(const s of bad)assert.equal(extractClientIp(mockHeaders({'x-forwarded-for':s}),true),null,s)});
test('frontend legacy helper refuses real-IP fallback after blank forwarded value', () => assert.equal(extractClientIp(mockHeaders({'x-forwarded-for':'  ','x-real-ip':'2001:db8::1'}),true),null));
test('server-side token is still a keyed digest, never raw address', () => {const src=readFileSync(fileURLToPath(new URL('../supabase/functions/zakaria-ai-chat/index.ts',import.meta.url)),'utf8');assert.match(src,/hashClientIdentifier\(rawClientId, supabaseServiceKey\)/);assert.match(src,/if \(!clientId\)/);});
test('Vitest fixtures require explicit trust for positive extraction', () => {const src=readFileSync(fileURLToPath(new URL('../src/zakaria-ai/rate-limit/__tests__/client-identifier.test.ts',import.meta.url)),'utf8'); assert.ok(src.includes('getClientIdentifier(request, true)'));assert.ok(src.includes('getClientIdentifier(request)).toBeNull()'));});
test('rate-limit helper Vitest fixtures include untrusted-header coverage', () => {const src=readFileSync(fileURLToPath(new URL('../src/zakaria-ai/rate-limit/__tests__/logic.test.ts',import.meta.url)),'utf8');assert.ok(src.includes('forwarded address trust is explicit'));assert.ok(src.includes('extractClientIp(headers, true)'));});
console.log(`v136 proxy identifier regression: ${count}/${count} passed. Gateway-overwrite security still requires live staging verification.`);
