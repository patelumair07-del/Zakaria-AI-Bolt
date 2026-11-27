/*
 * v71: enforce the same 20 saved conversations per person at the DATABASE
 * boundary. The UI's disabled Save button is not a security or cost control;
 * callers can bypass it with direct PostgREST requests.
 *
 * Requires disposable PostgreSQL integration testing before staging rollout.
 */
CREATE OR REPLACE FUNCTION public.enforce_saved_conversation_quota()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  -- Serialize concurrent inserts for each user to prevent a count-then-insert
  -- race from allowing more than twenty rows. Hash collisions can block an
  -- unrelated insert briefly but cannot allow an over-quota write.
  PERFORM pg_advisory_xact_lock(hashtextextended('zakaria-saved-chat:' || NEW.user_id::text, 0));

  IF (SELECT count(*) FROM public.saved_conversations
      WHERE user_id = NEW.user_id) >= 20 THEN
    RAISE EXCEPTION 'saved-conversation limit reached (20 per user)'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS saved_conversations_guard_quota ON public.saved_conversations;
CREATE TRIGGER saved_conversations_guard_quota
  BEFORE INSERT ON public.saved_conversations
  FOR EACH ROW EXECUTE FUNCTION public.enforce_saved_conversation_quota();

REVOKE ALL ON FUNCTION public.enforce_saved_conversation_quota() FROM PUBLIC, anon, authenticated;
