-- Behavioural smoke tests for candidate-core-baseline.sql.
-- Run ONLY against a disposable Supabase-compatible PostgreSQL database after
-- applying candidate-core-baseline.sql. This script intentionally writes test
-- rows inside one transaction and rolls the entire transaction back.
-- Never run against development or production.
--
-- Prerequisites: roles anon, authenticated, service_role; auth.users table;
-- auth.uid() function; grants expected by Supabase. The disposable harness in
-- scripts/test-postgres-migrations.sh provides a minimal version of these.

BEGIN;

-- Stable synthetic accounts; all data is rolled back at the end.
INSERT INTO auth.users (id, raw_user_meta_data) VALUES
  ('10000000-0000-4000-8000-000000000001', '{"age_category":"adults","display_name":"Baseline Owner"}'::jsonb),
  ('20000000-0000-4000-8000-000000000002', '{"age_category":"adults","display_name":"Baseline Reviewer"}'::jsonb);

INSERT INTO public.answer_reviewers (user_id, active)
VALUES ('20000000-0000-4000-8000-000000000002', true);

-- Seed stale rate-limit rows as the disposable database owner. service_role
-- deliberately has no direct INSERT/UPDATE/DELETE on this table.
INSERT INTO public.rate_limit_windows (identifier, window_start, request_count)
SELECT 'ip-hmac-v1:' || lpad(to_hex(g), 64, '0'), 0, 1
FROM generate_series(1, 501) AS g;

-- Exercise owner-only profile and saved-conversation policies as authenticated.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);

INSERT INTO public.user_profiles (user_id, display_name, age_category)
VALUES ('10000000-0000-4000-8000-000000000001', 'Baseline Owner', 'adults');

INSERT INTO public.saved_conversations (user_id, title, messages)
SELECT '10000000-0000-4000-8000-000000000001'::uuid, 'Quota fixture ' || g, '[]'::jsonb
FROM generate_series(1, 20) AS g;

DO $test$
BEGIN
  BEGIN
    INSERT INTO public.saved_conversations (user_id, title, messages)
    VALUES ('10000000-0000-4000-8000-000000000001', 'Must be rejected', '[]'::jsonb);
    RAISE EXCEPTION 'Expected saved-conversation quota rejection did not occur';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;
END;
$test$;

DELETE FROM public.saved_conversations
WHERE user_id = '10000000-0000-4000-8000-000000000001'
  AND title = 'Quota fixture 20';

INSERT INTO public.saved_conversations (user_id, title, messages)
VALUES (
  '10000000-0000-4000-8000-000000000001',
  'Valid message fixture',
  '[{"id":"m1","role":"user","content":"Test question","status":"demo","timestamp":1760000000000}]'::jsonb
);

-- Positive provenance fixtures: valid Quran-translation and hadith URLs must
-- survive the database-side source allow-list, not merely reject bad sources.
UPDATE public.saved_conversations
SET messages = jsonb_build_array(
  jsonb_build_object(
    'id', 'q1', 'role', 'assistant', 'content', 'Synthetic Quran translation',
    'status', 'demo', 'timestamp', 1760000000000,
    'source', jsonb_build_object(
      'sourceKind', 'quran-translation',
      'reference', '1:1',
      'translation', 'Sahih International',
      'language', 'English',
      'retrievalProvider', 'alquran.cloud',
      'verificationScope', 'retrieval-only',
      'sourceUrl', 'https://api.alquran.cloud/v1/ayah/1:1/en.sahih'
    )
  ),
  jsonb_build_object(
    'id', 'h1', 'role', 'assistant', 'content', 'Synthetic hadith retrieval',
    'status', 'demo', 'timestamp', 1760000000000,
    'source', jsonb_build_object(
      'sourceKind', 'hadith',
      'reference', 'Sahih al-Bukhari 1',
      'retrievalProvider', 'sunnah.com',
      'verificationScope', 'retrieval-only',
      'sourceUrl', 'https://sunnah.com/bukhari:1',
      'hadithGrade', 'Not assessed by this test'
    )
  )
)
WHERE user_id = '10000000-0000-4000-8000-000000000001'
  AND title = 'Valid message fixture';

DO $test$
BEGIN
  BEGIN
    INSERT INTO public.saved_conversations (user_id, title, messages)
    VALUES (
      '10000000-0000-4000-8000-000000000001',
      'Invalid source fixture',
      '[{"id":"m2","role":"assistant","content":"Unsupported source","status":"demo","timestamp":1760000000000,"source":{"sourceKind":"other","sourceUrl":"https://example.invalid"}}]'::jsonb
    );
    RAISE EXCEPTION 'Expected unsupported source metadata rejection did not occur';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;
END;
$test$;

-- Submit a review proposal as its owner.
INSERT INTO public.answer_review_proposals
  (id, submitted_by, category, answer_excerpt)
VALUES
  ('30000000-0000-4000-8000-000000000003',
   '10000000-0000-4000-8000-000000000001',
   'accuracy',
   'A synthetic answer excerpt for the database baseline smoke test.');

-- Reviewer can append a decision and propose an edit for another account.
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000002', true);

INSERT INTO public.answer_review_actions (proposal_id, reviewer_id, decision, reviewer_note)
VALUES (
  '30000000-0000-4000-8000-000000000003',
  '20000000-0000-4000-8000-000000000002',
  'changes_requested',
  'Synthetic review note'
);

INSERT INTO public.answer_review_edit_drafts (proposal_id, reviewer_id, proposed_text, rationale)
VALUES (
  '30000000-0000-4000-8000-000000000003',
  '20000000-0000-4000-8000-000000000002',
  'A sufficiently long synthetic replacement answer for the baseline test.',
  'Synthetic test rationale'
);

-- A reviewer must not decide their own proposal.
INSERT INTO public.answer_review_proposals
  (id, submitted_by, category, answer_excerpt)
VALUES
  ('40000000-0000-4000-8000-000000000004',
   '20000000-0000-4000-8000-000000000002',
   'citation',
   'A second synthetic answer excerpt for self-review prevention testing.');

DO $test$
BEGIN
  BEGIN
    INSERT INTO public.answer_review_actions (proposal_id, reviewer_id, decision)
    VALUES (
      '40000000-0000-4000-8000-000000000004',
      '20000000-0000-4000-8000-000000000002',
      'approved_for_editorial_follow_up'
    );
    RAISE EXCEPTION 'Expected self-review rejection did not occur';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END;
$test$;

-- Exercise service-only RPCs. Direct table DML remains unavailable to this role.
RESET ROLE;
SET LOCAL ROLE service_role;

DO $test$
DECLARE
  window_start_ms bigint := floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint;
  result_count integer;
BEGIN
  window_start_ms := window_start_ms - (window_start_ms % 60000);
  result_count := public.increment_rate_limit(
    'account-hmac-v1:' || repeat('a', 64),
    window_start_ms
  );
  IF result_count <> 1 THEN
    RAISE EXCEPTION 'Expected first account-HMAC rate-limit count 1; got %', result_count;
  END IF;

  result_count := public.reserve_ai_provider_daily_call();
  IF result_count <> 1 THEN
    RAISE EXCEPTION 'Expected first provider budget reservation 1; got %', result_count;
  END IF;

  result_count := public.reserve_account_deletion_attempt('10000000-0000-4000-8000-000000000001');
  IF result_count <> 1 THEN
    RAISE EXCEPTION 'Expected first account-deletion reservation 1; got %', result_count;
  END IF;

  IF has_table_privilege('service_role', 'public.rate_limit_windows', 'INSERT')
    OR has_table_privilege('service_role', 'public.rate_limit_windows', 'UPDATE')
    OR has_table_privilege('service_role', 'public.rate_limit_windows', 'DELETE') THEN
    RAISE EXCEPTION 'service_role unexpectedly has direct DML on rate_limit_windows';
  END IF;
END;
$test$;

RESET ROLE;

DO $test$
DECLARE
  remaining_stale integer;
BEGIN
  SELECT count(*) INTO remaining_stale
  FROM public.rate_limit_windows
  WHERE window_start = 0;
  IF remaining_stale <> 1 THEN
    RAISE EXCEPTION 'Expected bounded cleanup to leave 1 of 501 stale rows; got %', remaining_stale;
  END IF;
END;
$test$;

ROLLBACK;
SELECT 'core baseline behavioural smoke tests passed (transaction rolled back)' AS result;
