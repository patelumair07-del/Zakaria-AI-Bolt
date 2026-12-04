-- Zakaria AI core database baseline candidate
-- Reconstructed from read-only PostgreSQL catalog inspection of production
-- project xuibdmkeuuildziobylk on 2026-12-04.
--
-- IMPORTANT:
--   * This is NOT a Supabase migration and is deliberately outside supabase/migrations/.
--   * It has NOT been executed or tested.
--   * Apply only to a disposable Supabase-compatible PostgreSQL instance after review.
--   * Do not run against development or production.
--   * This restores the ten confirmed application tables only; the three optional
--     personal-record / review-draft / encrypted-vault tables are intentionally absent.
--   * The production ensure_rls event trigger is not recreated here: event-trigger
--     creation privileges and lifecycle need a separate platform-specific decision.
--     Every table below receives explicit ENABLE ROW LEVEL SECURITY instead.
--
-- Catalog reconstruction is not a substitute for a clean-room test. In particular,
-- verify the source URL regex constraints, role ACLs, auth trigger and SECURITY DEFINER
-- behaviour on the disposable target before converting this candidate into migrations.

BEGIN;

-- 1. Core tables and exact observed column/default/constraint contracts.

CREATE TABLE public.user_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  age_category text,
  CONSTRAINT user_profiles_display_name_check
    CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 80),
  CONSTRAINT user_profiles_age_category_check
    CHECK (age_category IS NULL OR age_category = ANY (ARRAY['teens','youth','adults','middle-aged','elderly']::text[]))
);

CREATE TABLE public.saved_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'New conversation',
  messages jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT saved_conversations_title_check
    CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  CONSTRAINT saved_conversations_messages_check
    CHECK (CASE WHEN jsonb_typeof(messages) = 'array' THEN jsonb_array_length(messages) <= 100 ELSE false END)
);

CREATE TABLE public.community_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  location_label text,
  starts_at timestamptz,
  expires_at timestamptz,
  status text NOT NULL DEFAULT 'draft',
  source_label text,
  source_url text,
  source_verified_at timestamptz,
  published_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT community_alerts_alert_type_check
    CHECK (alert_type = ANY (ARRAY['janazah','traffic','parking','community']::text[])),
  CONSTRAINT community_alerts_title_check
    CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  CONSTRAINT community_alerts_body_check
    CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  CONSTRAINT community_alerts_location_label_check
    CHECK (location_label IS NULL OR char_length(btrim(location_label)) BETWEEN 1 AND 120),
  CONSTRAINT community_alerts_status_check
    CHECK (status = ANY (ARRAY['draft','published','withdrawn']::text[])),
  CONSTRAINT community_alerts_source_label_check
    CHECK (source_label IS NULL OR char_length(btrim(source_label)) BETWEEN 1 AND 120),
  CONSTRAINT community_alerts_source_url_check
    CHECK (source_url IS NULL OR (char_length(source_url) <= 2048 AND source_url ~ '^https://[^[:space:]]+$' AND source_url !~ '^https://[^/@]+@')),
  CONSTRAINT community_alerts_published_source
    CHECK (status <> 'published' OR (published_at IS NOT NULL AND source_verified_at IS NOT NULL AND source_label IS NOT NULL AND char_length(btrim(source_label)) > 0)),
  CONSTRAINT community_alerts_valid_expiry
    CHECK (expires_at IS NULL OR starts_at IS NULL OR expires_at > starts_at)
);

CREATE TABLE public.answer_reviewers (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  active boolean NOT NULL DEFAULT true,
  granted_at timestamptz NOT NULL DEFAULT now(),
  granted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE TABLE public.answer_review_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submitted_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL,
  source_kind text,
  source_reference text,
  source_url text,
  answer_excerpt text NOT NULL,
  reviewer_note text,
  suggested_correction text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT answer_review_proposals_category_check
    CHECK (category = ANY (ARRAY['accuracy','citation','personal_ruling','safeguarding','local_information','other']::text[])),
  CONSTRAINT answer_review_proposals_source_kind_check
    CHECK (source_kind IS NULL OR source_kind = ANY (ARRAY['quran-translation','hadith']::text[])),
  CONSTRAINT answer_review_proposals_source_reference_check
    CHECK (source_reference IS NULL OR char_length(btrim(source_reference)) BETWEEN 1 AND 160),
  CONSTRAINT answer_review_proposals_source_url_check
    CHECK (source_url IS NULL OR (char_length(source_url) <= 500 AND source_url = btrim(source_url) AND source_url !~ '[[:space:]]' AND (source_url ~ '^https://api\\.alquran\\.cloud/v1/ayah/[0-9]{1,3}:[0-9]{1,3}/en\\.sahih$' OR source_url ~ '^https://sunnah\\.com/(bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah):[1-9][0-9]{0,5}$'))),
  CONSTRAINT answer_review_proposals_answer_excerpt_check
    CHECK (char_length(btrim(answer_excerpt)) BETWEEN 1 AND 3000),
  CONSTRAINT answer_review_proposals_reviewer_note_check
    CHECK (reviewer_note IS NULL OR char_length(btrim(reviewer_note)) <= 1000),
  CONSTRAINT answer_review_proposals_suggested_correction_check
    CHECK (suggested_correction IS NULL OR char_length(btrim(suggested_correction)) <= 2000),
  CONSTRAINT answer_review_source_pair
    CHECK (
      (source_kind IS NULL AND source_reference IS NULL AND source_url IS NULL)
      OR (source_kind = 'quran-translation' AND source_reference IS NOT NULL AND source_url IS NOT NULL AND source_url LIKE 'https://api.alquran.cloud/%')
      OR (source_kind = 'hadith' AND source_reference IS NOT NULL AND source_url IS NOT NULL AND source_url LIKE 'https://sunnah.com/%')
    )
);

CREATE TABLE public.answer_review_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.answer_review_proposals(id) ON DELETE CASCADE,
  reviewer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decision text NOT NULL,
  reviewer_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT answer_review_actions_decision_check
    CHECK (decision = ANY (ARRAY['approved_for_editorial_follow_up','rejected','changes_requested']::text[])),
  CONSTRAINT answer_review_actions_reviewer_note_check
    CHECK (reviewer_note IS NULL OR char_length(btrim(reviewer_note)) <= 1000)
);

CREATE TABLE public.answer_review_edit_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.answer_review_proposals(id) ON DELETE CASCADE,
  reviewer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  proposed_text text NOT NULL,
  rationale text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT answer_review_edit_drafts_proposed_text_check
    CHECK (char_length(btrim(proposed_text)) BETWEEN 20 AND 5000),
  CONSTRAINT answer_review_edit_drafts_rationale_check
    CHECK (rationale IS NULL OR char_length(btrim(rationale)) <= 1500)
);

CREATE TABLE public.rate_limit_windows (
  identifier text NOT NULL,
  window_start bigint NOT NULL,
  request_count integer NOT NULL DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  PRIMARY KEY (identifier, window_start)
);

CREATE TABLE public.ai_provider_daily_budget (
  usage_day date PRIMARY KEY,
  request_count integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ai_provider_daily_budget_request_count_check
    CHECK (request_count >= 0 AND request_count <= 501)
);

CREATE TABLE public.account_deletion_attempt_windows (
  account_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  window_started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  attempt_count integer NOT NULL DEFAULT 1,
  CONSTRAINT account_deletion_attempt_windows_attempt_count_check
    CHECK (attempt_count >= 1 AND attempt_count <= 6)
);

-- 2. Indexes recovered from production catalog (primary-key indexes are implicit).

CREATE INDEX community_alerts_created_by_idx ON public.community_alerts USING btree (created_by);
CREATE INDEX community_alerts_public_feed_idx ON public.community_alerts USING btree (published_at DESC, created_at DESC) WHERE status = 'published';
CREATE INDEX community_alerts_type_expiry_idx ON public.community_alerts USING btree (alert_type, expires_at);
CREATE INDEX answer_review_proposals_created_idx ON public.answer_review_proposals USING btree (created_at DESC);
CREATE INDEX answer_review_proposals_submitter_created_idx ON public.answer_review_proposals USING btree (submitted_by, created_at DESC);
CREATE INDEX answer_review_actions_proposal_created_idx ON public.answer_review_actions USING btree (proposal_id, created_at DESC);
CREATE INDEX answer_review_actions_reviewer_idx ON public.answer_review_actions USING btree (reviewer_id);
CREATE INDEX answer_review_edit_drafts_proposal_created_idx ON public.answer_review_edit_drafts USING btree (proposal_id, created_at DESC);
CREATE INDEX answer_review_edit_drafts_reviewer_idx ON public.answer_review_edit_drafts USING btree (reviewer_id, created_at DESC);
CREATE INDEX answer_reviewers_granted_by_idx ON public.answer_reviewers USING btree (granted_by);
CREATE INDEX saved_conversations_user_updated_idx ON public.saved_conversations USING btree (user_id, updated_at DESC);
CREATE INDEX rate_limit_windows_window_start_idx ON public.rate_limit_windows USING btree (window_start);

-- 3. Trigger functions and privileged RPCs recovered from production definitions.

CREATE OR REPLACE FUNCTION public.community_alerts_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'pg_catalog'
AS $function$
BEGIN
  NEW.updated_at := clock_timestamp();
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.enforce_saved_conversation_quota()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('zakaria-saved-chat:' || NEW.user_id::text, 0));
  IF (SELECT count(*) FROM public.saved_conversations WHERE user_id = NEW.user_id) >= 20 THEN
    RAISE EXCEPTION 'saved-conversation limit reached (20 per user)' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.validate_saved_conversation_and_touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'pg_catalog'
AS $function$
DECLARE
  item jsonb;
BEGIN
  NEW.updated_at := now();

  IF TG_TABLE_NAME = 'saved_conversations' THEN
    IF jsonb_typeof(NEW.messages) IS DISTINCT FROM 'array' THEN
      RAISE EXCEPTION 'messages must be a JSON array' USING ERRCODE = 'check_violation';
    END IF;

    IF jsonb_array_length(NEW.messages) > 100 THEN
      RAISE EXCEPTION 'a saved conversation may contain at most 100 messages' USING ERRCODE = 'check_violation';
    END IF;

    IF octet_length(NEW.messages::text) > 250000 THEN
      RAISE EXCEPTION 'saved conversation payload is too large' USING ERRCODE = 'check_violation';
    END IF;

    FOR item IN SELECT element FROM jsonb_array_elements(NEW.messages) AS elements(element) LOOP
      IF jsonb_typeof(item) IS DISTINCT FROM 'object'
        OR item - ARRAY['id', 'role', 'content', 'status', 'timestamp', 'source']::text[] <> '{}'::jsonb
        OR jsonb_typeof(item -> 'id') IS DISTINCT FROM 'string'
        OR char_length(item ->> 'id') NOT BETWEEN 1 AND 120
        OR jsonb_typeof(item -> 'role') IS DISTINCT FROM 'string'
        OR item ->> 'role' NOT IN ('user', 'assistant')
        OR jsonb_typeof(item -> 'content') IS DISTINCT FROM 'string'
        OR char_length(btrim(item ->> 'content')) NOT BETWEEN 1 AND 2000
        OR jsonb_typeof(item -> 'status') IS DISTINCT FROM 'string'
        OR item ->> 'status' NOT IN ('demo', 'live')
        OR jsonb_typeof(item -> 'timestamp') IS DISTINCT FROM 'number'
        OR (item ? 'source' AND jsonb_typeof(item -> 'source') IS DISTINCT FROM 'object')
      THEN
        RAISE EXCEPTION 'saved conversation contains an invalid message' USING ERRCODE = 'check_violation';
      END IF;

      -- Enforce the same source provenance boundary in Postgres as in the UI.
      -- Authenticated callers can bypass browser code and call PostgREST directly.
      IF item ? 'source' THEN
        IF item -> 'source' ->> 'sourceKind' = 'quran-translation' THEN
          IF (item -> 'source') - ARRAY['sourceKind', 'reference', 'translation', 'language', 'retrievalProvider', 'verificationScope', 'sourceUrl']::text[] <> '{}'::jsonb THEN
            RAISE EXCEPTION 'saved Qur’an source metadata contains unsupported fields' USING ERRCODE = 'check_violation';
          END IF;
          IF jsonb_typeof(item -> 'source' -> 'reference') IS DISTINCT FROM 'string'
            OR char_length(btrim(item -> 'source' ->> 'reference')) NOT BETWEEN 1 AND 160
            OR jsonb_typeof(item -> 'source' -> 'translation') IS DISTINCT FROM 'string'
            OR char_length(btrim(item -> 'source' ->> 'translation')) NOT BETWEEN 1 AND 160
            OR item -> 'source' ->> 'language' IS DISTINCT FROM 'English'
            OR item -> 'source' ->> 'retrievalProvider' IS DISTINCT FROM 'alquran.cloud'
            OR item -> 'source' ->> 'verificationScope' IS DISTINCT FROM 'retrieval-only'
            OR jsonb_typeof(item -> 'source' -> 'sourceUrl') IS DISTINCT FROM 'string'
            OR item -> 'source' ->> 'sourceUrl' !~ '^https://api\\.alquran\\.cloud/v1/ayah/[1-9][0-9]{0,2}:[1-9][0-9]{0,2}/en\\.sahih$'
          THEN
            RAISE EXCEPTION 'saved Qur’an source metadata is invalid' USING ERRCODE = 'check_violation';
          END IF;
        ELSIF item -> 'source' ->> 'sourceKind' = 'hadith' THEN
          IF (item -> 'source') - ARRAY['sourceKind', 'reference', 'retrievalProvider', 'verificationScope', 'sourceUrl', 'hadithGrade']::text[] <> '{}'::jsonb THEN
            RAISE EXCEPTION 'saved hadith source metadata contains unsupported fields' USING ERRCODE = 'check_violation';
          END IF;
          IF jsonb_typeof(item -> 'source' -> 'reference') IS DISTINCT FROM 'string'
            OR char_length(btrim(item -> 'source' ->> 'reference')) NOT BETWEEN 1 AND 160
            OR item -> 'source' ->> 'retrievalProvider' IS DISTINCT FROM 'sunnah.com'
            OR item -> 'source' ->> 'verificationScope' IS DISTINCT FROM 'retrieval-only'
            OR jsonb_typeof(item -> 'source' -> 'sourceUrl') IS DISTINCT FROM 'string'
            OR item -> 'source' ->> 'sourceUrl' !~ '^https://sunnah\\.com/(bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah):[1-9][0-9]{0,5}$'
            OR (item -> 'source' ? 'hadithGrade' AND (
              jsonb_typeof(item -> 'source' -> 'hadithGrade') IS DISTINCT FROM 'string'
              OR char_length(btrim(item -> 'source' ->> 'hadithGrade')) NOT BETWEEN 1 AND 240
            ))
          THEN
            RAISE EXCEPTION 'saved hadith source metadata is invalid' USING ERRCODE = 'check_violation';
          END IF;
        ELSE
          RAISE EXCEPTION 'saved source kind is not supported' USING ERRCODE = 'check_violation';
        END IF;
      END IF;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.enforce_answer_review_submission_rate_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  actor_id uuid;
  recent_count integer;
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' THEN RETURN NEW; END IF;
  actor_id := auth.uid();
  IF actor_id IS NULL THEN RETURN NEW; END IF;
  IF NEW.submitted_by IS DISTINCT FROM actor_id THEN
    RAISE EXCEPTION 'review proposal submitter does not match authenticated user' USING ERRCODE = 'insufficient_privilege';
  END IF;
  NEW.created_at := clock_timestamp();
  PERFORM pg_advisory_xact_lock(hashtextextended(actor_id::text, 846291));
  SELECT count(*) INTO recent_count FROM public.answer_review_proposals p
    WHERE p.submitted_by = actor_id AND p.created_at >= clock_timestamp() - interval '1 hour';
  IF recent_count >= 8 THEN
    RAISE EXCEPTION 'answer review submission limit reached' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.enforce_answer_review_decision_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' THEN RETURN NEW; END IF;
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.proposal_id::text, 846293));
  IF (SELECT count(*) FROM public.answer_review_actions WHERE proposal_id = NEW.proposal_id) >= 50 THEN
    RAISE EXCEPTION 'review decision history is full' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.enforce_answer_review_edit_draft_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' THEN RETURN NEW; END IF;
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.proposal_id::text, 846292));
  IF (SELECT count(*) FROM public.answer_review_edit_drafts WHERE proposal_id = NEW.proposal_id) >= 50 THEN
    RAISE EXCEPTION 'review editorial history is full' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.stamp_answer_review_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' THEN RETURN NEW; END IF;
  IF auth.uid() IS NOT NULL THEN NEW.created_at := clock_timestamp(); END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.increment_rate_limit(p_identifier text, p_window_start bigint)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  new_count integer;
BEGIN
  IF p_identifier IS NULL OR p_identifier !~ '^(ip|account)-hmac-v1:[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Invalid pseudonymous rate-limit identifier' USING ERRCODE = 'check_violation';
  END IF;
  IF p_window_start IS NULL OR p_window_start < 0 OR p_window_start % 60000 <> 0
    OR p_window_start > floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint + 60000 THEN
    RAISE EXCEPTION 'Invalid rate-limit window' USING ERRCODE = 'check_violation';
  END IF;
  WITH stale_rows AS (
    SELECT ctid FROM public.rate_limit_windows
    WHERE window_start < p_window_start - 120000
    ORDER BY window_start LIMIT 500
  )
  DELETE FROM public.rate_limit_windows AS target USING stale_rows WHERE target.ctid = stale_rows.ctid;
  INSERT INTO public.rate_limit_windows (identifier, window_start, request_count)
  VALUES (p_identifier, p_window_start, 1)
  ON CONFLICT (identifier, window_start)
  DO UPDATE SET request_count = public.rate_limit_windows.request_count + 1
  RETURNING request_count INTO new_count;
  RETURN new_count;
END;
$function$;

CREATE OR REPLACE FUNCTION public.reserve_ai_provider_daily_call()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  utc_day date := (clock_timestamp() AT TIME ZONE 'UTC')::date;
  updated_count integer;
BEGIN
  INSERT INTO public.ai_provider_daily_budget (usage_day, request_count, updated_at)
  VALUES (utc_day, 1, clock_timestamp())
  ON CONFLICT (usage_day)
  DO UPDATE SET request_count = LEAST(public.ai_provider_daily_budget.request_count + 1, 501),
                updated_at = clock_timestamp()
  RETURNING request_count INTO updated_count;
  DELETE FROM public.ai_provider_daily_budget WHERE usage_day < utc_day - 7;
  RETURN updated_count;
END;
$function$;

CREATE OR REPLACE FUNCTION public.reserve_account_deletion_attempt(p_account_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  request_at timestamptz := clock_timestamp();
  reserved_count integer;
BEGIN
  IF p_account_id IS NULL THEN
    RAISE EXCEPTION 'Account deletion reservation requires a verified user ID';
  END IF;
  INSERT INTO public.account_deletion_attempt_windows AS w (account_id, window_started_at, attempt_count)
  VALUES (p_account_id, request_at, 1)
  ON CONFLICT (account_id) DO UPDATE SET
    attempt_count = CASE WHEN w.window_started_at <= request_at - interval '10 minutes' THEN 1 ELSE LEAST(w.attempt_count + 1, 6) END,
    window_started_at = CASE WHEN w.window_started_at <= request_at - interval '10 minutes' THEN request_at ELSE w.window_started_at END
  RETURNING attempt_count INTO reserved_count;
  DELETE FROM public.account_deletion_attempt_windows WHERE window_started_at < request_at - interval '1 day';
  RETURN reserved_count;
END;
$function$;

CREATE OR REPLACE FUNCTION public.zakaria_require_eligible_signup_category()
RETURNS trigger LANGUAGE plpgsql SET search_path TO ''
AS $function$
DECLARE
  category text;
  display_name text;
BEGIN
  IF NEW.raw_user_meta_data IS NULL
    OR jsonb_typeof(NEW.raw_user_meta_data) IS DISTINCT FROM 'object'
    OR jsonb_typeof(NEW.raw_user_meta_data -> 'age_category') IS DISTINCT FROM 'string'
    OR jsonb_typeof(NEW.raw_user_meta_data -> 'display_name') IS DISTINCT FROM 'string' THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Zakaria AI signup requires an eligible age category and display name.';
  END IF;
  category := NEW.raw_user_meta_data ->> 'age_category';
  display_name := btrim(NEW.raw_user_meta_data ->> 'display_name');
  IF category NOT IN ('teens','youth','adults','middle-aged','elderly')
    OR char_length(display_name) NOT BETWEEN 1 AND 80 THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Zakaria AI signup requires an eligible age category and display name.';
  END IF;
  RETURN NEW;
END;
$function$;

-- 4. Triggers.

CREATE TRIGGER user_profiles_touch_updated_at BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.validate_saved_conversation_and_touch_updated_at();
CREATE TRIGGER saved_conversations_guard_quota BEFORE INSERT ON public.saved_conversations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_saved_conversation_quota();
CREATE TRIGGER saved_conversations_validate_and_touch_updated_at BEFORE INSERT OR UPDATE ON public.saved_conversations
  FOR EACH ROW EXECUTE FUNCTION public.validate_saved_conversation_and_touch_updated_at();
CREATE TRIGGER community_alerts_set_updated_at BEFORE UPDATE ON public.community_alerts
  FOR EACH ROW EXECUTE FUNCTION public.community_alerts_touch_updated_at();
CREATE TRIGGER answer_review_proposals_limit_submissions BEFORE INSERT ON public.answer_review_proposals
  FOR EACH ROW EXECUTE FUNCTION public.enforce_answer_review_submission_rate_limit();
CREATE TRIGGER answer_review_actions_limit_submissions BEFORE INSERT ON public.answer_review_actions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_answer_review_decision_limit();
CREATE TRIGGER answer_review_actions_stamp_server_time BEFORE INSERT ON public.answer_review_actions
  FOR EACH ROW EXECUTE FUNCTION public.stamp_answer_review_event();
CREATE TRIGGER answer_review_edit_drafts_limit_submissions BEFORE INSERT ON public.answer_review_edit_drafts
  FOR EACH ROW EXECUTE FUNCTION public.enforce_answer_review_edit_draft_limit();
CREATE TRIGGER answer_review_edit_drafts_stamp_server_time BEFORE INSERT ON public.answer_review_edit_drafts
  FOR EACH ROW EXECUTE FUNCTION public.stamp_answer_review_event();
CREATE TRIGGER zakaria_auth_signup_age_gate BEFORE INSERT OR UPDATE OF raw_user_meta_data ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.zakaria_require_eligible_signup_category();

-- 5. RLS: explicit per-table enablement. Production had RLS enabled but not FORCE RLS.

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_reviewers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_review_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_review_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_review_edit_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limit_windows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_provider_daily_budget ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_deletion_attempt_windows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create own profile" ON public.user_profiles FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can read own profile" ON public.user_profiles FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can update own profile" ON public.user_profiles FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can delete own profile" ON public.user_profiles FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can create own conversations" ON public.saved_conversations FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can read own conversations" ON public.saved_conversations FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can update own conversations" ON public.saved_conversations FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE POLICY "Users can delete own conversations" ON public.saved_conversations FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Public can read visible community alerts" ON public.community_alerts FOR SELECT TO anon, authenticated
  USING (status = 'published' AND published_at <= now() AND (starts_at IS NULL OR starts_at <= now()) AND (expires_at IS NULL OR expires_at > now()));

CREATE POLICY "Users can check own reviewer membership" ON public.answer_reviewers FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Submitters and reviewers can read review proposals" ON public.answer_review_proposals FOR SELECT TO authenticated
  USING (submitted_by = (SELECT auth.uid()) OR EXISTS (SELECT 1 FROM public.answer_reviewers r WHERE r.user_id = (SELECT auth.uid()) AND r.active = true));
CREATE POLICY "Users can submit their own review proposals" ON public.answer_review_proposals FOR INSERT TO authenticated
  WITH CHECK (submitted_by = (SELECT auth.uid()));

CREATE POLICY "Submitters and reviewers can read review decisions" ON public.answer_review_actions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.answer_review_proposals p WHERE p.id = answer_review_actions.proposal_id AND (p.submitted_by = (SELECT auth.uid()) OR EXISTS (SELECT 1 FROM public.answer_reviewers r WHERE r.user_id = (SELECT auth.uid()) AND r.active = true))));
CREATE POLICY "Active reviewers can append decisions" ON public.answer_review_actions FOR INSERT TO authenticated
  WITH CHECK (reviewer_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.answer_reviewers r WHERE r.user_id = (SELECT auth.uid()) AND r.active = true)
    AND NOT EXISTS (SELECT 1 FROM public.answer_review_proposals p WHERE p.id = answer_review_actions.proposal_id AND p.submitted_by = (SELECT auth.uid())));

CREATE POLICY "Only active reviewers can read private edit drafts" ON public.answer_review_edit_drafts FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.answer_reviewers r WHERE r.user_id = (SELECT auth.uid()) AND r.active = true));
CREATE POLICY "Only active reviewers can propose edits for other users" ON public.answer_review_edit_drafts FOR INSERT TO authenticated
  WITH CHECK (reviewer_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.answer_reviewers r WHERE r.user_id = (SELECT auth.uid()) AND r.active = true)
    AND EXISTS (SELECT 1 FROM public.answer_review_proposals p WHERE p.id = answer_review_edit_drafts.proposal_id AND p.submitted_by <> (SELECT auth.uid())));

-- 6. Table privileges recovered from information_schema.role_table_grants.
REVOKE ALL ON public.user_profiles, public.saved_conversations, public.community_alerts,
  public.answer_reviewers, public.answer_review_proposals, public.answer_review_actions,
  public.answer_review_edit_drafts, public.rate_limit_windows, public.ai_provider_daily_budget,
  public.account_deletion_attempt_windows FROM anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_conversations TO authenticated;
GRANT SELECT ON public.community_alerts TO anon, authenticated;
GRANT SELECT ON public.answer_reviewers TO authenticated;
GRANT SELECT, INSERT ON public.answer_review_proposals TO authenticated;
GRANT SELECT, INSERT ON public.answer_review_actions TO authenticated;
GRANT SELECT, INSERT ON public.answer_review_edit_drafts TO authenticated;

GRANT ALL ON public.community_alerts, public.answer_reviewers, public.answer_review_proposals,
  public.answer_review_actions, public.answer_review_edit_drafts,
  public.ai_provider_daily_budget, public.account_deletion_attempt_windows TO service_role;
GRANT REFERENCES, TRIGGER, TRUNCATE ON public.user_profiles, public.saved_conversations,
  public.rate_limit_windows TO service_role;

-- The counter RPCs are callable only by service_role (plus postgres ownership).
REVOKE ALL ON FUNCTION public.increment_rate_limit(text,bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.reserve_ai_provider_daily_call() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.reserve_account_deletion_attempt(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_rate_limit(text,bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.reserve_ai_provider_daily_call() TO service_role;
GRANT EXECUTE ON FUNCTION public.reserve_account_deletion_attempt(uuid) TO service_role;

COMMIT;

-- Expected postconditions to verify on a disposable target:
--   * Exactly these ten core tables exist in public and all have RLS enabled.
--   * No anon/authenticated policies exist on rate_limit_windows,
--     ai_provider_daily_budget or account_deletion_attempt_windows.
--   * Only service_role can execute the three privileged RPCs.
--   * Auth signup trigger rejects missing/unsupported age_category or display_name.
--   * Saved-conversation quota is concurrency-safe and source/message validation works.
--   * Review submitter cannot approve own proposal; inactive reviewers cannot act.
--   * Provider budget reservation is tested without making any provider request.
