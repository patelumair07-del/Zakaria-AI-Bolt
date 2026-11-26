/*
 * RC91 — bounded retention for the shared AI rate-limit counters.
 *
 * The original rate_limit_windows table had no cleanup path. Fixed-window
 * rows therefore accumulated indefinitely, including rows for inactive
 * accounts. This migration adds an index for bounded stale-row selection and
 * prunes at most 500 rows older than 24 hours on each successful RPC call.
 *
 * The prune is deliberately bounded so normal chat traffic cannot trigger an
 * unbounded table delete. A later scheduled maintenance job may remove the
 * remaining backlog during quiet periods; this change does not require pg_cron.
 *
 * The RPC remains SECURITY DEFINER with a fixed search_path. Only service_role
 * may execute it. No edge function or database deployment is performed here.
 */

CREATE INDEX IF NOT EXISTS rate_limit_windows_window_start_idx
  ON public.rate_limit_windows (window_start);

CREATE OR REPLACE FUNCTION public.increment_rate_limit(
  p_identifier text,
  p_window_start bigint
) RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  new_count integer;
BEGIN
  IF p_identifier IS NULL OR length(p_identifier) < 1 OR length(p_identifier) > 128
     OR p_window_start IS NULL OR p_window_start <= 0 THEN
    RAISE EXCEPTION 'Invalid rate-limit key or window';
  END IF;

  -- Opportunistic bounded retention: never delete more than 500 rows per call.
  WITH stale_rows AS (
    SELECT ctid
    FROM public.rate_limit_windows
    WHERE window_start < p_window_start - 86400000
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
