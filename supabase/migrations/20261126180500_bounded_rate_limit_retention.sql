/*
 * RC91 — bounded retention for the shared AI rate-limit counters.
 *
 * Keep the established privacy boundary: the RPC accepts only keyed,
 * pseudonymous HMAC identifiers. IP identifiers remain valid for older
 * callers; the authenticated handler uses the separate account-HMAC domain.
 * Raw IP addresses, account UUIDs, emails and other caller-supplied strings
 * are never accepted as rate-limit keys.
 *
 * Retain the existing minute-aligned window contract and two-minute cleanup
 * horizon. The indexed delete is capped at 500 rows per invocation so a
 * normal request cannot trigger an unbounded table delete.
 *
 * The RPC remains SECURITY DEFINER with a fixed pg_catalog-first search_path.
 * Only service_role may execute it.
 */

CREATE INDEX IF NOT EXISTS rate_limit_windows_window_start_idx
  ON public.rate_limit_windows (window_start);

CREATE OR REPLACE FUNCTION public.increment_rate_limit(
  p_identifier text,
  p_window_start bigint
) RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $$
DECLARE
  new_count integer;
BEGIN
  IF p_identifier IS NULL
     OR p_identifier !~ '^(ip|account)-hmac-v1:[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Invalid pseudonymous rate-limit identifier'
      USING ERRCODE = 'check_violation';
  END IF;

  IF p_window_start IS NULL
     OR p_window_start < 0
     OR p_window_start % 60000 <> 0
     OR p_window_start > floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint + 60000 THEN
    RAISE EXCEPTION 'Invalid rate-limit window'
      USING ERRCODE = 'check_violation';
  END IF;

  -- Bounded cleanup preserves the existing two-minute retention horizon.
  WITH stale_rows AS (
    SELECT ctid
    FROM public.rate_limit_windows
    WHERE window_start < p_window_start - 120000
    ORDER BY window_start
    LIMIT 500
  )
  DELETE FROM public.rate_limit_windows AS target
  USING stale_rows
  WHERE target.ctid = stale_rows.ctid;

  INSERT INTO public.rate_limit_windows (identifier, window_start, request_count)
  VALUES (p_identifier, p_window_start, 1)
  ON CONFLICT (identifier, window_start)
  DO UPDATE SET request_count = public.rate_limit_windows.request_count + 1
  RETURNING request_count INTO new_count;

  RETURN new_count;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.increment_rate_limit(text, bigint) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.increment_rate_limit(text, bigint) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_rate_limit(text, bigint) TO service_role;
