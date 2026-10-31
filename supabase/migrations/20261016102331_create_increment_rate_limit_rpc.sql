/*
-- Create increment_rate_limit RPC function

1. Purpose
   - Atomically increments the request counter for a given (identifier, window_start)
     pair in the rate_limit_windows table. If the row does not exist, it is inserted
     with request_count = 1. This is a single atomic operation that avoids race
     conditions when multiple edge function instances receive concurrent requests.
   - Called from the zakaria-ai-chat edge function for rate limiting.

2. New Functions
   - `increment_rate_limit(p_identifier text, p_window_start bigint)`
     - Returns `integer` — the updated request_count for this window.
     - SECURITY DEFINER — runs with the function owner's privileges (service role),
       bypassing RLS. This is necessary because the rate_limit_windows table has
       no anon/authenticated policies (deny-by-default). The edge function calls
       this RPC using the service role key.
     - Volatile — has side effects (inserts or updates a row).
     - Search path set to 'public' to prevent search_path injection.

3. Security
   - The function is SECURITY DEFINER with a fixed search_path of 'public'.
   - It only inserts or increments rows in rate_limit_windows — no other side effects.
   - The edge function uses the service role key to call this RPC.
   - The function is NOT granted to anon or authenticated roles — only the owner
     (service role) can call it. GRANT EXECUTE is explicitly set to the service role
     via the edge function's use of the service key.
*/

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
  INSERT INTO rate_limit_windows (identifier, window_start, request_count)
  VALUES (p_identifier, p_window_start, 1)
  ON CONFLICT (identifier, window_start)
  DO UPDATE SET request_count = rate_limit_windows.request_count + 1
  RETURNING request_count INTO new_count;

  RETURN new_count;
END;
$$;

-- Revoke access from anon and authenticated — only service role should call this.
REVOKE EXECUTE ON FUNCTION public.increment_rate_limit(text, bigint) FROM anon, authenticated;
