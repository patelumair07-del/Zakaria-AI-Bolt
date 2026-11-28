-- RC96: optimise JWT claim evaluation and index the review-draft owner FK.
-- Staging candidate only. This migration is deliberately NOT applied.
-- Ownership, anonymous-user rejection, and initial draft-state restrictions remain unchanged.
-- The guard aborts on policy drift instead of silently replacing unexpected policies.

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $guard$
DECLARE
  policy_count integer;
BEGIN
  SELECT count(*) INTO policy_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename IN (
      'zakaria_personal_records',
      'zakaria_encrypted_vaults',
      'zakaria_review_drafts'
    );

  IF policy_count <> 9 THEN
    RAISE EXCEPTION 'RC96 policy guard failed: expected 9 policies across the three Zakaria tables, found %', policy_count;
  END IF;

  -- Require the exact known policy-name/table/command set, not merely nine
  -- policies with broadly similar predicates.
  IF EXISTS (
    WITH expected(tablename, policyname, cmd) AS (
      VALUES
        ('zakaria_personal_records', 'zakaria_owner_delete', 'DELETE'),
        ('zakaria_personal_records', 'zakaria_owner_insert', 'INSERT'),
        ('zakaria_personal_records', 'zakaria_owner_read', 'SELECT'),
        ('zakaria_encrypted_vaults', 'zakaria_vault_owner_delete', 'DELETE'),
        ('zakaria_encrypted_vaults', 'zakaria_vault_owner_insert', 'INSERT'),
        ('zakaria_encrypted_vaults', 'zakaria_vault_owner_read', 'SELECT'),
        ('zakaria_review_drafts', 'zakaria_draft_owner_delete', 'DELETE'),
        ('zakaria_review_drafts', 'zakaria_draft_owner_insert', 'INSERT'),
        ('zakaria_review_drafts', 'zakaria_draft_owner_read', 'SELECT')
    )
    SELECT tablename, policyname, cmd FROM expected
    EXCEPT
    SELECT tablename, policyname, cmd
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'zakaria_personal_records',
        'zakaria_encrypted_vaults',
        'zakaria_review_drafts'
      )
  ) OR EXISTS (
    SELECT tablename, policyname, cmd
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'zakaria_personal_records',
        'zakaria_encrypted_vaults',
        'zakaria_review_drafts'
      )
    EXCEPT
    SELECT tablename, policyname, cmd
    FROM (VALUES
      ('zakaria_personal_records', 'zakaria_owner_delete', 'DELETE'),
      ('zakaria_personal_records', 'zakaria_owner_insert', 'INSERT'),
      ('zakaria_personal_records', 'zakaria_owner_read', 'SELECT'),
      ('zakaria_encrypted_vaults', 'zakaria_vault_owner_delete', 'DELETE'),
      ('zakaria_encrypted_vaults', 'zakaria_vault_owner_insert', 'INSERT'),
      ('zakaria_encrypted_vaults', 'zakaria_vault_owner_read', 'SELECT'),
      ('zakaria_review_drafts', 'zakaria_draft_owner_delete', 'DELETE'),
      ('zakaria_review_drafts', 'zakaria_draft_owner_insert', 'INSERT'),
      ('zakaria_review_drafts', 'zakaria_draft_owner_read', 'SELECT')
    ) AS expected(tablename, policyname, cmd)
  ) THEN
    RAISE EXCEPTION 'RC96 policy guard failed: policy names, tables, or commands differ from the reviewed nine-policy set';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'zakaria_personal_records',
        'zakaria_encrypted_vaults',
        'zakaria_review_drafts'
      )
      AND (
        permissive <> 'PERMISSIVE'
        OR roles <> ARRAY['authenticated']::name[]
        OR (
          coalesce(qual, '') || ' ' || coalesce(with_check, '')
        ) NOT ILIKE '%auth.uid%'
        OR (
          coalesce(qual, '') || ' ' || coalesce(with_check, '')
        ) NOT ILIKE '%auth.jwt%'
        OR (
          coalesce(qual, '') || ' ' || coalesce(with_check, '')
        ) NOT ILIKE '%user_id%'
        OR (
          coalesce(qual, '') || ' ' || coalesce(with_check, '')
        ) NOT ILIKE '%is_anonymous%'
        OR (
          coalesce(qual, '') || ' ' || coalesce(with_check, '')
        ) NOT ILIKE '%false%'
      )
  ) THEN
    RAISE EXCEPTION 'RC96 policy guard failed: unexpected role or ownership/JWT predicate detected';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'zakaria_review_drafts'
      AND policyname = 'zakaria_draft_owner_insert'
      AND cmd = 'INSERT'
      AND with_check ILIKE '%not_requested%'
      AND with_check ILIKE '%not_published%'
      AND with_check ILIKE '%not_confirmed%'
  ) THEN
    RAISE EXCEPTION 'RC96 policy guard failed: review-draft initial-state restrictions differ';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint AS foreign_key
    JOIN pg_class AS table_relation ON table_relation.oid = foreign_key.conrelid
    JOIN pg_namespace AS table_schema ON table_schema.oid = table_relation.relnamespace
    WHERE table_schema.nspname = 'public'
      AND table_relation.relname = 'zakaria_review_drafts'
      AND foreign_key.conname = 'zakaria_review_drafts_user_id_fkey'
      AND foreign_key.contype = 'f'
      AND pg_get_constraintdef(foreign_key.oid) ILIKE '%FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE%'
  ) THEN
    RAISE EXCEPTION 'RC96 policy guard failed: expected review-draft auth.users owner foreign key is missing or changed';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_class AS index_relation
    JOIN pg_namespace AS index_schema ON index_schema.oid = index_relation.relnamespace
    WHERE index_schema.nspname = 'public'
      AND index_relation.relkind = 'i'
      AND index_relation.relname = 'zakaria_review_drafts_user_id_idx'
  ) THEN
    RAISE EXCEPTION 'RC96 policy guard failed: target index name already exists; inspect it before migration';
  END IF;
END;
$guard$;

-- Personal records: owner-only access, authenticated non-anonymous users.
ALTER POLICY "zakaria_owner_delete" ON public.zakaria_personal_records
  USING (
    (select auth.uid()) = user_id
    AND coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

ALTER POLICY "zakaria_owner_insert" ON public.zakaria_personal_records
  WITH CHECK (
    (select auth.uid()) = user_id
    AND coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

ALTER POLICY "zakaria_owner_read" ON public.zakaria_personal_records
  USING (
    (select auth.uid()) = user_id
    AND coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

-- Encrypted vaults: retain the same owner-only and non-anonymous restrictions.
ALTER POLICY "zakaria_vault_owner_delete" ON public.zakaria_encrypted_vaults
  USING (
    (select auth.uid()) = user_id
    AND coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

ALTER POLICY "zakaria_vault_owner_insert" ON public.zakaria_encrypted_vaults
  WITH CHECK (
    (select auth.uid()) = user_id
    AND coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

ALTER POLICY "zakaria_vault_owner_read" ON public.zakaria_encrypted_vaults
  USING (
    (select auth.uid()) = user_id
    AND coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

-- Review drafts: preserve the additional initial-state restrictions on INSERT.
ALTER POLICY "zakaria_draft_owner_delete" ON public.zakaria_review_drafts
  USING (
    (select auth.uid()) = user_id
    AND coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

ALTER POLICY "zakaria_draft_owner_insert" ON public.zakaria_review_drafts
  WITH CHECK (
    (select auth.uid()) = user_id
    AND approval_state = 'not_requested'
    AND publication_state = 'not_published'
    AND mosque_authorisation = 'not_confirmed'
    AND coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

ALTER POLICY "zakaria_draft_owner_read" ON public.zakaria_review_drafts
  USING (
    (select auth.uid()) = user_id
    AND coalesce((((select auth.jwt()) ->> 'is_anonymous')::boolean), false) = false
  );

-- PostgreSQL does not automatically index the referencing side of a foreign key.
-- This supports owner filtering and auth.users deletion cascades.
CREATE INDEX zakaria_review_drafts_user_id_idx
  ON public.zakaria_review_drafts (user_id);
