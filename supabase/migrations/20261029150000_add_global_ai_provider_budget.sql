/*
 * Zakaria AI v99 — server-enforced daily paid-model request cap.
 * Independent of source-only Qur'an/hadith lookups and the per-client limit.
 * This is a quota for *attempted provider requests*, not a token-accurate bill.
 * Deploy this migration before deploying the Edge handler that requires it.
 *
 * The cap is intentionally a fixed, reviewable database policy: 500 provider
 * calls per UTC day across all visitors. Change only through reviewed SQL.
 */
CREATE TABLE IF NOT EXISTS public.ai_provider_daily_budget (
  usage_day date PRIMARY KEY,
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count BETWEEN 0 AND 501),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_provider_daily_budget ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ai_provider_daily_budget FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ai_provider_daily_budget TO service_role;

CREATE OR REPLACE FUNCTION public.reserve_ai_provider_daily_call()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  utc_day date := (clock_timestamp() AT TIME ZONE 'UTC')::date;
  updated_count integer;
BEGIN
  -- PostgreSQL's unique-index conflict handling serialises simultaneous
  -- increments. LEAST saturates at 501; 1..500 are reserved, 501 is denied.
  INSERT INTO public.ai_provider_daily_budget (usage_day, request_count, updated_at)
  VALUES (utc_day, 1, clock_timestamp())
  ON CONFLICT (usage_day)
  DO UPDATE SET
    request_count = LEAST(public.ai_provider_daily_budget.request_count + 1, 501),
    updated_at = clock_timestamp()
  RETURNING request_count INTO updated_count;

  -- Operational counters are not user data; retain at most seven UTC days.
  DELETE FROM public.ai_provider_daily_budget
  WHERE usage_day < utc_day - 7;
  RETURN updated_count;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.reserve_ai_provider_daily_call() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_ai_provider_daily_call() TO service_role;
