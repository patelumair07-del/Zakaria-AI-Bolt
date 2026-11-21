/**
 * v133 dependency-free *mocked* runtime integration: original browser provider
 * -> actual Edge handler -> simulated DB RPC -> simulated Groq HTTP.
 * Makes NO external requests, never loads real credentials, and never claims
 * Supabase/Groq live verification. Only the Deno npm-import line is substituted
 * with an injected fake client, in a disposable sibling module deleted in finally.
 */
import assert from 'node:assert/strict';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { generateLiveWithConfig, ProviderNotConfiguredError, ProviderUnavailableError } from '../src/zakaria-ai/provider/live.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(root, 'supabase/functions/zakaria-ai-chat/index.ts');
const mockPath = path.join(root, 'supabase/functions/zakaria-ai-chat', `.v133-runtime-${randomUUID()}.ts`);
const originalFetch = globalThis.fetch;
const originalDeno = globalThis.Deno;
let handler;
let runs = 0;
let state;
const projectUrl = 'https://abcdefghijklmnopqrst.supabase.co';
const publicKey = 'sb_publishable_' + 'a'.repeat(35);
const allowedOrigin = 'https://staging.example.test';
function reset() {
  state = { providers: 0, requests: [], rpcCalls: [], rate: 1, budget: 1, providerKey: 'synthetic-not-a-real-key', origin: allowedOrigin, proxyTrust: true, injectForwardedFor: true, badGroq: false, finish: 'stop', contentType:'application/json', syntheticAnswer:'Wudu is ritual purification before prayer. This is a simulated answer, not religious guidance.' };
}
reset();
function serverEnv(key) {
  const known = {
    SUPABASE_URL: projectUrl,
    SUPABASE_SERVICE_ROLE_KEY: 'synthetic-test-only-service-key-'.padEnd(80,'x'),
    ZAKARIA_AI_ALLOWED_ORIGINS: allowedOrigin,
    ZAKARIA_TRUST_PROXY_IP_HEADERS: state.proxyTrust ? 'true' : 'false', // Only mocked gateway; real deployment must verify IP overwriting.
    ZAKARIA_AI_PROVIDER_KEY: state.providerKey,
    ZAKARIA_AI_MODEL: 'test-synthetic-model',
    ZAKARIA_AI_SAFEGUARDING_CLASSIFIER_ENABLED: 'false',
  };
  return known[key] ?? undefined;
}
async function intercept(url, init={}) {
  const value = typeof url === 'string' ? url : url?.url;
  state.requests.push(value);
  if (value === `${projectUrl}/functions/v1/zakaria-ai-chat`) {
    assert.equal(init.headers.Authorization, undefined, 'Public API key must never masquerade as bearer JWT');
    assert.equal(init.headers.apikey, publicKey);
    const request = new Request(value, {
      ...init,
      headers: { ...init.headers, Origin: state.origin, ...(state.injectForwardedFor ? { 'X-Forwarded-For': '203.0.113.42' } : {}) },
    });
    return await handler(request);
  }
  if (value === 'https://api.groq.com/openai/v1/chat/completions') {
    state.providers++;
    const payload = JSON.parse(init.body);
    state.lastProviderPayload = payload;
    assert.equal(payload.model, 'test-synthetic-model');
    assert.equal(payload.messages[0].role, 'system');
    assert.equal(payload.messages.at(-1).role,'user');
    assert.ok(payload.messages.at(-1).content.length > 4);
    assert.equal(init.headers.Authorization, `Bearer ${state.providerKey}`);
    if (state.badGroq) return Response.json({ error:'service unavailable' }, {status:503});
    return new Response(JSON.stringify({ choices: [{ finish_reason: state.finish, message: { content: state.syntheticAnswer } }] }), {headers: {'Content-Type':state.contentType}});
  }
  throw new Error('Mock network denied unexpected request: '+String(value).split('?')[0]);
}
async function check(name, fn) {
  await fn(); runs++;
  console.log(`PASS v133 edge runtime ${runs}: ${name}`);
}
try {
  const original = await readFile(sourcePath, 'utf8');
  const expectedImport = 'import { createClient } from "npm:@supabase/supabase-js@2.49.1";';
  assert.ok(original.includes(expectedImport), 'Upstream Supabase SDK import changed; review test adapter');
  await writeFile(mockPath, original.replace(expectedImport, 'const createClient = globalThis.__zakariaV133MockClient;'));
  globalThis.__zakariaV133MockClient = () => ({ rpc: async (name, args) => {
    state.rpcCalls.push(name);
    if (name === 'increment_rate_limit') {
      assert.ok(args.p_identifier.startsWith('ip-hmac-v1:'));
      assert.ok(!args.p_identifier.includes('203.0.113.42'));
      if (state.rate === 'stall') return new Promise(resolve => { state.finishRate = resolve; });
      return state.rate === 'error' ? {data:null,error:{code:'down'}} : {data:state.rate,error:null};
    }
    if (name === 'reserve_ai_provider_daily_call') {
      if (state.budget === 'stall') return new Promise(resolve => { state.finishBudget = resolve; });
      return state.budget === 'error' ? {data:null,error:{code:'down'}} : {data:state.budget,error:null};
    }
    throw Error('Unexpected RPC');
  }});
  globalThis.Deno = { env: { get: serverEnv }, serve: fn => { handler = fn; } };
  // Local import with only a mocked npm dependency; other shared modules are actual application code.
  await import(new URL(`../supabase/functions/zakaria-ai-chat/${path.basename(mockPath)}`, import.meta.url));
  assert.equal(typeof handler, 'function');
  globalThis.fetch = intercept;
  const call = (msg='What is wudu?') => generateLiveWithConfig({message: msg,history:[]},projectUrl,publicKey,false);
  await check('real browser provider -> real Edge handler -> mocked Supabase RPC -> mocked Groq result', async () => {
    reset(); const result = await call(); assert.equal(result.mode,'live'); assert.match(result.content,/simulated answer/);
    assert.equal(state.providers,1); assert.deepEqual(state.rpcCalls,['increment_rate_limit','reserve_ai_provider_daily_call']);
    assert.equal(state.requests.filter(url=>url.startsWith('https://api.groq.com')).length,1);
  });
  await check('real Edge citation fallback removes an impossible verse reference from synthetic model output', async () => {
    reset();
    state.syntheticAnswer = "Surah 2:999 promises this result. This is an entirely fabricated fixture.";
    const result = await call("Explain the importance of wudu in Islam.");
    assert.equal(state.providers, 1);
    assert.equal(result.mode, "live");
    assert.equal(result.citationSafetyFallback, true);
    assert.doesNotMatch(result.content, /2:999|fabricated fixture/);
    assert.match(result.content, /verify|confirm|source/i);
  });
  await check('actual Edge handler blocks a plainly worldly hardware question before any paid Groq quota', async () => {
    reset();
    const response = await handler(new Request(`${projectUrl}/functions/v1/zakaria-ai-chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: state.origin, 'X-Forwarded-For': '203.0.113.42' },
      body: JSON.stringify({ message: 'What is the best graphics card for gaming?', history: [] }),
    }));
    const payload = await response.json();
    assert.equal(response.status, 200);
    assert.equal(payload.mode, 'scope-blocked');
    assert.match(payload.content, /^I'm here to help with Islam/);
    assert.deepEqual(state.rpcCalls, ['increment_rate_limit']);
    assert.equal(state.providers, 0);
  });
  await check('unapproved browser Origin returns 403 before DB and Groq', async () => {
    reset(); state.origin='https://attacker.example'; await assert.rejects(call(),ProviderUnavailableError);
    assert.deepEqual(state.rpcCalls,[]); assert.equal(state.providers,0);
  });
  await check('production default without verified trusted proxy headers fails closed (HTTP 503)', async () => {
    reset(); state.proxyTrust = false;
    await assert.rejects(call(), ProviderUnavailableError);
    assert.deepEqual(state.rpcCalls, []); assert.equal(state.providers, 0);
  });
  await check('multi-hop forwarded chain fails closed before database RPC or Groq spend', async () => {
    reset();
    const originalIntercept = globalThis.fetch;
    // Keep the original, real Edge handler; alter only the incoming gateway header.
    globalThis.fetch = async (url, init={}) => {
      const value = typeof url === 'string' ? url : url?.url;
      if (value === `${projectUrl}/functions/v1/zakaria-ai-chat`) {
        const request = new Request(value, {
          ...init,
          headers: { ...init.headers, Origin: state.origin, 'X-Forwarded-For': '198.51.100.99, 203.0.113.42', 'X-Real-IP': '203.0.113.42' },
        });
        return handler(request);
      }
      return originalIntercept(url, init);
    };
    try {
      await assert.rejects(call(), ProviderUnavailableError);
      assert.deepEqual(state.rpcCalls, []);
      assert.equal(state.providers, 0);
    } finally { globalThis.fetch = originalIntercept; }
  });
  await check('blank gateway forwarded IP cannot fall back to a possibly spoofed real-IP or spend Groq credits', async () => {
    reset();
    const originalIntercept = globalThis.fetch;
    globalThis.fetch = async (url, init={}) => {
      const value = typeof url === 'string' ? url : url?.url;
      if (value === `${projectUrl}/functions/v1/zakaria-ai-chat`) {
        return handler(new Request(value, {
          ...init,
          headers: { ...init.headers, Origin: state.origin, 'X-Forwarded-For': '   ', 'X-Real-IP': '203.0.113.42' },
        }));
      }
      return originalIntercept(url, init);
    };
    try {
      await assert.rejects(call(), ProviderUnavailableError);
      assert.deepEqual(state.rpcCalls, []);
      assert.equal(state.providers, 0);
    } finally { globalThis.fetch = originalIntercept; }
  });
  await check('trusted-proxy switch without actual gateway IP header still fails closed', async () => {
    reset(); state.injectForwardedFor = false;
    await assert.rejects(call(), ProviderUnavailableError);
    assert.deepEqual(state.rpcCalls, []); assert.equal(state.providers, 0);
  });
  await check('CORS preflight is rejected when browser origin is unapproved, without model spend', async () => {
    reset(); state.origin = 'https://attacker.example';
    const response = await handler(new Request(projectUrl + '/functions/v1/zakaria-ai-chat', { method: 'OPTIONS', headers: { Origin: state.origin } }));
    assert.equal(response.status, 403); assert.equal(state.providers, 0); assert.deepEqual(state.rpcCalls, []);
  });
  await check('shared rate limit over quota denies provider spend', async () => {
    reset(); state.rate=11; await assert.rejects(call(),/Too many requests/);
    assert.deepEqual(state.rpcCalls,['increment_rate_limit']); assert.equal(state.providers,0);
  });
  await check('missing database RPC fails closed with 503', async () => {
    reset(); state.rate='error'; await assert.rejects(call(),ProviderUnavailableError);
    assert.equal(state.providers,0);
  });
  await check('exhausted global model budget fails closed with 429', async () => {
    reset(); state.budget=501; await assert.rejects(call(),/Too many requests/);
    assert.equal(state.providers,0);
  });
  await check('stalled shared rate limit returns 503 without reserving or invoking the AI provider', async () => {
    reset(); state.rate='stall';
    const response = await intercept(projectUrl + '/functions/v1/zakaria-ai-chat', {
      method:'POST', headers:{'Content-Type':'application/json', apikey:publicKey},
      body:JSON.stringify({message:'What is wudu?',history:[]}),
    });
    assert.equal(response.status,503);
    assert.deepEqual(state.rpcCalls,['increment_rate_limit']);
    assert.equal(state.providers,0);
    state.finishRate({data:1,error:null});
    await Promise.resolve();
    assert.equal(state.providers,0);
  });
  await check('late daily quota reservation cannot trigger paid AI work or an automatic retry', async () => {
    reset(); state.budget='stall';
    const response = await intercept(projectUrl + '/functions/v1/zakaria-ai-chat', {
      method:'POST', headers:{'Content-Type':'application/json', apikey:publicKey},
      body:JSON.stringify({message:'What is wudu?',history:[]}),
    });
    assert.equal(response.status,503);
    assert.deepEqual(state.rpcCalls,['increment_rate_limit','reserve_ai_provider_daily_call']);
    assert.equal(state.providers,0);
    state.finishBudget({data:1,error:null});
    await Promise.resolve();
    assert.deepEqual(state.rpcCalls,['increment_rate_limit','reserve_ai_provider_daily_call']);
    assert.equal(state.providers,0);
  });
  await check('missing Groq key never silently falls back to scripted answer', async () => {
    reset(); state.providerKey=''; await assert.rejects(call(),ProviderNotConfiguredError);
    assert.equal(state.providers,0);
  });
  await check('Groq 503 does not leak upstream response or falsely succeed', async () => {
    reset(); state.badGroq=true; await assert.rejects(call(),ProviderUnavailableError);
    assert.equal(state.providers,1);
  });
  await check('truncated Groq completion is rejected, not presented as a finished Deen answer', async () => {
    reset(); state.finish='length'; await assert.rejects(call(),ProviderUnavailableError);
    assert.equal(state.providers,1);
  });
  await check('invalid Groq response content type is rejected', async () => {
    reset(); state.contentType='text/html'; await assert.rejects(call(),ProviderUnavailableError);
    assert.equal(state.providers,1);
  });
  await check('non-Deen question is blocked before model' , async () => {
    reset(); const result = await call('How do I change the engine oil on my car?');
    assert.equal(result.mode,'demo'); assert.equal(state.providers,0);
  });
  await check('Rida fee question returns the reviewed institution link even with no model key or budget', async () => {
    reset(); state.providerKey=''; state.budget=501;
    const result=await call('What are the fees for Rida Boys?');
    assert.equal(result.mode,'demo'); assert.match(result.content,/https:\/\/rbhs\.org\.uk\//);
    assert.doesNotMatch(result.content,/rghs\.org\.uk|ridanursery\.org\.uk/);
    assert.deepEqual(state.rpcCalls,['increment_rate_limit']); assert.equal(state.providers,0);
    assert.equal(state.requests.length,1);
  });
  await check('Rida Girls events cannot use Zakaria mosque feed or model generation', async () => {
    reset(); const result=await call('What events are coming up at Rida Girls?');
    assert.match(result.content,/https:\/\/rghs\.org\.uk\//);
    assert.equal(state.providers,0); assert.equal(state.requests.length,1);
    assert.deepEqual(state.rpcCalls,['increment_rate_limit']);
  });
  await check('Rida Nursery profile reaches the model with the matching reviewed source only', async () => {
    reset(); await call('Tell me about Rida Early Years Nursery');
    assert.equal(state.providers,1);
    const context=JSON.stringify(state.lastProviderPayload.messages);
    assert.match(context,/https:\/\/ridanursery\.org\.uk\//);
    assert.doesNotMatch(context,/https:\/\/rbhs\.org\.uk\/|https:\/\/rghs\.org\.uk\//);
  });
  await check('recognised school abbreviation remains in scope without paid generation for fees', async () => {
    reset(); const result=await call('RGHS fees');
    assert.match(result.content,/https:\/\/rghs\.org\.uk\//);
    assert.equal(state.providers,0);assert.deepEqual(state.rpcCalls,['increment_rate_limit']);
  });
  await check('real browser and Edge refuse an impossible Quran verse with Unicode notation before upstream lookup', async () => {
    reset(); const result=await call('Qur’an ۲:۹۹۹');
    assert.equal(result.mode,'demo');
    assert.match(result.content,/out of range or invalid/);
    assert.equal(state.providers,0);
    assert.deepEqual(state.rpcCalls,['increment_rate_limit']);
    assert.equal(state.requests.length,1);
  });
  await check('standalone invalid verse and Arabic labelled invalid verse reach exact-reference rejection, not generic scope refusal',async()=>{
    for(const message of ['۲:۹۹۹','سورة ٢:٩٩٩','قرآن ۲:۹۹۹','Show me 000002:0255']){
      reset();const result=await call(message);
      assert.equal(result.mode,'demo');assert.match(result.content,/out of range or invalid/);
      assert.deepEqual(state.rpcCalls,['increment_rate_limit']);
      assert.equal(state.providers,0);assert.equal(state.requests.length,1);
    }
  });
  await check('bare mixed display request is rejected before any source or model request',async()=>{
    reset();const result=await call('Show me 2:255 and 3:18');
    assert.match(result.content,/more than one/);assert.equal(state.providers,0);
    assert.deepEqual(state.rpcCalls,['increment_rate_limit']);assert.equal(state.requests.length,1);
  });

  await check('unconfigured browser public key never calls edge', async () => {
    reset(); await assert.rejects(generateLiveWithConfig({message:'What is wudu?'},projectUrl,'sb_secret_never',false),ProviderNotConfiguredError);
    assert.equal(state.requests.length,0);
  });
  console.log(`PASS: ${runs}/${runs} dependency-free runtime integration cases. All Supabase/Groq calls were MOCKED; zero real network.`);
} finally {
  globalThis.fetch = originalFetch;
  if (originalDeno === undefined) delete globalThis.Deno; else globalThis.Deno = originalDeno;
  delete globalThis.__zakariaV133MockClient;
  await unlink(mockPath).catch(() => {});
}
