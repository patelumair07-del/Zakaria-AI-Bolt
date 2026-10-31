-- Preserve every ownership/reviewer predicate while caching auth.uid() per statement.
-- No grants, roles, policy commands, triggers or data are changed.
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $guard$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'answer_review_actions' AND policyname = 'Active reviewers can append decisions' AND qual IS NOT DISTINCT FROM NULL AND with_check IS NOT DISTINCT FROM '((reviewer_id = auth.uid()) AND (EXISTS ( SELECT 1
   FROM answer_reviewers r
  WHERE ((r.user_id = auth.uid()) AND (r.active = true)))) AND (NOT (EXISTS ( SELECT 1
   FROM answer_review_proposals p
  WHERE ((p.id = answer_review_actions.proposal_id) AND (p.submitted_by = auth.uid()))))))' AND roles = ARRAY['authenticated']::name[] AND cmd = 'INSERT' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'answer_review_actions', 'Active reviewers can append decisions';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'answer_review_actions' AND policyname = 'Submitters and reviewers can read review decisions' AND qual IS NOT DISTINCT FROM '(EXISTS ( SELECT 1
   FROM answer_review_proposals p
  WHERE ((p.id = answer_review_actions.proposal_id) AND ((p.submitted_by = auth.uid()) OR (EXISTS ( SELECT 1
           FROM answer_reviewers r
          WHERE ((r.user_id = auth.uid()) AND (r.active = true))))))))' AND with_check IS NOT DISTINCT FROM NULL AND roles = ARRAY['authenticated']::name[] AND cmd = 'SELECT' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'answer_review_actions', 'Submitters and reviewers can read review decisions';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'answer_review_edit_drafts' AND policyname = 'Only active reviewers can propose edits for other users' AND qual IS NOT DISTINCT FROM NULL AND with_check IS NOT DISTINCT FROM '((reviewer_id = auth.uid()) AND (EXISTS ( SELECT 1
   FROM answer_reviewers r
  WHERE ((r.user_id = auth.uid()) AND (r.active = true)))) AND (EXISTS ( SELECT 1
   FROM answer_review_proposals p
  WHERE ((p.id = answer_review_edit_drafts.proposal_id) AND (p.submitted_by <> auth.uid())))))' AND roles = ARRAY['authenticated']::name[] AND cmd = 'INSERT' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'answer_review_edit_drafts', 'Only active reviewers can propose edits for other users';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'answer_review_edit_drafts' AND policyname = 'Only active reviewers can read private edit drafts' AND qual IS NOT DISTINCT FROM '(EXISTS ( SELECT 1
   FROM answer_reviewers r
  WHERE ((r.user_id = auth.uid()) AND (r.active = true))))' AND with_check IS NOT DISTINCT FROM NULL AND roles = ARRAY['authenticated']::name[] AND cmd = 'SELECT' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'answer_review_edit_drafts', 'Only active reviewers can read private edit drafts';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'answer_review_proposals' AND policyname = 'Submitters and reviewers can read review proposals' AND qual IS NOT DISTINCT FROM '((submitted_by = auth.uid()) OR (EXISTS ( SELECT 1
   FROM answer_reviewers r
  WHERE ((r.user_id = auth.uid()) AND (r.active = true)))))' AND with_check IS NOT DISTINCT FROM NULL AND roles = ARRAY['authenticated']::name[] AND cmd = 'SELECT' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'answer_review_proposals', 'Submitters and reviewers can read review proposals';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'answer_review_proposals' AND policyname = 'Users can submit their own review proposals' AND qual IS NOT DISTINCT FROM NULL AND with_check IS NOT DISTINCT FROM '(submitted_by = auth.uid())' AND roles = ARRAY['authenticated']::name[] AND cmd = 'INSERT' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'answer_review_proposals', 'Users can submit their own review proposals';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'answer_reviewers' AND policyname = 'Users can check own reviewer membership' AND qual IS NOT DISTINCT FROM '(user_id = auth.uid())' AND with_check IS NOT DISTINCT FROM NULL AND roles = ARRAY['authenticated']::name[] AND cmd = 'SELECT' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'answer_reviewers', 'Users can check own reviewer membership';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'saved_conversations' AND policyname = 'Users can create own conversations' AND qual IS NOT DISTINCT FROM NULL AND with_check IS NOT DISTINCT FROM '(auth.uid() = user_id)' AND roles = ARRAY['authenticated']::name[] AND cmd = 'INSERT' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'saved_conversations', 'Users can create own conversations';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'saved_conversations' AND policyname = 'Users can delete own conversations' AND qual IS NOT DISTINCT FROM '(auth.uid() = user_id)' AND with_check IS NOT DISTINCT FROM NULL AND roles = ARRAY['authenticated']::name[] AND cmd = 'DELETE' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'saved_conversations', 'Users can delete own conversations';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'saved_conversations' AND policyname = 'Users can read own conversations' AND qual IS NOT DISTINCT FROM '(auth.uid() = user_id)' AND with_check IS NOT DISTINCT FROM NULL AND roles = ARRAY['authenticated']::name[] AND cmd = 'SELECT' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'saved_conversations', 'Users can read own conversations';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'saved_conversations' AND policyname = 'Users can update own conversations' AND qual IS NOT DISTINCT FROM '(auth.uid() = user_id)' AND with_check IS NOT DISTINCT FROM '(auth.uid() = user_id)' AND roles = ARRAY['authenticated']::name[] AND cmd = 'UPDATE' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'saved_conversations', 'Users can update own conversations';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_profiles' AND policyname = 'Users can create own profile' AND qual IS NOT DISTINCT FROM NULL AND with_check IS NOT DISTINCT FROM '(auth.uid() = user_id)' AND roles = ARRAY['authenticated']::name[] AND cmd = 'INSERT' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'user_profiles', 'Users can create own profile';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_profiles' AND policyname = 'Users can delete own profile' AND qual IS NOT DISTINCT FROM '(auth.uid() = user_id)' AND with_check IS NOT DISTINCT FROM NULL AND roles = ARRAY['authenticated']::name[] AND cmd = 'DELETE' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'user_profiles', 'Users can delete own profile';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_profiles' AND policyname = 'Users can read own profile' AND qual IS NOT DISTINCT FROM '(auth.uid() = user_id)' AND with_check IS NOT DISTINCT FROM NULL AND roles = ARRAY['authenticated']::name[] AND cmd = 'SELECT' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'user_profiles', 'Users can read own profile';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_profiles' AND policyname = 'Users can update own profile' AND qual IS NOT DISTINCT FROM '(auth.uid() = user_id)' AND with_check IS NOT DISTINCT FROM '(auth.uid() = user_id)' AND roles = ARRAY['authenticated']::name[] AND cmd = 'UPDATE' AND permissive = 'PERMISSIVE') THEN
    RAISE EXCEPTION 'Policy drift: %.%', 'user_profiles', 'Users can update own profile';
  END IF;
END;
$guard$;

ALTER POLICY "Active reviewers can append decisions" ON public."answer_review_actions"
  WITH CHECK (((reviewer_id = (select auth.uid())) AND (EXISTS ( SELECT 1
   FROM answer_reviewers r
  WHERE ((r.user_id = (select auth.uid())) AND (r.active = true)))) AND (NOT (EXISTS ( SELECT 1
   FROM answer_review_proposals p
  WHERE ((p.id = answer_review_actions.proposal_id) AND (p.submitted_by = (select auth.uid()))))))))
;

ALTER POLICY "Submitters and reviewers can read review decisions" ON public."answer_review_actions"
  USING ((EXISTS ( SELECT 1
   FROM answer_review_proposals p
  WHERE ((p.id = answer_review_actions.proposal_id) AND ((p.submitted_by = (select auth.uid())) OR (EXISTS ( SELECT 1
           FROM answer_reviewers r
          WHERE ((r.user_id = (select auth.uid())) AND (r.active = true)))))))))
;

ALTER POLICY "Only active reviewers can propose edits for other users" ON public."answer_review_edit_drafts"
  WITH CHECK (((reviewer_id = (select auth.uid())) AND (EXISTS ( SELECT 1
   FROM answer_reviewers r
  WHERE ((r.user_id = (select auth.uid())) AND (r.active = true)))) AND (EXISTS ( SELECT 1
   FROM answer_review_proposals p
  WHERE ((p.id = answer_review_edit_drafts.proposal_id) AND (p.submitted_by <> (select auth.uid())))))))
;

ALTER POLICY "Only active reviewers can read private edit drafts" ON public."answer_review_edit_drafts"
  USING ((EXISTS ( SELECT 1
   FROM answer_reviewers r
  WHERE ((r.user_id = (select auth.uid())) AND (r.active = true)))))
;

ALTER POLICY "Submitters and reviewers can read review proposals" ON public."answer_review_proposals"
  USING (((submitted_by = (select auth.uid())) OR (EXISTS ( SELECT 1
   FROM answer_reviewers r
  WHERE ((r.user_id = (select auth.uid())) AND (r.active = true))))))
;

ALTER POLICY "Users can submit their own review proposals" ON public."answer_review_proposals"
  WITH CHECK ((submitted_by = (select auth.uid())))
;

ALTER POLICY "Users can check own reviewer membership" ON public."answer_reviewers"
  USING ((user_id = (select auth.uid())))
;

ALTER POLICY "Users can create own conversations" ON public."saved_conversations"
  WITH CHECK (((select auth.uid()) = user_id))
;

ALTER POLICY "Users can delete own conversations" ON public."saved_conversations"
  USING (((select auth.uid()) = user_id))
;

ALTER POLICY "Users can read own conversations" ON public."saved_conversations"
  USING (((select auth.uid()) = user_id))
;

ALTER POLICY "Users can update own conversations" ON public."saved_conversations"
  USING (((select auth.uid()) = user_id))
  WITH CHECK (((select auth.uid()) = user_id))
;

ALTER POLICY "Users can create own profile" ON public."user_profiles"
  WITH CHECK (((select auth.uid()) = user_id))
;

ALTER POLICY "Users can delete own profile" ON public."user_profiles"
  USING (((select auth.uid()) = user_id))
;

ALTER POLICY "Users can read own profile" ON public."user_profiles"
  USING (((select auth.uid()) = user_id))
;

ALTER POLICY "Users can update own profile" ON public."user_profiles"
  USING (((select auth.uid()) = user_id))
  WITH CHECK (((select auth.uid()) = user_id))
;

-- Cover existing foreign keys; tables were inspected before this migration.
CREATE INDEX answer_review_actions_reviewer_idx ON public.answer_review_actions (reviewer_id);
CREATE INDEX answer_reviewers_granted_by_idx ON public.answer_reviewers (granted_by);
CREATE INDEX community_alerts_created_by_idx ON public.community_alerts (created_by);

