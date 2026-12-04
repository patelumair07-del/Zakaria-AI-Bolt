/*
  Privacy hardening for public chat rate-limit records.

  The Edge Function sends keyed, fixed-length HMAC identifiers. Both the
  network-origin and authenticated-account namespaces are supported:
  ip-hmac-v1:<64 lowercase hex>
  account-hmac-v1:<64 lowercase hex>

  Raw addresses are not needed for enforcement. Invalid legacy identifiers are
  ephemeral operational state and are removed; valid account-HMAC rows are
  preserved. Runtime cleanup is bounded to 500 stale rows per invocation.
*/

CREATE INDEX IF NOT EXISTS rate_limit_windows_window_start_idx
  ON public.rate_limit_windows (window_start);

DELETE FROM public.rate_limit_windows
WHERE identifier !~ '^(ip|account)-hmac-v1:[0-9a-f]{64}$';

CREATE OR REPLACE FUNCTION public.increment_rate_limit(
  p_identifier text,
  p_window_start bigint
) RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  new_count integer;
BEGIN
  IF p_identifier IS NULL
     OR p_identifier !~ '^(ip|account)-hmac-v1:[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'invalid pseudonymous rate-limit identifier'
      USING ERRCODE = 'check_violation';
  END IF;

  IF p_window_start IS NULL
    OR p_window_start < 0
    OR p_window_start % 60000 <> 0
    OR p_window_start > floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint + 60000
  THEN
    RAISE EXCEPTION 'invalid rate-limit window start'
      USING ERRCODE = 'check_violation';
  END IF;

  -- Keep the deployed two-minute retention horizon without an unbounded delete.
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

REVOKE EXECUTE ON FUNCTION public.increment_rate_limit(text, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_rate_limit(text, bigint) TO service_role;
