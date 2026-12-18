-- INFINIX 26: Placement Intelligence Ecosystem
-- Stage 1: Core Schema, Constraints, Indexes, and Row Level Security

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- A. profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  department TEXT,
  graduation_year INTEGER CHECK (graduation_year IS NULL OR (graduation_year BETWEEN 2000 AND 2040)),
  cgpa NUMERIC(3,2) CHECK (cgpa IS NULL OR (cgpa >= 0 AND cgpa <= 10)),
  target_role TEXT,
  target_companies TEXT[],
  github_url TEXT,
  linkedin_url TEXT,
  leetcode_url TEXT,
  resume_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- B. student_skills
CREATE TABLE public.student_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  category TEXT,
  proficiency TEXT NOT NULL CHECK (proficiency IN ('Beginner', 'Intermediate', 'Advanced')),
  evidence_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_student_skills_student_skill UNIQUE (student_id, skill_name)
);

-- C. dsa_attempts
CREATE TABLE public.dsa_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  platform TEXT NOT NULL,
  problem_url TEXT,
  topic TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  status TEXT NOT NULL CHECK (status IN ('Solved', 'Attempted', 'Needs Revision')),
  notes TEXT,
  ai_interview_notes JSONB,
  solved_at DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- D. projects
CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  tech_stack TEXT[],
  status TEXT NOT NULL CHECK (status IN ('In Progress', 'Completed')),
  repo_url TEXT,
  live_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- E. mock_interviews
CREATE TABLE public.mock_interviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  interview_type TEXT NOT NULL CHECK (interview_type IN ('Technical', 'HR', 'System Design')),
  interviewer TEXT,
  problem_solving_score INTEGER CHECK (problem_solving_score IS NULL OR (problem_solving_score BETWEEN 0 AND 100)),
  code_quality_score INTEGER CHECK (code_quality_score IS NULL OR (code_quality_score BETWEEN 0 AND 100)),
  communication_score INTEGER CHECK (communication_score IS NULL OR (communication_score BETWEEN 0 AND 100)),
  confidence_score INTEGER CHECK (confidence_score IS NULL OR (confidence_score BETWEEN 0 AND 100)),
  feedback TEXT,
  interview_date DATE DEFAULT CURRENT_DATE
);

-- F. aptitude_tests
CREATE TABLE public.aptitude_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  section TEXT NOT NULL CHECK (section IN ('Quantitative', 'Logical', 'Verbal', 'Mixed')),
  total_questions INTEGER NOT NULL CHECK (total_questions > 0),
  correct_answers INTEGER NOT NULL CHECK (correct_answers >= 0 AND correct_answers <= total_questions),
  time_taken_minutes INTEGER NOT NULL CHECK (time_taken_minutes > 0),
  test_date DATE DEFAULT CURRENT_DATE
);

-- G. goals
CREATE TABLE public.goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('DSA', 'Project', 'Mock Interview', 'Aptitude', 'Other')),
  target_value INTEGER NOT NULL CHECK (target_value > 0),
  current_value INTEGER NOT NULL DEFAULT 0 CHECK (current_value >= 0),
  deadline DATE,
  status TEXT NOT NULL CHECK (status IN ('Active', 'Completed', 'Overdue'))
);

-- ============================================================================
-- 2. TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_profiles_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profiles_updated_at();

-- ============================================================================
-- 3. INDEXES
-- ============================================================================

-- Case- and whitespace-normalized uniqueness for student skills
CREATE UNIQUE INDEX idx_student_skills_unique_ci
  ON public.student_skills (student_id, LOWER(TRIM(skill_name)));

CREATE INDEX idx_student_skills_student_id
  ON public.student_skills (student_id);

CREATE INDEX idx_student_skills_student_category
  ON public.student_skills (student_id, category);

CREATE INDEX idx_dsa_attempts_student_id
  ON public.dsa_attempts (student_id);

CREATE INDEX idx_dsa_attempts_topic
  ON public.dsa_attempts (topic);

CREATE INDEX idx_dsa_attempts_solved_at
  ON public.dsa_attempts (solved_at DESC);

CREATE INDEX idx_dsa_attempts_student_status
  ON public.dsa_attempts (student_id, status);

CREATE INDEX idx_dsa_attempts_student_difficulty
  ON public.dsa_attempts (student_id, difficulty);

CREATE INDEX idx_projects_student_id
  ON public.projects (student_id);

CREATE INDEX idx_projects_student_status
  ON public.projects (student_id, status);

CREATE INDEX idx_mock_interviews_student_id
  ON public.mock_interviews (student_id);

CREATE INDEX idx_mock_interviews_date
  ON public.mock_interviews (interview_date DESC);

CREATE INDEX idx_mock_interviews_student_type
  ON public.mock_interviews (student_id, interview_type);

CREATE INDEX idx_aptitude_tests_student_id
  ON public.aptitude_tests (student_id);

CREATE INDEX idx_aptitude_tests_date
  ON public.aptitude_tests (test_date DESC);

CREATE INDEX idx_aptitude_tests_student_section
  ON public.aptitude_tests (student_id, section);

CREATE INDEX idx_goals_student_id
  ON public.goals (student_id);

CREATE INDEX idx_goals_deadline
  ON public.goals (deadline);

CREATE INDEX idx_goals_student_status
  ON public.goals (student_id, status);

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dsa_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aptitude_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;

-- profiles policies (auth.uid() = id)
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_delete_own"
  ON public.profiles
  FOR DELETE
  TO authenticated
  USING (auth.uid() = id);

-- student_skills policies (auth.uid() = student_id)
CREATE POLICY "student_skills_select_own"
  ON public.student_skills
  FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id);

CREATE POLICY "student_skills_insert_own"
  ON public.student_skills
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "student_skills_update_own"
  ON public.student_skills
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "student_skills_delete_own"
  ON public.student_skills
  FOR DELETE
  TO authenticated
  USING (auth.uid() = student_id);

-- dsa_attempts policies (auth.uid() = student_id)
CREATE POLICY "dsa_attempts_select_own"
  ON public.dsa_attempts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id);

CREATE POLICY "dsa_attempts_insert_own"
  ON public.dsa_attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "dsa_attempts_update_own"
  ON public.dsa_attempts
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "dsa_attempts_delete_own"
  ON public.dsa_attempts
  FOR DELETE
  TO authenticated
  USING (auth.uid() = student_id);

-- projects policies (auth.uid() = student_id)
CREATE POLICY "projects_select_own"
  ON public.projects
  FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id);

CREATE POLICY "projects_insert_own"
  ON public.projects
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "projects_update_own"
  ON public.projects
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "projects_delete_own"
  ON public.projects
  FOR DELETE
  TO authenticated
  USING (auth.uid() = student_id);

-- mock_interviews policies (auth.uid() = student_id)
CREATE POLICY "mock_interviews_select_own"
  ON public.mock_interviews
  FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id);

CREATE POLICY "mock_interviews_insert_own"
  ON public.mock_interviews
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "mock_interviews_update_own"
  ON public.mock_interviews
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "mock_interviews_delete_own"
  ON public.mock_interviews
  FOR DELETE
  TO authenticated
  USING (auth.uid() = student_id);

-- aptitude_tests policies (auth.uid() = student_id)
CREATE POLICY "aptitude_tests_select_own"
  ON public.aptitude_tests
  FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id);

CREATE POLICY "aptitude_tests_insert_own"
  ON public.aptitude_tests
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "aptitude_tests_update_own"
  ON public.aptitude_tests
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "aptitude_tests_delete_own"
  ON public.aptitude_tests
  FOR DELETE
  TO authenticated
  USING (auth.uid() = student_id);

-- goals policies (auth.uid() = student_id)
CREATE POLICY "goals_select_own"
  ON public.goals
  FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id);

CREATE POLICY "goals_insert_own"
  ON public.goals
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "goals_update_own"
  ON public.goals
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "goals_delete_own"
  ON public.goals
  FOR DELETE
  TO authenticated
  USING (auth.uid() = student_id);
