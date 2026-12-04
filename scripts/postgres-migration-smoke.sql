-- Integration smoke tests for a disposable PostgreSQL database only.
-- Run after scripts/test-postgres-migrations.sh has applied all migrations.
BEGIN;

-- Auth registration must be gated independently of the browser's age field.
DO $$
DECLARE rejected boolean;
BEGIN
  rejected := false;
  BEGIN
    INSERT INTO auth.users (id) VALUES ('00000000-0000-4000-8000-000000000090');
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'age gate accepted a signup without metadata'; END IF;

  rejected := false;
  BEGIN
    INSERT INTO auth.users (id, raw_user_meta_data)
      VALUES ('00000000-0000-4000-8000-000000000095', '{"display_name":"No age"}'::jsonb);
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'age gate accepted an omitted age category'; END IF;

  rejected := false;
  BEGIN
    INSERT INTO auth.users (id, raw_user_meta_data)
      VALUES ('00000000-0000-4000-8000-000000000096', '{"age_category":"adults"}'::jsonb);
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'age gate accepted an omitted display name'; END IF;

  rejected := false;
  BEGIN
    INSERT INTO auth.users (id, raw_user_meta_data)
      VALUES ('00000000-0000-4000-8000-000000000091', '{"display_name":"Child","age_category":"kids"}'::jsonb);
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'age gate accepted an under-13 signup'; END IF;

  rejected := false;
  BEGIN
    INSERT INTO auth.users (id, raw_user_meta_data)
      VALUES ('00000000-0000-4000-8000-000000000092', '{"display_name":"Age unknown","age_category":null}'::jsonb);
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'age gate accepted a null age category'; END IF;

  rejected := false;
  BEGIN
    INSERT INTO auth.users (id, raw_user_meta_data)
      VALUES ('00000000-0000-4000-8000-000000000094', '{"display_name":"Bad category","age_category":"unknown"}'::jsonb);
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'age gate accepted a fabricated age category'; END IF;

  rejected := false;
  BEGIN
    INSERT INTO auth.users (id, raw_user_meta_data)
      VALUES ('00000000-0000-4000-8000-000000000093', '{"display_name":"  ","age_category":"adults"}'::jsonb);
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'age gate accepted a blank display name'; END IF;
END;
$$;

INSERT INTO auth.users (id, raw_user_meta_data) VALUES
  ('00000000-0000-4000-8000-000000000001', '{"display_name":"Test User A","age_category":"adults"}'::jsonb),
  ('00000000-0000-4000-8000-000000000002', '{"display_name":"Test User B","age_category":"elderly"}'::jsonb);

-- A previously valid account cannot mutate its category to 'kids' via
-- the Auth user-metadata endpoint after registration.
DO $$
DECLARE rejected boolean := false;
BEGIN
  BEGIN
    UPDATE auth.users SET raw_user_meta_data = '{"display_name":"Test User A","age_category":"kids"}'::jsonb
      WHERE id = '00000000-0000-4000-8000-000000000001';
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'age gate allowed metadata to change to under-13'; END IF;
END;
$$;

INSERT INTO public.user_profiles (user_id, display_name) VALUES
  ('00000000-0000-4000-8000-000000000001', 'Test User A'),
  ('00000000-0000-4000-8000-000000000002', 'Test User B');

-- The age profile stores only a validated category, never an exact age.
DO $$
DECLARE rejected boolean := false;
BEGIN
  BEGIN
    UPDATE public.user_profiles SET age_category = 'kids'
      WHERE user_id = '00000000-0000-4000-8000-000000000001';
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'profile age constraint accepted an under-13 category'; END IF;
END;
$$;
UPDATE public.user_profiles SET age_category = 'adults'
  WHERE user_id = '00000000-0000-4000-8000-000000000001';
UPDATE public.user_profiles SET age_category = 'elderly'
  WHERE user_id = '00000000-0000-4000-8000-000000000002';
DO $$
DECLARE rejected boolean := false;
BEGIN
  BEGIN
    UPDATE public.user_profiles SET age_category = 'underage-unknown'
      WHERE user_id = '00000000-0000-4000-8000-000000000001';
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'database accepted an invalid age category'; END IF;
END;
$$;

INSERT INTO public.saved_conversations (id, user_id, title, messages) VALUES
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'A conversation', '[]'::jsonb),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'B conversation', '[]'::jsonb);

-- Correctly shaped retrieved Qur'an metadata should be accepted.
INSERT INTO public.saved_conversations (id, user_id, title, messages)
VALUES (
  '10000000-0000-4000-8000-000000000003',
  '00000000-0000-4000-8000-000000000001',
  'Qur’an source test',
  jsonb_build_array(jsonb_build_object(
    'id', 'msg-quran-1', 'role', 'assistant', 'content', 'Retrieved translation text',
    'status', 'live', 'timestamp', 1792860000000,
    'source', jsonb_build_object(
      'sourceKind', 'quran-translation', 'reference', '2:255',
      'translation', 'Sahih International', 'language', 'English',
      'retrievalProvider', 'alquran.cloud', 'verificationScope', 'retrieval-only',
      'sourceUrl', 'https://api.alquran.cloud/v1/ayah/2:255/en.sahih'
    )
  ))
);

-- Arbitrary source URLs must be rejected even when browser checks are bypassed.
DO $$
DECLARE rejected boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.saved_conversations (user_id, title, messages)
    VALUES (
      '00000000-0000-4000-8000-000000000001', 'Bad source test',
      jsonb_build_array(jsonb_build_object(
        'id', 'msg-bad-source', 'role', 'assistant', 'content', 'Untrusted source',
        'status', 'live', 'timestamp', 1792860000000,
        'source', jsonb_build_object(
          'sourceKind', 'quran-translation', 'reference', '2:255',
          'translation', 'Sahih International', 'language', 'English',
          'retrievalProvider', 'alquran.cloud', 'verificationScope', 'retrieval-only',
          'sourceUrl', 'https://evil.example/2:255'
        )
      ))
    );
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'database accepted an unapproved Qur’an source URL'; END IF;
END;
$$;

-- Extra message fields must be rejected.
DO $$
DECLARE rejected boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.saved_conversations (user_id, title, messages)
    VALUES (
      '00000000-0000-4000-8000-000000000001', 'Unexpected field test',
      jsonb_build_array(jsonb_build_object(
        'id', 'msg-extra-field', 'role', 'assistant', 'content', 'Message with extra field',
        'status', 'live', 'timestamp', 1792860000000, 'admin', true
      ))
    );
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'database accepted an unexpected message field'; END IF;
END;
$$;

-- Verify RLS isolation as an authenticated user.
SET LOCAL ROLE authenticated;
-- SET ROLE does not update custom Supabase JWT claims in this disposable SQL session.
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
DO $$
DECLARE
  visible_count integer;
  updated_count integer;
  profile_visible_count integer;
  profile_updated_count integer;
BEGIN
  SELECT count(*) INTO profile_visible_count FROM public.user_profiles;
  IF profile_visible_count <> 1 THEN
    RAISE EXCEPTION 'profile RLS isolation failed: user A expected 1 profile, saw %', profile_visible_count;
  END IF;
  UPDATE public.user_profiles SET display_name = 'attempted cross-user profile update'
    WHERE user_id = '00000000-0000-4000-8000-000000000002';
  GET DIAGNOSTICS profile_updated_count = ROW_COUNT;
  IF profile_updated_count <> 0 THEN RAISE EXCEPTION 'user A updated user B profile'; END IF;

  SELECT count(*) INTO visible_count FROM public.saved_conversations;
  IF visible_count <> 2 THEN
    RAISE EXCEPTION 'RLS isolation failed: user A expected 2 conversations, saw %', visible_count;
  END IF;
  UPDATE public.saved_conversations SET title = 'attempted cross-user update'
    WHERE id = '10000000-0000-4000-8000-000000000002';
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  IF updated_count <> 0 THEN RAISE EXCEPTION 'user A updated user B conversation'; END IF;
END;
$$;
RESET ROLE;

-- A direct REST/database client cannot bypass the browser's 20-chat limit.
-- User A already owns two test conversations. Concurrent inserts are serialized
-- by the database trigger, so even parallel requests must not exceed the cap.
SET LOCAL ROLE authenticated;
-- SET ROLE does not update custom Supabase JWT claims in this disposable SQL session.
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
DO $$
DECLARE i integer;
DECLARE rejected boolean := false;
BEGIN
  FOR i IN 1..18 LOOP
    INSERT INTO public.saved_conversations (user_id, title, messages)
      VALUES (auth.uid(), 'Quota case ' || i, '[]'::jsonb);
  END LOOP;
  IF (SELECT count(*) FROM public.saved_conversations) <> 20 THEN
    RAISE EXCEPTION 'saved chat limit should allow exactly 20 rows';
  END IF;
  BEGIN
    INSERT INTO public.saved_conversations (user_id, title, messages)
      VALUES (auth.uid(), 'This 21st chat must fail', '[]'::jsonb);
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'direct user insert bypassed saved-chat quota'; END IF;
END;
$$;
-- User B's quota is separate; their second chat remains permitted.
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
INSERT INTO public.saved_conversations (user_id, title, messages)
  VALUES (auth.uid(), 'Separate per-user quota', '[]'::jsonb);
RESET ROLE;

-- Persistent answer-review workflow: private submitter rows, restricted reviewer
-- membership, and append-only editorial decisions that do not publish content.
SET LOCAL ROLE service_role;
-- SET ROLE does not update custom Supabase JWT claims in this disposable SQL session.
SELECT set_config('request.jwt.claim.role', 'service_role', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claim.role', 'service_role', true);
INSERT INTO public.answer_reviewers (user_id, active, granted_by)
VALUES ('00000000-0000-4000-8000-000000000002', true, '00000000-0000-4000-8000-000000000001');
INSERT INTO public.answer_review_proposals (
  id, submitted_by, category, answer_excerpt, reviewer_note, suggested_correction
) VALUES
  ('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'accuracy', 'A submitted answer excerpt.', 'Please check the meaning.', 'A suggested edit, not approved.'),
  ('30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'citation', 'A different user answer.', NULL, NULL);
DO $$
DECLARE rejected boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.answer_review_proposals (submitted_by, category, source_kind, source_reference, source_url, answer_excerpt)
    VALUES ('00000000-0000-4000-8000-000000000001', 'citation', 'quran-translation', '2:255', NULL, 'A source missing its URL.');
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'database accepted a source kind/reference without a source URL'; END IF;
END;
$$;
RESET ROLE;

-- A non-reviewer can submit and read their own reports but cannot enumerate
-- another user's report or append an editorial decision.
SET LOCAL ROLE authenticated;
-- SET ROLE does not update custom Supabase JWT claims in this disposable SQL session.
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
INSERT INTO public.answer_review_proposals (submitted_by, category, answer_excerpt, created_at)
VALUES ('00000000-0000-4000-8000-000000000001', 'other', 'Submitted by authenticated user A.', '2000-01-01T00:00:00Z');
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.answer_review_proposals
    WHERE answer_excerpt = 'Submitted by authenticated user A.'
      AND created_at > clock_timestamp() - interval '1 minute'
  ) THEN RAISE EXCEPTION 'authenticated backdated proposal was not stamped with server time'; END IF;
END;
$$;
DO $$
DECLARE visible_count integer;
DECLARE rejected boolean := false;
BEGIN
  SELECT count(*) INTO visible_count FROM public.answer_review_proposals;
  IF visible_count <> 2 THEN
    RAISE EXCEPTION 'review proposal isolation failed for submitter A: expected 2 rows, saw %', visible_count;
  END IF;
  BEGIN
    INSERT INTO public.answer_review_actions (proposal_id, reviewer_id, decision)
    VALUES ('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'rejected');
  EXCEPTION WHEN insufficient_privilege THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'non-reviewer user was able to append a review decision'; END IF;
END;
$$;
-- User A starts with two rows (one seeded for integration and one submitted via
-- authenticated RLS). Six more are allowed; the ninth total submission is refused.
DO $$
DECLARE i integer;
DECLARE rejected boolean := false;
BEGIN
  FOR i IN 1..6 LOOP
    INSERT INTO public.answer_review_proposals (submitted_by, category, answer_excerpt)
    VALUES ('00000000-0000-4000-8000-000000000001', 'other', 'Rate limit test proposal ' || i);
  END LOOP;
  BEGIN
    INSERT INTO public.answer_review_proposals (submitted_by, category, answer_excerpt)
    VALUES ('00000000-0000-4000-8000-000000000001', 'other', 'This ninth proposal must be refused.');
  EXCEPTION WHEN SQLSTATE 'P0001' THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'answer review submission rate limit did not refuse the ninth proposal'; END IF;
  -- Backdating the ninth record must NOT evade the database rate limiter.
  rejected := false;
  BEGIN
    INSERT INTO public.answer_review_proposals (submitted_by, category, answer_excerpt, created_at)
    VALUES ('00000000-0000-4000-8000-000000000001', 'other', 'Backdated bypass attempt', '2001-01-01');
  EXCEPTION WHEN SQLSTATE 'P0001' THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'backdated review proposal bypassed the hourly limit'; END IF;
END;
$$;
RESET ROLE;

-- An explicitly provisioned active reviewer can see the queue and append a
-- disposition. UPDATE/DELETE permissions are absent so submitted rows/actions
-- remain an append-only audit trail.
SET LOCAL ROLE authenticated;
-- SET ROLE does not update custom Supabase JWT claims in this disposable SQL session.
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
DO $$
DECLARE visible_count integer;
BEGIN
  SELECT count(*) INTO visible_count FROM public.answer_review_proposals;
  IF visible_count <> 9 THEN
    RAISE EXCEPTION 'active reviewer expected all 9 proposals, saw %', visible_count;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.answer_reviewers WHERE user_id = auth.uid() AND active) THEN
    RAISE EXCEPTION 'reviewer membership was not visible to its own account';
  END IF;
END;
$$;
INSERT INTO public.answer_review_actions (proposal_id, reviewer_id, decision, reviewer_note, created_at)
VALUES ('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'approved_for_editorial_follow_up', 'Editorial follow-up only; not published.', '2001-01-01');
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.answer_review_actions
    WHERE proposal_id = '30000000-0000-4000-8000-000000000001'
      AND created_at > clock_timestamp() - interval '1 minute'
  ) THEN RAISE EXCEPTION 'review decision accepted a forged client timestamp'; END IF;
END;
$$;
-- Reviewer-authored editorial text is an immutable private draft, not a live response.
INSERT INTO public.answer_review_edit_drafts (proposal_id, reviewer_id, proposed_text, rationale, created_at)
VALUES ('30000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002',
        'Corrected wording proposed for independent Islamic source review.',
        'Check original source and language before use.', '2001-01-01');
DO $$
DECLARE rejected boolean := false;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.answer_review_edit_drafts
     WHERE created_at > clock_timestamp() - interval '1 minute') THEN
    RAISE EXCEPTION 'editorial draft accepted forged client timestamp';
  END IF;
  BEGIN
    INSERT INTO public.answer_review_edit_drafts (proposal_id, reviewer_id, proposed_text)
    VALUES ('30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002',
            'Reviewer must not edit their own submitted proposal.');
  EXCEPTION WHEN insufficient_privilege THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'reviewer was able to draft an edit for their own proposal'; END IF;
END;
$$;
DO $$
DECLARE rejected boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.answer_review_actions (proposal_id, reviewer_id, decision)
    VALUES ('30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'approved_for_editorial_follow_up');
  EXCEPTION WHEN insufficient_privilege THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'reviewer was able to approve their own proposal'; END IF;
END;
$$;
RESET ROLE;

-- Submitters can see decisions on their own reports, but not other accounts' rows.
SET LOCAL ROLE authenticated;
-- SET ROLE does not update custom Supabase JWT claims in this disposable SQL session.
SELECT set_config('request.jwt.claim.role', 'authenticated', true);
SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
DO $$
DECLARE proposal_count integer;
DECLARE action_count integer;
BEGIN
  SELECT count(*) INTO proposal_count FROM public.answer_review_proposals;
  SELECT count(*) INTO action_count FROM public.answer_review_actions;
  IF proposal_count <> 8 THEN RAISE EXCEPTION 'submitter should still see only their 8 proposals, got %', proposal_count; END IF;
  IF action_count <> 1 THEN RAISE EXCEPTION 'submitter should see decision on their own proposal, got %', action_count; END IF;
  IF (SELECT count(*) FROM public.answer_review_edit_drafts) <> 0 THEN
    RAISE EXCEPTION 'unprivileged submitter could read unpublished reviewer edits';
  END IF;
END;
$$;
RESET ROLE;

-- The server-only rate-limit RPC accepts both HMAC namespaces, rejects raw
-- identifiers, and retains bounded stale-row cleanup.
SET LOCAL ROLE service_role;
-- SET ROLE does not update custom Supabase JWT claims in this disposable SQL session.
SELECT set_config('request.jwt.claim.role', 'service_role', true);
DO $
DECLARE
  rejected boolean := false;
  first_count integer;
  second_count integer;
  account_count integer;
  bucket bigint := (floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint / 60000) * 60000;
BEGIN
  BEGIN
    PERFORM public.increment_rate_limit('203.0.113.7', bucket);
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'rate-limit RPC accepted a raw IP identifier'; END IF;

  rejected := false;
  BEGIN
    PERFORM public.increment_rate_limit('account-hmac-v1:bad', bucket);
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'rate-limit RPC accepted a malformed account-HMAC identifier'; END IF;

  first_count := public.increment_rate_limit('ip-hmac-v1:' || repeat('a', 64), bucket);
  second_count := public.increment_rate_limit('ip-hmac-v1:' || repeat('a', 64), bucket);
  IF first_count <> 1 OR second_count <> 2 THEN
    RAISE EXCEPTION 'IP-HMAC counter failed: got % then %', first_count, second_count;
  END IF;

  account_count := public.increment_rate_limit('account-hmac-v1:' || repeat('b', 64), bucket);
  IF account_count <> 1 THEN
    RAISE EXCEPTION 'account-HMAC counter failed: got %', account_count;
  END IF;

  IF has_function_privilege('anon', 'public.increment_rate_limit(text, bigint)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.increment_rate_limit(text, bigint)', 'EXECUTE')
     OR NOT has_function_privilege('service_role', 'public.increment_rate_limit(text, bigint)', 'EXECUTE') THEN
    RAISE EXCEPTION 'rate-limit RPC execute grants are not service-role only';
  END IF;

  INSERT INTO public.rate_limit_windows (identifier, window_start, request_count)
  SELECT 'ip-hmac-v1:' || lpad(to_hex(g), 64, '0'), bucket - 180000, 1
  FROM generate_series(1, 501) AS g;
  PERFORM public.increment_rate_limit('ip-hmac-v1:' || repeat('c', 64), bucket);
  IF (SELECT count(*) FROM public.rate_limit_windows WHERE window_start < bucket - 120000) <> 1 THEN
    RAISE EXCEPTION 'rate-limit stale cleanup did not remove exactly 500 of 501 rows';
  END IF;
END;
$;
RESET ROLE;


-- Community alerts are visible only when published, current and source-verified.
SET LOCAL ROLE service_role;
-- SET ROLE does not update custom Supabase JWT claims in this disposable SQL session.
SELECT set_config('request.jwt.claim.role', 'service_role', true);
INSERT INTO public.community_alerts (
  id, alert_type, title, body, status, source_label,
  source_verified_at, published_at, starts_at, expires_at
) VALUES
  ('20000000-0000-4000-8000-000000000001', 'traffic', 'Visible test advisory',
   'A test traffic advisory.', 'published', 'Test moderator', now(), now(), now() - interval '1 minute', now() + interval '1 day'),
  ('20000000-0000-4000-8000-000000000002', 'janazah', 'Draft test notice',
   'This draft must remain private.', 'draft', NULL, NULL, NULL, NULL, NULL),
  ('20000000-0000-4000-8000-000000000003', 'parking', 'Expired test notice',
   'This expired notice must be hidden.', 'published', 'Test moderator', now(), now() - interval '2 days', now() - interval '2 days', now() - interval '1 day'),
  ('20000000-0000-4000-8000-000000000004', 'community', 'Future publication test',
   'This future notice must be hidden.', 'published', 'Test moderator', now(), now() + interval '1 day', now(), now() + interval '2 days'),
  ('20000000-0000-4000-8000-000000000005', 'community', 'Future start test',
   'This future-start notice must be hidden.', 'published', 'Test moderator', now(), now(), now() + interval '1 day', now() + interval '2 days');
DO $$
DECLARE rejected boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.community_alerts (alert_type, title, body, status, published_at)
    VALUES ('janazah', 'Unverified test notice', 'This should be rejected.', 'published', now());
  EXCEPTION WHEN check_violation THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'database accepted a published alert without verified source metadata'; END IF;
END;
$$;
RESET ROLE;

SET LOCAL ROLE anon;
-- SET ROLE does not update custom Supabase JWT claims in this disposable SQL session.
SELECT set_config('request.jwt.claim.role', 'anon', true);
DO $$
DECLARE visible_count integer;
DECLARE rejected boolean := false;
BEGIN
  SELECT count(*) INTO visible_count FROM public.community_alerts
  WHERE id IN (
    '20000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000005'
  );
  IF visible_count <> 1 THEN
    RAISE EXCEPTION 'community alert visibility failed: expected 1 visible test row, saw %', visible_count;
  END IF;
  BEGIN
    INSERT INTO public.community_alerts (alert_type, title, body)
    VALUES ('traffic', 'Unauthorised insert', 'This must fail.');
  EXCEPTION WHEN insufficient_privilege THEN rejected := true;
  END;
  IF NOT rejected THEN RAISE EXCEPTION 'anonymous user was able to insert a community alert'; END IF;
END;
$$;
RESET ROLE;

-- Deleting a reviewer anonymises, but does not erase, their append-only decision
-- on another submitter's proposal. Submitter A can still see that audit event.
RESET ROLE;
DELETE FROM auth.users WHERE id = '00000000-0000-4000-8000-000000000002';
DO $$
DECLARE preserved_count integer;
DECLARE anonymous_count integer;
BEGIN
  SELECT count(*), count(*) FILTER (WHERE reviewer_id IS NULL)
    INTO preserved_count, anonymous_count
  FROM public.answer_review_actions
  WHERE proposal_id = '30000000-0000-4000-8000-000000000001';
  IF preserved_count <> 1 OR anonymous_count <> 1 THEN
    RAISE EXCEPTION 'review audit decision should survive reviewer deletion with a null reviewer id: rows %, anonymised %', preserved_count, anonymous_count;
  END IF;
  IF (SELECT count(*) FROM public.answer_review_edit_drafts
      WHERE reviewer_id IS NULL AND proposal_id = '30000000-0000-4000-8000-000000000001') <> 1 THEN
    RAISE EXCEPTION 'reviewer account deletion erased an immutable editorial draft';
  END IF;
END;
$$;
RESET ROLE;


-- v99: shared daily model budget is reserved atomically and is inaccessible
-- through public REST roles. This runs only on disposable PostgreSQL in CI.
DO $$
BEGIN
  IF has_table_privilege('anon', 'public.ai_provider_daily_budget', 'SELECT')
    OR has_table_privilege('authenticated', 'public.ai_provider_daily_budget', 'INSERT')
    OR has_function_privilege('anon', 'public.reserve_ai_provider_daily_call()', 'EXECUTE')
    OR has_function_privilege('authenticated', 'public.reserve_ai_provider_daily_call()', 'EXECUTE')
  THEN
    RAISE EXCEPTION 'Public role can query, mutate or reserve paid model quota';
  END IF;
END;
$$;
SET LOCAL ROLE service_role;
-- SET ROLE does not update custom Supabase JWT claims in this disposable SQL session.
SELECT set_config('request.jwt.claim.role', 'service_role', true);
DO $$
DECLARE
  n integer;
  i integer;
BEGIN
  IF NOT has_function_privilege('service_role', 'public.reserve_ai_provider_daily_call()', 'EXECUTE') THEN
    RAISE EXCEPTION 'service role cannot reserve paid-model calls';
  END IF;
  n := public.reserve_ai_provider_daily_call();
  IF n <> 1 THEN RAISE EXCEPTION 'first provider reservation was %, expected 1', n; END IF;
  FOR i IN 2..500 LOOP
    n := public.reserve_ai_provider_daily_call();
    IF n <> i THEN
      RAISE EXCEPTION 'quota count mismatch: got %, expected %', n, i;
    END IF;
  END LOOP;
  n := public.reserve_ai_provider_daily_call();
  IF n <> 501 THEN RAISE EXCEPTION 'provider quota did not close after 500 calls: %', n; END IF;
  n := public.reserve_ai_provider_daily_call();
  IF n <> 501 THEN RAISE EXCEPTION 'denied budget counter did not saturate: %', n; END IF;
END;
$$;
RESET ROLE;

-- v110: shared account deletion guard is service-role only and fails closed
-- on missing permissions. An actual runtime Postgres transaction is required
-- to verify atomicity; this script runs only against disposable local DB.
RESET ROLE;
DO $$
BEGIN
  IF has_table_privilege('anon', 'public.account_deletion_attempt_windows', 'SELECT')
    OR has_table_privilege('authenticated', 'public.account_deletion_attempt_windows', 'INSERT')
    OR has_function_privilege('anon', 'public.reserve_account_deletion_attempt(uuid)', 'EXECUTE')
    OR has_function_privilege('authenticated', 'public.reserve_account_deletion_attempt(uuid)', 'EXECUTE')
  THEN RAISE EXCEPTION 'Public role can access account deletion attempt guard'; END IF;
END;
$$;
INSERT INTO auth.users (id, raw_user_meta_data) VALUES
  ('00000000-0000-4000-8000-000000000003', '{"display_name":"Test User C","age_category":"adults"}'::jsonb);
SET LOCAL ROLE service_role;
-- SET ROLE does not update custom Supabase JWT claims in this disposable SQL session.
SELECT set_config('request.jwt.claim.role', 'service_role', true);
DO $$
DECLARE
  i integer;
  n integer;
  first_account uuid := '00000000-0000-4000-8000-000000000001';
  second_account uuid := '00000000-0000-4000-8000-000000000003';
BEGIN
  IF NOT has_function_privilege('service_role', 'public.reserve_account_deletion_attempt(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Service role cannot reserve deletion attempt';
  END IF;
  FOR i IN 1..6 LOOP
    n := public.reserve_account_deletion_attempt(first_account);
    IF n <> i THEN RAISE EXCEPTION 'Deletion guard count %, expected %', n, i; END IF;
  END LOOP;
  n := public.reserve_account_deletion_attempt(first_account);
  IF n <> 6 THEN RAISE EXCEPTION 'Deletion guard did not saturate: %', n; END IF;

  -- A second verified user starts their own independent window.
  n := public.reserve_account_deletion_attempt(second_account);
  IF n <> 1 THEN RAISE EXCEPTION 'Deletion guard improperly shared user counters'; END IF;

  -- Moving an existing window beyond ten minutes resets it on next use.
  UPDATE public.account_deletion_attempt_windows
  SET window_started_at = clock_timestamp() - interval '11 minutes'
  WHERE account_id = first_account;
  n := public.reserve_account_deletion_attempt(first_account);
  IF n <> 1 THEN RAISE EXCEPTION 'Expired deletion window did not reset: %', n; END IF;

END;
$$;
RESET ROLE;
-- Actual Auth deletion must remove the private row by FK cascade.
DELETE FROM auth.users WHERE id = '00000000-0000-4000-8000-000000000003';
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.account_deletion_attempt_windows
             WHERE account_id = '00000000-0000-4000-8000-000000000003') THEN
    RAISE EXCEPTION 'Deleted Auth account left a deletion attempt counter';
  END IF;
END;
$$;

ROLLBACK;
