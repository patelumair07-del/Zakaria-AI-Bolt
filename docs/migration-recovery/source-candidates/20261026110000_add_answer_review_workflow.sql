/*
  Private, append-only answer-review workflow.

  Safety model:
  - An authenticated user can submit and read only their own proposal.
  - Active reviewer membership is granted out-of-band by a trusted database
    administrator; users cannot self-promote or edit membership through REST.
  - Proposals are immutable after submission. Reviewer decisions are separate,
    append-only events. No decision modifies assistant answers or publishes content.
  - Account deletion cascades to submissions and decisions for that account.
*/

CREATE TABLE IF NOT EXISTS public.answer_reviewers (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  active boolean NOT NULL DEFAULT true,
  granted_at timestamptz NOT NULL DEFAULT now(),
  granted_by uuid REFERENCES auth.users (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS public.answer_review_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submitted_by uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN (
    'accuracy', 'citation', 'personal_ruling', 'safeguarding', 'local_information', 'other'
  )),
  source_kind text CHECK (source_kind IS NULL OR source_kind IN ('quran-translation', 'hadith')),
  source_reference text CHECK (source_reference IS NULL OR char_length(btrim(source_reference)) BETWEEN 1 AND 160),
  source_url text CHECK (
    source_url IS NULL OR (
      char_length(source_url) <= 500
      AND source_url = btrim(source_url)
      AND source_url !~ '[[:space:]]'
      AND (
        source_url ~ '^https://api\.alquran\.cloud/v1/ayah/[0-9]{1,3}:[0-9]{1,3}/en\.sahih$'
        OR source_url ~ '^https://sunnah\.com/(bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah):[1-9][0-9]{0,5}$'
      )
    )
  ),
  answer_excerpt text NOT NULL CHECK (char_length(btrim(answer_excerpt)) BETWEEN 1 AND 3000),
  reviewer_note text CHECK (reviewer_note IS NULL OR char_length(btrim(reviewer_note)) <= 1000),
  suggested_correction text CHECK (suggested_correction IS NULL OR char_length(btrim(suggested_correction)) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT answer_review_source_pair CHECK (
    (source_kind IS NULL AND source_reference IS NULL AND source_url IS NULL)
    OR (source_kind = 'quran-translation' AND source_reference IS NOT NULL AND source_url IS NOT NULL AND source_url LIKE 'https://api.alquran.cloud/%')
    OR (source_kind = 'hadith' AND source_reference IS NOT NULL AND source_url IS NOT NULL AND source_url LIKE 'https://sunnah.com/%')
  )
);

CREATE INDEX IF NOT EXISTS answer_review_proposals_submitter_created_idx
  ON public.answer_review_proposals (submitted_by, created_at DESC);
CREATE INDEX IF NOT EXISTS answer_review_proposals_created_idx
  ON public.answer_review_proposals (created_at DESC);

CREATE TABLE IF NOT EXISTS public.answer_review_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.answer_review_proposals (id) ON DELETE CASCADE,
  reviewer_id uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  decision text NOT NULL CHECK (decision IN ('approved_for_editorial_follow_up', 'rejected', 'changes_requested')),
  reviewer_note text CHECK (reviewer_note IS NULL OR char_length(btrim(reviewer_note)) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS answer_review_actions_proposal_created_idx
  ON public.answer_review_actions (proposal_id, created_at DESC);

-- Bound submission abuse at the database boundary so direct PostgREST requests
-- cannot bypass the limit. Trusted service-role/SQL administration can seed or
-- migrate records; authenticated users are limited to 8 proposals per hour.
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
  -- Allow trusted SQL maintenance and migration scripts without a user JWT.
  IF actor_id IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.submitted_by IS DISTINCT FROM actor_id THEN
    RAISE EXCEPTION 'review proposal submitter does not match authenticated user'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- Serialize inserts per user so concurrent requests cannot race past the cap.
  PERFORM pg_advisory_xact_lock(hashtextextended(actor_id::text, 846291));
  SELECT count(*) INTO recent_count
  FROM public.answer_review_proposals p
  WHERE p.submitted_by = actor_id
    AND p.created_at >= clock_timestamp() - interval '1 hour';

  IF recent_count >= 8 THEN
    RAISE EXCEPTION 'answer review submission limit reached'
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.enforce_answer_review_submission_rate_limit() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS answer_review_proposals_limit_submissions ON public.answer_review_proposals;
CREATE TRIGGER answer_review_proposals_limit_submissions
  BEFORE INSERT ON public.answer_review_proposals
  FOR EACH ROW EXECUTE FUNCTION public.enforce_answer_review_submission_rate_limit();

ALTER TABLE public.answer_reviewers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_review_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_review_actions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can check own reviewer membership" ON public.answer_reviewers;
CREATE POLICY "Users can check own reviewer membership"
  ON public.answer_reviewers FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Submitters and reviewers can read review proposals" ON public.answer_review_proposals;
CREATE POLICY "Submitters and reviewers can read review proposals"
  ON public.answer_review_proposals FOR SELECT TO authenticated
  USING (
    submitted_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.answer_reviewers r
      WHERE r.user_id = auth.uid() AND r.active = true
    )
  );

DROP POLICY IF EXISTS "Users can submit their own review proposals" ON public.answer_review_proposals;
CREATE POLICY "Users can submit their own review proposals"
  ON public.answer_review_proposals FOR INSERT TO authenticated
  WITH CHECK (submitted_by = auth.uid());

DROP POLICY IF EXISTS "Submitters and reviewers can read review decisions" ON public.answer_review_actions;
CREATE POLICY "Submitters and reviewers can read review decisions"
  ON public.answer_review_actions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.answer_review_proposals p
      WHERE p.id = proposal_id
        AND (p.submitted_by = auth.uid() OR EXISTS (
          SELECT 1 FROM public.answer_reviewers r
          WHERE r.user_id = auth.uid() AND r.active = true
        ))
    )
  );

DROP POLICY IF EXISTS "Active reviewers can append decisions" ON public.answer_review_actions;
CREATE POLICY "Active reviewers can append decisions"
  ON public.answer_review_actions FOR INSERT TO authenticated
  WITH CHECK (
    reviewer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.answer_reviewers r
      WHERE r.user_id = auth.uid() AND r.active = true
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.answer_review_proposals p
      WHERE p.id = proposal_id AND p.submitted_by = auth.uid()
    )
  );

REVOKE ALL ON TABLE public.answer_reviewers FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.answer_review_proposals FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.answer_review_actions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.answer_reviewers TO authenticated;
GRANT SELECT, INSERT ON TABLE public.answer_review_proposals TO authenticated;
GRANT SELECT, INSERT ON TABLE public.answer_review_actions TO authenticated;
GRANT ALL ON TABLE public.answer_reviewers, public.answer_review_proposals, public.answer_review_actions TO service_role;
