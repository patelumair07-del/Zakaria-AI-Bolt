-- Read-only catalog assertions for candidate-core-baseline.sql.
-- Run only after the candidate has been applied to a disposable Supabase-compatible
-- PostgreSQL database. This file does not insert, update or delete application data.

DO $assert$
DECLARE
  expected_tables text[] := ARRAY[
    'account_deletion_attempt_windows',
    'ai_provider_daily_budget',
    'answer_review_actions',
    'answer_review_edit_drafts',
    'answer_review_proposals',
    'answer_reviewers',
    'community_alerts',
    'rate_limit_windows',
    'saved_conversations',
    'user_profiles'
  ];
  actual_tables text[];
  sorted_expected_tables text[];
  actual_rls_count integer;
  actual_policy_count integer;
  actual_public_trigger_count integer;
BEGIN
  SELECT array_agg(c.relname ORDER BY c.relname)
    INTO actual_tables
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'r'
    AND c.relname = ANY(expected_tables);

  SELECT array_agg(item ORDER BY item) INTO sorted_expected_tables
  FROM unnest(expected_tables) AS expected(item);

  IF actual_tables IS DISTINCT FROM sorted_expected_tables THEN
    RAISE EXCEPTION 'Core table set mismatch. Expected %, got %', expected_tables, actual_tables;
  END IF;

  SELECT count(*) INTO actual_rls_count
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'r'
    AND c.relname = ANY(expected_tables)
    AND c.relrowsecurity
    AND NOT c.relforcerowsecurity;

  IF actual_rls_count <> cardinality(expected_tables) THEN
    RAISE EXCEPTION 'Expected RLS enabled (not forced) on all ten core tables; got %', actual_rls_count;
  END IF;

  SELECT count(*) INTO actual_policy_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = ANY(expected_tables);

  IF actual_policy_count <> 16 THEN
    RAISE EXCEPTION 'Expected 16 application RLS policies; got %', actual_policy_count;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('rate_limit_windows','ai_provider_daily_budget','account_deletion_attempt_windows')
  ) THEN
    RAISE EXCEPTION 'Server-only counter tables must not have client-facing RLS policies';
  END IF;

  SELECT count(*) INTO actual_public_trigger_count
  FROM pg_trigger t
  JOIN pg_class c ON c.oid = t.tgrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND NOT t.tgisinternal
    AND c.relname = ANY(expected_tables);

  IF actual_public_trigger_count <> 9 THEN
    RAISE EXCEPTION 'Expected 9 public application triggers; got %', actual_public_trigger_count;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'auth'
      AND c.relname = 'users'
      AND t.tgname = 'zakaria_auth_signup_age_gate'
      AND NOT t.tgisinternal
  ) THEN
    RAISE EXCEPTION 'Missing auth.users signup age-gate trigger';
  END IF;

  IF has_function_privilege('anon', 'public.increment_rate_limit(text,bigint)', 'EXECUTE')
    OR has_function_privilege('authenticated', 'public.increment_rate_limit(text,bigint)', 'EXECUTE')
    OR NOT has_function_privilege('service_role', 'public.increment_rate_limit(text,bigint)', 'EXECUTE') THEN
    RAISE EXCEPTION 'increment_rate_limit execution grants do not match service-only contract';
  END IF;

  IF has_function_privilege('anon', 'public.reserve_ai_provider_daily_call()', 'EXECUTE')
    OR has_function_privilege('authenticated', 'public.reserve_ai_provider_daily_call()', 'EXECUTE')
    OR NOT has_function_privilege('service_role', 'public.reserve_ai_provider_daily_call()', 'EXECUTE') THEN
    RAISE EXCEPTION 'reserve_ai_provider_daily_call execution grants do not match service-only contract';
  END IF;

  IF has_function_privilege('anon', 'public.reserve_account_deletion_attempt(uuid)', 'EXECUTE')
    OR has_function_privilege('authenticated', 'public.reserve_account_deletion_attempt(uuid)', 'EXECUTE')
    OR NOT has_function_privilege('service_role', 'public.reserve_account_deletion_attempt(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'reserve_account_deletion_attempt execution grants do not match service-only contract';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('increment_rate_limit','reserve_ai_provider_daily_call','reserve_account_deletion_attempt')
      AND (NOT p.prosecdef OR NOT ('search_path=pg_catalog, public' = ANY(p.proconfig)))
  ) THEN
    RAISE EXCEPTION 'Privileged RPC SECURITY DEFINER/search_path settings do not match the expected contract';
  END IF;

  IF has_table_privilege('service_role', 'public.rate_limit_windows', 'INSERT')
    OR has_table_privilege('service_role', 'public.rate_limit_windows', 'UPDATE')
    OR has_table_privilege('service_role', 'public.rate_limit_windows', 'DELETE') THEN
    RAISE EXCEPTION 'service_role must not have direct DML on rate_limit_windows';
  END IF;
END;
$assert$;

SELECT 'core database catalog assertions passed' AS result;
