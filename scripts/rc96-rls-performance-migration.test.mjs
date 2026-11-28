import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = () => readFile(
  new URL("../supabase/migrations/20261128120000_optimize_zakaria_auth_jwt_rls_and_review_draft_index.sql", import.meta.url),
  "utf8",
);

test("RC96 migration is guarded against policy drift and expects the live nine-policy shape", async () => {
  const sql = await migration();
  assert.match(sql, /policy_count <> 9/);
  assert.match(sql, /expected 9 policies/);
  assert.match(sql, /Require the exact known policy-name\/table\/command set/);
  for (const policy of [
    "zakaria_owner_delete", "zakaria_owner_insert", "zakaria_owner_read",
    "zakaria_vault_owner_delete", "zakaria_vault_owner_insert", "zakaria_vault_owner_read",
    "zakaria_draft_owner_delete", "zakaria_draft_owner_insert", "zakaria_draft_owner_read",
  ]) assert.ok(sql.includes(policy), `missing expected policy ${policy}`);
  assert.match(sql, /policy names, tables, or commands differ/);
  assert.match(sql, /permissive <> 'PERMISSIVE'/);
  assert.match(sql, /roles <> ARRAY\['authenticated'\]::name\[\]/);
  assert.match(sql, /zakaria_review_drafts_user_id_fkey/);
  assert.match(sql, /FOREIGN KEY \(user_id\) REFERENCES auth\.users\(id\) ON DELETE CASCADE/);
  assert.match(sql, /expected review-draft auth\.users owner foreign key is missing or changed/);
  assert.match(sql, /NOT ILIKE '%user_id%'/);
  assert.match(sql, /NOT ILIKE '%is_anonymous%'/);
  assert.match(sql, /NOT ILIKE '%false%'/);
  assert.match(sql, /index_schema\.nspname = 'public'/);
  assert.match(sql, /index_relation\.relname = 'zakaria_review_drafts_user_id_idx'/);
  assert.match(sql, /policyname = 'zakaria_draft_owner_insert'/);
  assert.match(sql, /not_requested/);
  assert.match(sql, /not_published/);
  assert.match(sql, /not_confirmed/);
  assert.match(sql, /target index name already exists/);
});

test("RC96 rewrites all nine live policies without dropping or weakening them", async () => {
  const sql = await migration();
  const altered = [...sql.matchAll(/ALTER POLICY\s+"([^"]+)"\s+ON\s+public\.(zakaria_[a-z_]+)/g)];
  assert.equal(altered.length, 9);
  assert.equal(new Set(altered.map(([, name]) => name)).size, 9);
  assert.equal(altered.filter(([, , table]) => table === "zakaria_personal_records").length, 3);
  assert.equal(altered.filter(([, , table]) => table === "zakaria_encrypted_vaults").length, 3);
  assert.equal(altered.filter(([, , table]) => table === "zakaria_review_drafts").length, 3);
  assert.match(sql, /\(select auth\.uid\(\)\)/);
  assert.match(sql, /\(select auth\.jwt\(\)\)/);
  assert.match(sql, /approval_state = 'not_requested'/);
  assert.match(sql, /publication_state = 'not_published'/);
  assert.match(sql, /mosque_authorisation = 'not_confirmed'/);
  assert.doesNotMatch(sql, /DROP POLICY|DISABLE ROW LEVEL SECURITY|TO\s+anon/i);
});

test("RC96 adds only the missing review-draft foreign-key index", async () => {
  const sql = await migration();
  assert.match(sql, /CREATE INDEX zakaria_review_drafts_user_id_idx\s+ON public\.zakaria_review_drafts \(user_id\)/);
  assert.doesNotMatch(sql, /DROP INDEX|CREATE INDEX CONCURRENTLY/i);
});
