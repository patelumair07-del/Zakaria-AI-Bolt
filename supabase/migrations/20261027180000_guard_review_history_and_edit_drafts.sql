/*
  Review safety v70: database-created timestamps and a private, append-only
  editorial draft lane. No edits are published, approved as fatawa, or applied
  to the chatbot. Reviewer membership is assigned only by the administrator.
*/

-- A client must never be able to backdate a proposal to evade the hourly cap.
CREATE OR REPLACE FUNCTION public.enforce_answer_review_submission_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  actor_id uuid;
  recent_count integer;
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' THEN
    RETURN NEW;
  END IF;
  actor_id := auth.uid();
  IF actor_id IS NULL THEN
    -- Trusted local SQL migration only; authenticated inserts require auth.uid
    -- under the existing RLS policy.
    RETURN NEW;
  END IF;
  IF NEW.submitted_by IS DISTINCT FROM actor_id THEN
    RAISE EXCEPTION 'review proposal submitter does not match authenticated user'
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  -- Ignore supplied created_at, including values centuries in the past/future.
  NEW.created_at := clock_timestamp();
  PERFORM pg_advisory_xact_lock(hashtextextended(actor_id::text, 846291));
  SELECT count(*) INTO recent_count
  FROM public.answer_review_proposals p
  WHERE p.submitted_by = actor_id
    AND p.created_at >= clock_timestamp() - interval '1 hour';
  IF recent_count >= 8 THEN
    RAISE EXCEPTION 'answer review submission limit reached' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.enforce_answer_review_submission_rate_limit() FROM PUBLIC, anon, authenticated;

-- Existing append-only reviewer actions also need unforgeable chronological order.
CREATE OR REPLACE FUNCTION public.stamp_answer_review_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF auth.uid() IS NOT NULL THEN
    NEW.created_at := clock_timestamp();
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.stamp_answer_review_event() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS answer_review_actions_stamp_server_time ON public.answer_review_actions;
CREATE TRIGGER answer_review_actions_stamp_server_time
  BEFORE INSERT ON public.answer_review_actions
  FOR EACH ROW EXECUTE FUNCTION public.stamp_answer_review_event();

-- Reviewers can propose rewrites without changing historical answers or
-- publishing advice. Everything is revisioned as a new immutable row.
CREATE TABLE IF NOT EXISTS public.answer_review_edit_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.answer_review_proposals (id) ON DELETE CASCADE,
  reviewer_id uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  proposed_text text NOT NULL CHECK (char_length(btrim(proposed_text)) BETWEEN 20 AND 5000),
  rationale text CHECK (rationale IS NULL OR char_length(btrim(rationale)) <= 1500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS answer_review_edit_drafts_proposal_created_idx
  ON public.answer_review_edit_drafts (proposal_id, created_at DESC);
CREATE INDEX IF NOT EXISTS answer_review_edit_drafts_reviewer_idx
  ON public.answer_review_edit_drafts (reviewer_id, created_at DESC);
ALTER TABLE public.answer_review_edit_drafts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Only active reviewers can read private edit drafts" ON public.answer_review_edit_drafts;
CREATE POLICY "Only active reviewers can read private edit drafts"
  ON public.answer_review_edit_drafts FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.answer_reviewers r
    WHERE r.user_id = auth.uid() AND r.active = true
  ));

DROP POLICY IF EXISTS "Only active reviewers can propose edits for other users" ON public.answer_review_edit_drafts;
CREATE POLICY "Only active reviewers can propose edits for other users"
  ON public.answer_review_edit_drafts FOR INSERT TO authenticated
  WITH CHECK (
    reviewer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.answer_reviewers r
      WHERE r.user_id = auth.uid() AND r.active = true
    )
    AND EXISTS (
      SELECT 1 FROM public.answer_review_proposals p
      WHERE p.id = proposal_id AND p.submitted_by <> auth.uid()
    )
  );

DROP TRIGGER IF EXISTS answer_review_edit_drafts_stamp_server_time ON public.answer_review_edit_drafts;
CREATE TRIGGER answer_review_edit_drafts_stamp_server_time
  BEFORE INSERT ON public.answer_review_edit_drafts
  FOR EACH ROW EXECUTE FUNCTION public.stamp_answer_review_event();

REVOKE ALL ON TABLE public.answer_review_edit_drafts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.answer_review_edit_drafts TO authenticated;
GRANT ALL ON TABLE public.answer_review_edit_drafts TO service_role;
-- No UPDATE, DELETE or public SELECT grants. Reviewer drafts never become live output.

-- Bounded history: prevent an overactive reviewer from filling the nested
-- PostgREST response beyond the client's 100-item integrity limit. Do not
-- allow a compromised reviewer account to flood a proposal indefinitely.
CREATE OR REPLACE FUNCTION public.enforce_answer_review_edit_draft_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.proposal_id::text, 846292));
  IF (SELECT count(*) FROM public.answer_review_edit_drafts WHERE proposal_id = NEW.proposal_id) >= 50 THEN
    RAISE EXCEPTION 'review editorial history is full' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.enforce_answer_review_edit_draft_limit() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS answer_review_edit_drafts_limit_submissions ON public.answer_review_edit_drafts;
CREATE TRIGGER answer_review_edit_drafts_limit_submissions
  BEFORE INSERT ON public.answer_review_edit_drafts
  FOR EACH ROW EXECUTE FUNCTION public.enforce_answer_review_edit_draft_limit();

-- Existing review-decision history also needs a hard bound. Decisions are
-- repeatable for an ongoing case, but must not be usable to DOS the queue.
CREATE OR REPLACE FUNCTION public.enforce_answer_review_decision_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.proposal_id::text, 846293));
  IF (SELECT count(*) FROM public.answer_review_actions WHERE proposal_id = NEW.proposal_id) >= 50 THEN
    RAISE EXCEPTION 'review decision history is full' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.enforce_answer_review_decision_limit() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS answer_review_actions_limit_submissions ON public.answer_review_actions;
CREATE TRIGGER answer_review_actions_limit_submissions
  BEFORE INSERT ON public.answer_review_actions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_answer_review_decision_limit();
