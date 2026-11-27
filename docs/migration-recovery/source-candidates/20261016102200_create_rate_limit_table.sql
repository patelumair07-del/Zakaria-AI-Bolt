/*
-- Create rate_limit_windows table

1. Purpose
   - Shared, durable rate-limit counter store for the zakaria-ai-chat
     edge function. Supabase Edge Functions run on isolated instances
     that do NOT share memory, so in-memory counters cannot be used for
     rate limiting. This table is the only reliable shared state.
   - Uses a fixed-window algorithm: each (identifier, window_start) row
     tracks how many requests a given client made within a time window.

2. New Tables
   - `rate_limit_windows`
     - `identifier` (text, not null) — IP address or anon-key hash
     - `window_start` (bigint, not null) — epoch milliseconds at window start
     - `request_count` (int, not null, default 1) — requests in this window
     - `created_at` (timestamptz, default now()) — row creation time
     - Primary key: (identifier, window_start) — one row per client per window

3. Security
   - RLS is enabled but all policies deny access. This table is ONLY
     accessed server-side via the service role key from the edge function.
     The anon and authenticated roles have NO access — no SELECT, INSERT,
     UPDATE, or DELETE policies are created. The service role bypasses RLS.

4. Maintenance
   - Old rows should be periodically cleaned up. A pg_cron job can
     delete rows older than the window duration. For now, rows are
     small and naturally age out — cleanup can be added later.
*/

CREATE TABLE IF NOT EXISTS rate_limit_windows (
  identifier text NOT NULL,
  window_start bigint NOT NULL,
  request_count int NOT NULL DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  PRIMARY KEY (identifier, window_start)
);

ALTER TABLE rate_limit_windows ENABLE ROW LEVEL SECURITY;
