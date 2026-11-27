/*
  Privacy hardening for public chat rate-limit records.

  DEPLOYMENT ORDER: deploy the Edge Function code that sends `ip-hmac-v1:<hex>`
  identifiers before applying this migration. The old function sends raw IP
  identifiers and will fail closed after the RPC begins requiring HMAC IDs.

  Raw addresses are not needed for enforcement. The Edge Function computes a
  keyed HMAC using the server-only service-role key; this table stores only the
  pseudonymous identifier. Existing raw-address rows are ephemeral rate-limit
  state, not product data, so remove them during this migration.
*/

CREATE INDEX IF NOT EXISTS rate_limit_windows_window_start_idx
  ON public.rate_limit_windows (window_start);

DELETE FROM public.rate_limit_windows
WHERE identifier !~ '^ip-hmac-v1:[0-9a-f]{64}$';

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
  IF p_identifier IS NULL OR p_identifier !~ '^ip-hmac-v1:[0-9a-f]{64}$' THEN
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

  INSERT INTO public.rate_limit_windows (identifier, window_start, request_count)
  VALUES (p_identifier, p_window_start, 1)
  ON CONFLICT (identifier, window_start)
  DO UPDATE SET request_count = public.rate_limit_windows.request_count + 1
  RETURNING request_count INTO new_count;

  -- Rate-limit counters are operational state, not an activity history.
  -- Retain only recent windows; indexed cleanup bounds personal-data exposure
  -- and prevents this table from growing forever on an active deployment.
  DELETE FROM public.rate_limit_windows
  WHERE window_start < p_window_start - 120000;

  RETURN new_count;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.increment_rate_limit(text, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_rate_limit(text, bigint) TO service_role;
