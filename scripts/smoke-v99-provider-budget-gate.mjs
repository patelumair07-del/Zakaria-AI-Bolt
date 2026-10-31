/** Offline source/migration contract checks. Actual handler tests live in
 * smoke-v88-mocked-edge-routing.mjs; real PostgreSQL in CI is a separate gate.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const edge=readFileSync(new URL('../supabase/functions/zakaria-ai-chat/index.ts',import.meta.url),'utf8');
const sql=readFileSync(new URL('../supabase/migrations/20261029150000_add_global_ai_provider_budget.sql',import.meta.url),'utf8');
const smoke=readFileSync(new URL('./postgres-migration-smoke.sql',import.meta.url),'utf8');
let checks=0;
function check(name, fn){fn();checks++;console.log('PASS',name)}
check('dedicated daily budget table',()=>assert.match(sql,/CREATE TABLE IF NOT EXISTS public\.ai_provider_daily_budget/));
check('one shared row per day',()=>assert.match(sql,/usage_day date PRIMARY KEY/));
check('quota maximum allows saturation marker',()=>assert.match(sql,/CHECK \(request_count BETWEEN 0 AND 501\)/));
check('RLS enabled',()=>assert.match(sql,/ALTER TABLE public\.ai_provider_daily_budget ENABLE ROW LEVEL SECURITY/));
check('public database access revoked',()=>assert.match(sql,/REVOKE ALL ON TABLE public\.ai_provider_daily_budget FROM PUBLIC, anon, authenticated/));
check('service role granted table access',()=>assert.match(sql,/GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public\.ai_provider_daily_budget TO service_role/));
check('quota reservations are made in one DB function',()=>assert.match(sql,/CREATE OR REPLACE FUNCTION public\.reserve_ai_provider_daily_call\(\)/));
check('function is security definer',()=>assert.match(sql,/SECURITY DEFINER/));
check('function search path fixed',()=>assert.match(sql,/SET search_path = pg_catalog, public/));
check('atomic unique-key increment',()=>assert.match(sql,/ON CONFLICT \(usage_day\)\s+DO UPDATE/));
check('saturates at 501',()=>assert.match(sql,/LEAST\(public\.ai_provider_daily_budget\.request_count \+ 1, 501\)/));
check('UTC day rather than local deployment clock',()=>assert.match(sql,/clock_timestamp\(\) AT TIME ZONE 'UTC'/));
check('public cannot invoke quota function',()=>assert.match(sql,/REVOKE EXECUTE ON FUNCTION public\.reserve_ai_provider_daily_call\(\) FROM PUBLIC, anon, authenticated/));
check('only service role explicitly granted',()=>assert.match(sql,/GRANT EXECUTE ON FUNCTION public\.reserve_ai_provider_daily_call\(\) TO service_role/));
check('old state cleanup',()=>assert.match(sql,/WHERE usage_day < utc_day - 7/));
check('daily global budget is independent of per-IP budget',()=>assert.match(edge,/rpc\("reserve_ai_provider_daily_call"\)/));
check('invalid RPC data fails closed',()=>assert.match(edge,/!Number\.isSafeInteger\(data\) \|\| data < 1 \|\| data > 501/));
check('model uses explicit quota reservation',()=>assert.match(edge,/const providerBudget = await reserveAiProviderCall\(\)/));
check('quota reservation immediately precedes provider HTTP',()=>assert.ok(edge.indexOf('const providerBudget = await reserveAiProviderCall()')<edge.indexOf('groqResponse = await fetch(GROQ_ENDPOINT')));
check('main quota exhausted sends 429',()=>assert.match(edge,/if \(providerBudget === "exhausted"\) \{\s+return jsonResponse\(\{ error: .*? \}, 429\)/));
check('main quota offline sends 503',()=>assert.match(edge,/if \(providerBudget !== "allowed"\) \{\s+return jsonResponse\(\{ error: .*? \}, 503\)/));
check('optional classifier has its own quota check',()=>assert.match(edge,/const classifierBudget = classifierEnabled && classifierKey\.trim\(\)\s+\? await reserveAiProviderCall\(\)/));
check('classifier blocks network without budget',()=>assert.match(edge,/const detectedCategory = classifierBudget === "allowed"/));
check('disposable DB runner includes a strict 500 call boundary test',()=>assert.match(smoke,/FOR i IN 2\.\.500 LOOP/));
check('disposable DB runner tests public role privilege revocation',()=>assert.match(smoke,/has_function_privilege\('anon', 'public\.reserve_ai_provider_daily_call\(\)', 'EXECUTE'\)/));
console.log(`v99 shared paid-provider budget: ${checks}/${checks} checks passed. No PostgreSQL/live deployment was run.`);
