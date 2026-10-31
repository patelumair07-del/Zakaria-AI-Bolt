import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isPublicSupabaseKey, validateSupabaseBrowserConfig } from '../src/features/auth-client-security.ts';
let n=0;
function check(name, fn) {fn();++n;console.log('PASS '+name);}
function jwt(role) { const encode = x => btoa(JSON.stringify(x)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_'); return [encode({alg:'HS256',typ:'JWT'}),encode({role}),encode({x:1})].join('.'); }
const anon = jwt('anon');
const publishable = 'sb_publishable_verifiedplaceholder123';
check('accepts legacy anon-role JWT',()=>assert.equal(isPublicSupabaseKey(anon),true));
check('accepts new public publishable-key prefix',()=>assert.equal(isPublicSupabaseKey(publishable),true));
check('rejects service-role JWT',()=>assert.equal(isPublicSupabaseKey(jwt('service_role')),false));
check('rejects authenticated-user JWT',()=>assert.equal(isPublicSupabaseKey(jwt('authenticated')),false));
check('rejects secret key prefix',()=>assert.equal(isPublicSupabaseKey('sb_secret_verysecret1'),false));
check('rejects empty key',()=>assert.equal(isPublicSupabaseKey(''),false));
check('rejects nonstring key',()=>assert.equal(isPublicSupabaseKey({role:'anon'}),false));
check('rejects whitespace-padded key',()=>assert.equal(isPublicSupabaseKey(' '+anon),false));
check('rejects oversized key',()=>assert.equal(isPublicSupabaseKey('x'.repeat(4097)),false));
check('rejects empty payload JWT',()=>assert.equal(isPublicSupabaseKey('x..y'),false));
check('rejects invalid JSON payload',()=>assert.equal(isPublicSupabaseKey('x.YQ.y'),false));
check('rejects unknown opaque credentials',()=>assert.equal(isPublicSupabaseKey('123456'),false));
check('accepts HTTPS origin and canonicalizes trailing slash',()=>assert.equal(validateSupabaseBrowserConfig('https://sample.supabase.co/',anon,false).url,'https://sample.supabase.co'));
check('accepts HTTPS Supabase public key',()=>assert.equal(validateSupabaseBrowserConfig('https://sample.supabase.co',publishable,false).key,publishable));
check('accepts loopback HTTP only during development',()=>assert.equal(validateSupabaseBrowserConfig('http://localhost:54321',anon,true).url,'http://localhost:54321'));
check('accepts IPv4 loopback development port',()=>assert.equal(validateSupabaseBrowserConfig('http://127.0.0.1:54321',anon,true).url,'http://127.0.0.1:54321'));
for (const [name,url,dev] of [
 ['production plaintext HTTP','http://sample.supabase.co',false],
 ['production localhost HTTP','http://localhost:54321',false],
 ['remote plaintext HTTP in development','http://sample.supabase.co',true],
 ['embedded username/password','https://user:password@sample.supabase.co',false],
 ['search query','https://sample.supabase.co/?token=x',false],
 ['fragment','https://sample.supabase.co/#token',false],
 ['subpath','https://sample.supabase.co/v1',false],
 ['leading whitespace',' https://sample.supabase.co',false],
 ['trailing whitespace','https://sample.supabase.co ',false],
 ['remote non-standard HTTPS port','https://sample.supabase.co:444',false],
 ['javascript scheme','javascript:alert(1)',false],
 ['data scheme','data:text/html,hello',false],
 ['protocol-relative URL','//sample.supabase.co',false],
]) check('rejects '+name,()=>assert.throws(()=>validateSupabaseBrowserConfig(url,anon,dev),/not safely configured/));
check('rejects service role as public frontend key',()=>assert.throws(()=>validateSupabaseBrowserConfig('https://sample.supabase.co',jwt('service_role'),false),/not safely configured/));
check('rejects opaque secret key as frontend key',()=>assert.throws(()=>validateSupabaseBrowserConfig('https://sample.supabase.co','sb_secret_12345',false),/not safely configured/));
check('rejects missing endpoint',()=>assert.throws(()=>validateSupabaseBrowserConfig(null,anon,false),/not safely configured/));
const api=await readFile(new URL('../src/features/account-api.ts',import.meta.url),'utf8');
check('frontend account service uses validated base URL',()=>assert.match(api,/return validateSupabaseBrowserConfig\(/));
check('account requests refuse third-party redirects',()=>assert.match(api,/redirect: "error"/));
check('account requests never transmit browser cookies',()=>assert.match(api,/credentials: "omit"/));
check('account requests disable browser caches',()=>assert.match(api,/cache: "no-store"/));
check('account requests have ten-second deadline',()=>assert.match(api,/AbortSignal\.timeout\(10000\)/));
check('profile error never echoes arbitrary database body',()=>assert.doesNotMatch(api,/detail\.slice\(/));
check('auth error never echoes arbitrary server response fields',()=>assert.doesNotMatch(api,/data\.msg \|\| data\.message/));
check('password reset response never echoes arbitrary server errors',()=>assert.doesNotMatch(api,/data\.error_description \|\|/));
check('account deletion only clears matching browser session on success',()=>assert.match(api,/if \(typeof result[\s\S]*?clearStoredSessionForAccount\(session\);\s*}\s*\/\*\*/));
console.log(`Browser auth transport checks: ${n}/${n} passed.`);
