-- INFINIX 26: Placement Intelligence Ecosystem
-- Stage 7: Career DNA — Student Career Preferences Table & RLS

CREATE TABLE IF NOT EXISTS public.career_preferences (
  student_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  preferred_roles TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  areas_of_interest TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  preferred_technologies TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  career_direction TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Reuse timestamp trigger pattern from 001_init.sql
DROP TRIGGER IF EXISTS trg_career_preferences_updated_at ON public.career_preferences;
CREATE TRIGGER trg_career_preferences_updated_at
  BEFORE UPDATE ON public.career_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profiles_updated_at();

ALTER TABLE public.career_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "career_preferences_select_own" ON public.career_preferences;
CREATE POLICY "career_preferences_select_own"
  ON public.career_preferences
  FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id);

DROP POLICY IF EXISTS "career_preferences_insert_own" ON public.career_preferences;
CREATE POLICY "career_preferences_insert_own"
  ON public.career_preferences
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "career_preferences_update_own" ON public.career_preferences;
CREATE POLICY "career_preferences_update_own"
  ON public.career_preferences
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "career_preferences_delete_own" ON public.career_preferences;
CREATE POLICY "career_preferences_delete_own"
  ON public.career_preferences
  FOR DELETE
  TO authenticated
  USING (auth.uid() = student_id);
