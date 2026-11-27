-- Store only the age category needed to tailor educational content.
-- The exact age entered at sign-up is used transiently by the client and is not persisted.
ALTER TABLE public.user_profiles
  ADD COLUMN IF NOT EXISTS age_category text;

ALTER TABLE public.user_profiles
  DROP CONSTRAINT IF EXISTS user_profiles_age_category_check;
ALTER TABLE public.user_profiles
  ADD CONSTRAINT user_profiles_age_category_check
  CHECK (age_category IS NULL OR age_category IN ('kids', 'teens', 'youth', 'adults', 'middle-aged', 'elderly'));
