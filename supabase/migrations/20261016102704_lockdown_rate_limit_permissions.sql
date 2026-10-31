/*
-- Lock down rate_limit_windows table and increment_rate_limit RPC

1. Problem
   - get_security_posture reported that rate_limit_windows has
     SELECT/INSERT/UPDATE/DELETE grants to both anon and authenticated
     roles. RLS is enabled with no policies, so access is currently
     denied in practice — but the underlying grants should be revoked
     for defense-in-depth. If RLS were ever accidentally disabled, the
     grants would expose the table.
   - get_security_posture reported that increment_rate_limit has
     execute_roles ["anon", "authenticated"]. The REVOKE in the
     original migration did not remove the default EXECUTE grant that
     PostgreSQL gives to PUBLIC when a function is created. This means
     any anon-key client can call the RPC directly via the REST API,
     incrementing arbitrary rate-limit counters (though they cannot
     read the table due to RLS).

2. Changes
   - REVOKE all DML privileges on rate_limit_windows FROM anon,
     authenticated, and PUBLIC.
   - REVOKE EXECUTE on increment_rate_limit FROM PUBLIC, anon,
     and authenticated.
   - GRANT EXECUTE to the service_role explicitly (the edge function
     uses the service role key, which bypasses RLS and now has
     explicit EXECUTE permission).

3. Security
   - After these changes, only the service role can read, write, or
     call the rate-limit infrastructure. Anon and authenticated roles
     have no access at all.
*/

-- Revoke all table privileges from anon, authenticated, and PUBLIC
REVOKE ALL ON TABLE rate_limit_windows FROM anon;
REVOKE ALL ON TABLE rate_limit_windows FROM authenticated;
REVOKE ALL ON TABLE rate_limit_windows FROM PUBLIC;

-- Revoke EXECUTE on the RPC from PUBLIC, anon, and authenticated
REVOKE EXECUTE ON FUNCTION public.increment_rate_limit(text, bigint) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.increment_rate_limit(text, bigint) FROM anon;
REVOKE EXECUTE ON FUNCTION public.increment_rate_limit(text, bigint) FROM authenticated;

-- Explicitly grant EXECUTE to service_role (used by the edge function)
GRANT EXECUTE ON FUNCTION public.increment_rate_limit(text, bigint) TO service_role;
