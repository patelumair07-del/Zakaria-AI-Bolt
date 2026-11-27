/*
 * Zakaria AI v110: atomic per-user account-deletion attempt reservation.
 * Install BEFORE deploying v110 Edge handler. Missing RPC makes deletion fail
 * closed with 503, not fall back to an in-memory Map.
 * Store only authenticated Auth user UUID (no password, IP, or raw JWT).
 * Foreign key cascades on actual Auth account deletion; stale failed-attempt
 * counters are opportunistically purged on further calls after one day.
 * A scheduled cleanup is needed for strict inactivity-based retention limits.
 */
CREATE TABLE IF NOT EXISTS public.account_deletion_attempt_windows (
  account_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  window_started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  attempt_count integer NOT NULL DEFAULT 1 CHECK (attempt_count BETWEEN 1 AND 6)
);

ALTER TABLE public.account_deletion_attempt_windows ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.account_deletion_attempt_windows FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.account_deletion_attempt_windows TO service_role;

CREATE OR REPLACE FUNCTION public.reserve_account_deletion_attempt(p_account_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  request_at timestamptz := clock_timestamp();
  reserved_count integer;
BEGIN
  IF p_account_id IS NULL THEN
    RAISE EXCEPTION 'Account deletion reservation requires a verified user ID';
  END IF;
  -- Unique-index conflict handling serialises concurrent reservations even
  -- across separate Edge instances; the counter saturates at six (denied).
  -- Each account's window begins with their first attempt and lasts ten minutes.
  INSERT INTO public.account_deletion_attempt_windows AS w (
    account_id, window_started_at, attempt_count
  ) VALUES (p_account_id, request_at, 1)
  ON CONFLICT (account_id) DO UPDATE SET
    attempt_count = CASE
      WHEN w.window_started_at <= request_at - interval '10 minutes' THEN 1
      ELSE LEAST(w.attempt_count + 1, 6)
    END,
    window_started_at = CASE
      WHEN w.window_started_at <= request_at - interval '10 minutes' THEN request_at
      ELSE w.window_started_at
    END
  RETURNING attempt_count INTO reserved_count;

  DELETE FROM public.account_deletion_attempt_windows
  WHERE window_started_at < request_at - interval '1 day';
  RETURN reserved_count;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.reserve_account_deletion_attempt(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_account_deletion_attempt(uuid) TO service_role;
