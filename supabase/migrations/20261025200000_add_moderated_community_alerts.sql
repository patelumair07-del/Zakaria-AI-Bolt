/*
  Moderated local community alerts for Zakaria AI.
  Public clients can read visible published notices only; all writes stay server-side.
  Source verification is a recorded moderation step, not proof that a notice is true.
*/
CREATE TABLE IF NOT EXISTS public.community_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type text NOT NULL CHECK (alert_type IN ('janazah', 'traffic', 'parking', 'community')),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  location_label text CHECK (location_label IS NULL OR char_length(btrim(location_label)) BETWEEN 1 AND 120),
  starts_at timestamptz,
  expires_at timestamptz,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'withdrawn')),
  source_label text CHECK (source_label IS NULL OR char_length(btrim(source_label)) BETWEEN 1 AND 120),
  source_url text CHECK (
    source_url IS NULL OR (
      char_length(source_url) <= 2048
      AND source_url ~ '^https://[^[:space:]]+$'
      AND source_url !~ '^https://[^/@]+@'
    )
  ),
  source_verified_at timestamptz,
  published_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT community_alerts_valid_expiry
    CHECK (expires_at IS NULL OR starts_at IS NULL OR expires_at > starts_at),
  CONSTRAINT community_alerts_published_source
    CHECK (
      status <> 'published' OR (
        published_at IS NOT NULL
        AND source_verified_at IS NOT NULL
        AND source_label IS NOT NULL
        AND char_length(btrim(source_label)) > 0
      )
    )
);

CREATE INDEX IF NOT EXISTS community_alerts_public_feed_idx
  ON public.community_alerts (published_at DESC, created_at DESC)
  WHERE status = 'published';
CREATE INDEX IF NOT EXISTS community_alerts_type_expiry_idx
  ON public.community_alerts (alert_type, expires_at);

ALTER TABLE public.community_alerts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can read visible community alerts" ON public.community_alerts;
CREATE POLICY "Public can read visible community alerts"
  ON public.community_alerts FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    AND published_at <= now()
    AND (starts_at IS NULL OR starts_at <= now())
    AND (expires_at IS NULL OR expires_at > now())
  );

REVOKE ALL ON TABLE public.community_alerts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.community_alerts TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.community_alerts TO service_role;

CREATE OR REPLACE FUNCTION public.community_alerts_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
  NEW.updated_at := clock_timestamp();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.community_alerts_touch_updated_at() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS community_alerts_set_updated_at ON public.community_alerts;
CREATE TRIGGER community_alerts_set_updated_at
  BEFORE UPDATE ON public.community_alerts
  FOR EACH ROW EXECUTE FUNCTION public.community_alerts_touch_updated_at();
