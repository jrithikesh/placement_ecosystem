-- INFINIX 26: Placement Intelligence Ecosystem
-- Stage 10: Interview Arena — Five-Round AI Interview Simulation Sessions

CREATE TABLE IF NOT EXISTS public.interview_arena_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'completed', 'abandoned')),
  current_round INTEGER NOT NULL DEFAULT 1
    CHECK (current_round BETWEEN 1 AND 5),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  overall_score INTEGER
    CHECK (overall_score IS NULL OR (overall_score BETWEEN 0 AND 100)),
  total_duration_seconds INTEGER NOT NULL DEFAULT 0
    CHECK (total_duration_seconds >= 0),
  round_data JSONB NOT NULL DEFAULT '{}'::JSONB,
  performance_report JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_interview_arena_sessions_updated_at
  ON public.interview_arena_sessions;
CREATE TRIGGER trg_interview_arena_sessions_updated_at
  BEFORE UPDATE ON public.interview_arena_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profiles_updated_at();

CREATE INDEX IF NOT EXISTS idx_interview_arena_sessions_student_started
  ON public.interview_arena_sessions(student_id, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_interview_arena_sessions_student_status
  ON public.interview_arena_sessions(student_id, status);

ALTER TABLE public.interview_arena_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "interview_arena_select_own" ON public.interview_arena_sessions;
CREATE POLICY "interview_arena_select_own"
  ON public.interview_arena_sessions
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = student_id
    AND public.current_user_role() = 'student'
  );

DROP POLICY IF EXISTS "interview_arena_insert_own" ON public.interview_arena_sessions;
CREATE POLICY "interview_arena_insert_own"
  ON public.interview_arena_sessions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = student_id
    AND public.current_user_role() = 'student'
  );

DROP POLICY IF EXISTS "interview_arena_update_own" ON public.interview_arena_sessions;
CREATE POLICY "interview_arena_update_own"
  ON public.interview_arena_sessions
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = student_id
    AND public.current_user_role() = 'student'
  )
  WITH CHECK (
    auth.uid() = student_id
    AND public.current_user_role() = 'student'
  );

DROP POLICY IF EXISTS "interview_arena_delete_own" ON public.interview_arena_sessions;
CREATE POLICY "interview_arena_delete_own"
  ON public.interview_arena_sessions
  FOR DELETE
  TO authenticated
  USING (
    auth.uid() = student_id
    AND public.current_user_role() = 'student'
  );
