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

-- Transaction-local fixtures exercise the actual trigger without creating users or saved chats.
CREATE TEMP TABLE saved_conversations (messages jsonb, updated_at timestamptz) ON COMMIT DROP;
CREATE TRIGGER validate_fixture BEFORE INSERT ON pg_temp.saved_conversations FOR EACH ROW EXECUTE FUNCTION public.validate_saved_conversation_and_touch_updated_at();
INSERT INTO pg_temp.saved_conversations(messages) VALUES ('[{"id":"synthetic-test","role":"assistant","content":"Synthetic validator fixture; not a religious quotation.","status":"live","timestamp":0,"source":{"sourceKind":"quran-translation","reference":"2:255","translation":"Sahih International","language":"English","retrievalProvider":"alquran.cloud","verificationScope":"retrieval-only","sourceUrl":"https://api.alquran.cloud/v1/ayah/2:255/en.sahih"}}]'::jsonb);
INSERT INTO pg_temp.saved_conversations(messages) VALUES ('[{"id":"synthetic-test","role":"assistant","content":"Synthetic validator fixture; not a religious quotation.","status":"live","timestamp":0,"source":{"sourceKind":"hadith","reference":"Sahih al-Bukhari 1","retrievalProvider":"sunnah.com","verificationScope":"retrieval-only","sourceUrl":"https://sunnah.com/bukhari:1"}}]'::jsonb);
DO $test$ BEGIN
  BEGIN
    INSERT INTO pg_temp.saved_conversations(messages) VALUES ('[{"id":"synthetic-test","role":"assistant","content":"Synthetic validator fixture; not a religious quotation.","status":"live","timestamp":0,"source":{"sourceKind":"quran-translation","reference":"2:255","translation":"Sahih International","language":"English","retrievalProvider":"alquran.cloud","verificationScope":"retrieval-only","sourceUrl":"https://evil.example/2:255"}}]'::jsonb);
    RAISE EXCEPTION 'Invalid source metadata was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $test$;
DO $test$ BEGIN
  BEGIN
    INSERT INTO pg_temp.saved_conversations(messages) VALUES ('[{"id":"synthetic-test","role":"assistant","content":"Synthetic validator fixture; not a religious quotation.","status":"live","timestamp":0,"source":{"sourceKind":"quran-translation","reference":"2:255","translation":"Sahih International","language":"English","retrievalProvider":"alquran.cloud","verificationScope":"retrieval-only","sourceUrl":"https://api.alquran.cloud/v1/ayah/2:255/en.sahih","extra":"unsupported"}}]'::jsonb);
    RAISE EXCEPTION 'Invalid source metadata was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $test$;
DO $test$ BEGIN
  BEGIN
    INSERT INTO pg_temp.saved_conversations(messages) VALUES ('[{"id":"synthetic-test","role":"assistant","content":"Synthetic validator fixture; not a religious quotation.","status":"live","timestamp":0,"source":{"sourceKind":"hadith","reference":"Sahih al-Bukhari 1","retrievalProvider":"sunnah.com","verificationScope":"retrieval-only","sourceUrl":"https://sunnahXcom/bukhari:1"}}]'::jsonb);
    RAISE EXCEPTION 'Invalid source metadata was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $test$;
DO $test$ BEGIN
  BEGIN
    INSERT INTO pg_temp.saved_conversations(messages) VALUES ('[{"id":"synthetic-test","role":"assistant","content":"Synthetic validator fixture; not a religious quotation.","status":"live","timestamp":0,"source":{"sourceKind":"invented","reference":"Sahih al-Bukhari 1","retrievalProvider":"sunnah.com","verificationScope":"retrieval-only","sourceUrl":"https://sunnah.com/bukhari:1"}}]'::jsonb);
    RAISE EXCEPTION 'Invalid source metadata was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $test$;
DO $test$ BEGIN
  BEGIN
    INSERT INTO pg_temp.saved_conversations(messages) VALUES ('[{"id":"synthetic-test","role":"assistant","content":"Synthetic validator fixture; not a religious quotation.","status":"live","timestamp":0,"source":{"sourceKind":"hadith","reference":"Sahih al-Bukhari 1","retrievalProvider":"sunnah.com","verificationScope":"scholar-verified","sourceUrl":"https://sunnah.com/bukhari:1"}}]'::jsonb);
    RAISE EXCEPTION 'Invalid source metadata was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $test$;
DO $test$ BEGIN
 IF (SELECT count(*) FROM pg_temp.saved_conversations) <> 2 OR EXISTS (SELECT 1 FROM pg_temp.saved_conversations WHERE updated_at IS NULL) THEN RAISE EXCEPTION 'Valid source fixtures failed'; END IF;
END $test$;
DROP TABLE pg_temp.saved_conversations;

