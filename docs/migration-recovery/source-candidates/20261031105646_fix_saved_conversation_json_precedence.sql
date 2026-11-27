-- Fix a PostgreSQL JSONB operator-precedence error in an already-applied
-- trigger. '->' and '-' must be grouped so the JSONB object is the
-- left operand of the array-of-allowed-keys subtraction, not the string
-- literal 'source'. The previous body can reject valid sourced messages
-- with invalid_json rather than applying its intended strict provenance gate.
-- CREATE OR REPLACE retains the existing trigger references and avoids
-- direct grants to anon/authenticated clients.
CREATE OR REPLACE FUNCTION public.validate_saved_conversation_and_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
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
            OR item -> 'source' ->> 'sourceUrl' !~ '^https://api\.alquran\.cloud/v1/ayah/[1-9][0-9]{0,2}:[1-9][0-9]{0,2}/en\.sahih$'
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
            OR item -> 'source' ->> 'sourceUrl' !~ '^https://sunnah\.com/(bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah):[1-9][0-9]{0,5}$'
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
$$;

REVOKE ALL ON FUNCTION public.validate_saved_conversation_and_touch_updated_at() FROM PUBLIC, anon, authenticated;
