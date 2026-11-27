-- Zakaria AI v79: fail-closed, self-attested minimum-age gate at the database layer.
-- This is NOT age verification: an applicant can misrepresent an age category.
-- The public application must not open registrations until a complete safeguarding
-- and privacy review approves the age-assurance approach.
-- Supabase Auth executes this BEFORE INSERT trigger on auth.users, independently
-- of the website's client-side validation and the REST profile endpoint.

CREATE OR REPLACE FUNCTION public.zakaria_require_eligible_signup_category()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  category text;
  display_name text;
BEGIN
  -- Require the exact metadata contract sent by the supported sign-up flow.
  -- Missing/null/non-string category is rejected rather than treated as adult.
  IF NEW.raw_user_meta_data IS NULL
     OR jsonb_typeof(NEW.raw_user_meta_data) IS DISTINCT FROM 'object'
     OR jsonb_typeof(NEW.raw_user_meta_data -> 'age_category') IS DISTINCT FROM 'string'
     OR jsonb_typeof(NEW.raw_user_meta_data -> 'display_name') IS DISTINCT FROM 'string' THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Zakaria AI signup requires an eligible age category and display name.';
  END IF;

  category := NEW.raw_user_meta_data ->> 'age_category';
  display_name := btrim(NEW.raw_user_meta_data ->> 'display_name');
  IF category NOT IN ('teens', 'youth', 'adults', 'middle-aged', 'elderly')
     OR char_length(display_name) NOT BETWEEN 1 AND 80 THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Zakaria AI signup requires an eligible age category and display name.';
  END IF;
  RETURN NEW;
END;
$$;

-- Newly created functions otherwise get PUBLIC EXECUTE by default. Trigger
-- invocation doesn't require end-user EXECUTE, so don't expose this as an RPC.
REVOKE ALL ON FUNCTION public.zakaria_require_eligible_signup_category() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS zakaria_auth_signup_age_gate ON auth.users;
CREATE TRIGGER zakaria_auth_signup_age_gate
  BEFORE INSERT OR UPDATE OF raw_user_meta_data ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.zakaria_require_eligible_signup_category();

-- A direct PostgREST write should also be unable to set a signed-in profile
-- to the disabled under-13 category. Historically saved 'kids' rows are reset
-- to unspecified, not silently promoted to 'teens' or 'adults'.
UPDATE public.user_profiles SET age_category = NULL WHERE age_category = 'kids';
ALTER TABLE public.user_profiles DROP CONSTRAINT IF EXISTS user_profiles_age_category_check;
ALTER TABLE public.user_profiles
  ADD CONSTRAINT user_profiles_age_category_check
  CHECK (age_category IS NULL OR age_category IN ('teens', 'youth', 'adults', 'middle-aged', 'elderly'));
