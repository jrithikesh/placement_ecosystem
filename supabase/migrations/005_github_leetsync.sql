-- INFINIX 26: Placement Intelligence Ecosystem
-- Automatic GitHub / LeetSync DSA Synchronization Migration

-- ============================================================================
-- 1. GITHUB CONNECTIONS (PER-STUDENT OAUTH / GITHUB APP CONNECTION)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.github_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  github_user_id BIGINT NOT NULL,
  github_username TEXT NOT NULL,
  github_profile_url TEXT NOT NULL,
  avatar_url TEXT,
  selected_repository_id BIGINT,
  selected_repository_name TEXT,
  selected_repository_url TEXT,
  selected_repository_branch TEXT,
  access_token_encrypted TEXT,
  token_expires_at TIMESTAMPTZ,
  connected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_synced_at TIMESTAMPTZ,
  sync_status TEXT NOT NULL DEFAULT 'connected'
    CHECK (sync_status IN ('connected', 'syncing', 'completed', 'no_new_problems', 'failed', 'disconnected')),
  sync_error TEXT,
  last_imported_count INTEGER NOT NULL DEFAULT 0 CHECK (last_imported_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_github_connections_updated_at ON public.github_connections;
CREATE TRIGGER trg_github_connections_updated_at
  BEFORE UPDATE ON public.github_connections
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profiles_updated_at();

CREATE INDEX IF NOT EXISTS idx_github_connections_student_id
  ON public.github_connections(student_id);

-- ============================================================================
-- 2. EXTEND dsa_attempts FOR GITHUB PROVENANCE & PENDING METADATA
-- ============================================================================

-- Allow difficulty to be NULL when metadata enrichment cannot confirm difficulty yet
ALTER TABLE public.dsa_attempts
  ALTER COLUMN difficulty DROP NOT NULL;

ALTER TABLE public.dsa_attempts
  DROP CONSTRAINT IF EXISTS dsa_attempts_difficulty_check;

ALTER TABLE public.dsa_attempts
  ADD CONSTRAINT dsa_attempts_difficulty_check
  CHECK (difficulty IS NULL OR difficulty IN ('Easy', 'Medium', 'Hard'));

-- Allow 'Synced from GitHub' status distinct from verified 'Solved'
ALTER TABLE public.dsa_attempts
  DROP CONSTRAINT IF EXISTS dsa_attempts_status_check;

ALTER TABLE public.dsa_attempts
  ADD CONSTRAINT dsa_attempts_status_check
  CHECK (status IN ('Solved', 'Attempted', 'Needs Revision', 'Synced from GitHub'));

ALTER TABLE public.dsa_attempts
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'manual'
    CHECK (source IN ('manual', 'github')),
  ADD COLUMN IF NOT EXISTS source_repository_url TEXT,
  ADD COLUMN IF NOT EXISTS source_file_url TEXT,
  ADD COLUMN IF NOT EXISTS source_file_path TEXT,
  ADD COLUMN IF NOT EXISTS problem_slug TEXT,
  ADD COLUMN IF NOT EXISTS programming_language TEXT,
  ADD COLUMN IF NOT EXISTS metadata_source TEXT NOT NULL DEFAULT 'manual'
    CHECK (metadata_source IN ('manual', 'github_file', 'github_readme', 'external_api', 'pending')),
  ADD COLUMN IF NOT EXISTS metadata_confidence TEXT NOT NULL DEFAULT 'verified'
    CHECK (metadata_confidence IN ('verified', 'inferred', 'pending')),
  ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'manual'
    CHECK (verification_status IN ('manual', 'github_solution_uploaded', 'leetcode_verified', 'attempted')),
  ADD COLUMN IF NOT EXISTS manual_override_fields TEXT[] NOT NULL DEFAULT '{}'::TEXT[];

CREATE INDEX IF NOT EXISTS idx_dsa_attempts_student_source
  ON public.dsa_attempts(student_id, source);

CREATE INDEX IF NOT EXISTS idx_dsa_attempts_student_slug
  ON public.dsa_attempts(student_id, problem_slug)
  WHERE problem_slug IS NOT NULL;

-- ============================================================================
-- 3. GITHUB IMPORT TRACKING (DUPLICATE & RENAME PROTECTION)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.github_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  repository_id BIGINT NOT NULL,
  file_path TEXT NOT NULL,
  commit_sha TEXT NOT NULL,
  blob_sha TEXT,
  problem_slug TEXT,
  dsa_attempt_id UUID NOT NULL REFERENCES public.dsa_attempts(id) ON DELETE CASCADE,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_github_imports_student_repo_path UNIQUE (student_id, repository_id, file_path)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_github_imports_student_repo_slug
  ON public.github_imports(student_id, repository_id, problem_slug)
  WHERE problem_slug IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_github_imports_student_id
  ON public.github_imports(student_id);

CREATE INDEX IF NOT EXISTS idx_github_imports_dsa_attempt_id
  ON public.github_imports(dsa_attempt_id);

DROP TRIGGER IF EXISTS trg_github_imports_updated_at ON public.github_imports;
CREATE OR REPLACE FUNCTION public.set_github_imports_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.last_updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_github_imports_updated_at
  BEFORE UPDATE ON public.github_imports
  FOR EACH ROW
  EXECUTE FUNCTION public.set_github_imports_updated_at();

-- ============================================================================
-- 4. ROW LEVEL SECURITY (STRICT PER-STUDENT ISOLATION)
-- ============================================================================

ALTER TABLE public.github_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.github_imports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "github_connections_select_own" ON public.github_connections;
CREATE POLICY "github_connections_select_own"
  ON public.github_connections
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = student_id
    AND public.current_user_role() = 'student'
  );

DROP POLICY IF EXISTS "github_connections_insert_own" ON public.github_connections;
CREATE POLICY "github_connections_insert_own"
  ON public.github_connections
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = student_id
    AND public.current_user_role() = 'student'
  );

DROP POLICY IF EXISTS "github_connections_update_own" ON public.github_connections;
CREATE POLICY "github_connections_update_own"
  ON public.github_connections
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

DROP POLICY IF EXISTS "github_connections_delete_own" ON public.github_connections;
CREATE POLICY "github_connections_delete_own"
  ON public.github_connections
  FOR DELETE
  TO authenticated
  USING (
    auth.uid() = student_id
    AND public.current_user_role() = 'student'
  );

DROP POLICY IF EXISTS "github_imports_select_own" ON public.github_imports;
CREATE POLICY "github_imports_select_own"
  ON public.github_imports
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = student_id
    AND public.current_user_role() = 'student'
  );

DROP POLICY IF EXISTS "github_imports_insert_own" ON public.github_imports;
CREATE POLICY "github_imports_insert_own"
  ON public.github_imports
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = student_id
    AND public.current_user_role() = 'student'
  );

DROP POLICY IF EXISTS "github_imports_update_own" ON public.github_imports;
CREATE POLICY "github_imports_update_own"
  ON public.github_imports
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

DROP POLICY IF EXISTS "github_imports_delete_own" ON public.github_imports;
CREATE POLICY "github_imports_delete_own"
  ON public.github_imports
  FOR DELETE
  TO authenticated
  USING (
    auth.uid() = student_id
    AND public.current_user_role() = 'student'
  );
