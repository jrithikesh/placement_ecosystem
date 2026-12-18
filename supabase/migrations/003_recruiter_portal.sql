-- INFINIX 26: Placement Intelligence Ecosystem
-- Stage 9: Recruiter Portal, Role Access Control, Student Consent & Job Matching

-- ============================================================================
-- 1. ROLE REGISTRY & STUDENT DISCOVERY CONSENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('student', 'recruiter', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Backfill existing students safely into user_roles.
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'student'
FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.student_recruiter_consent (
  student_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_discoverable BOOLEAN NOT NULL DEFAULT FALSE,
  share_display_name BOOLEAN NOT NULL DEFAULT TRUE,
  share_education BOOLEAN NOT NULL DEFAULT TRUE,
  share_aptitude_summary BOOLEAN NOT NULL DEFAULT TRUE,
  share_interview_summary BOOLEAN NOT NULL DEFAULT TRUE,
  share_profile_links BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_student_recruiter_consent_updated_at ON public.student_recruiter_consent;
CREATE TRIGGER trg_student_recruiter_consent_updated_at
  BEFORE UPDATE ON public.student_recruiter_consent
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profiles_updated_at();

-- ============================================================================
-- 2. COMPANIES, RECRUITERS, JOBS, APPLICATIONS, AND NOTES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  industry TEXT NOT NULL,
  website TEXT,
  description TEXT,
  verification_status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (verification_status IN ('Pending', 'Verified', 'Rejected')),
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_companies_updated_at ON public.companies;
CREATE TRIGGER trg_companies_updated_at
  BEFORE UPDATE ON public.companies
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profiles_updated_at();

-- Prevent client/recruiter sessions from self-verifying a company via UPDATE.
CREATE OR REPLACE FUNCTION public.guard_company_verification_status()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
    RAISE EXCEPTION 'Company verification_status can only be modified by an administrator.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_company_verification_status ON public.companies;
CREATE TRIGGER trg_guard_company_verification_status
  BEFORE UPDATE ON public.companies
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_company_verification_status();

CREATE TABLE IF NOT EXISTS public.recruiter_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  recruiter_name TEXT NOT NULL,
  designation TEXT NOT NULL,
  official_email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_recruiter_profiles_updated_at ON public.recruiter_profiles;
CREATE TRIGGER trg_recruiter_profiles_updated_at
  BEFORE UPDATE ON public.recruiter_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profiles_updated_at();

CREATE TABLE IF NOT EXISTS public.jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  recruiter_id UUID NOT NULL REFERENCES public.recruiter_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  employment_type TEXT NOT NULL
    CHECK (employment_type IN ('Full-Time', 'Internship', 'Full-Time + Internship', 'Contract')),
  required_skills TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  preferred_skills TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  eligibility_criteria TEXT,
  min_cgpa NUMERIC(3,2) CHECK (min_cgpa IS NULL OR (min_cgpa >= 0 AND min_cgpa <= 10)),
  min_aptitude_score INTEGER CHECK (min_aptitude_score IS NULL OR (min_aptitude_score BETWEEN 0 AND 100)),
  min_dsa_solved INTEGER CHECK (min_dsa_solved IS NULL OR min_dsa_solved >= 0),
  application_deadline DATE,
  location TEXT NOT NULL,
  work_mode TEXT NOT NULL CHECK (work_mode IN ('On-Site', 'Hybrid', 'Remote')),
  openings INTEGER NOT NULL DEFAULT 1 CHECK (openings > 0),
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Published', 'Closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_jobs_updated_at ON public.jobs;
CREATE TRIGGER trg_jobs_updated_at
  BEFORE UPDATE ON public.jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profiles_updated_at();

-- Require company verification before a job can be published.
CREATE OR REPLACE FUNCTION public.guard_job_publish_requires_verified_company()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status TEXT;
BEGIN
  IF NEW.status = 'Published' THEN
    SELECT verification_status INTO v_status
    FROM public.companies
    WHERE id = NEW.company_id;

    IF COALESCE(v_status, 'Pending') <> 'Verified' THEN
      RAISE EXCEPTION 'Only verified companies can publish job opportunities.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_job_publish ON public.jobs;
CREATE TRIGGER trg_guard_job_publish
  BEFORE INSERT OR UPDATE ON public.jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_job_publish_requires_verified_company();

CREATE TABLE IF NOT EXISTS public.job_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'Applied'
    CHECK (status IN ('Applied', 'Under Review', 'Shortlisted', 'Rejected')),
  cover_note TEXT,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_job_applications_job_student UNIQUE (job_id, student_id)
);

DROP TRIGGER IF EXISTS trg_job_applications_updated_at ON public.job_applications;
CREATE TRIGGER trg_job_applications_updated_at
  BEFORE UPDATE ON public.job_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profiles_updated_at();

CREATE TABLE IF NOT EXISTS public.recruiter_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.job_applications(id) ON DELETE CASCADE,
  recruiter_id UUID NOT NULL REFERENCES public.recruiter_profiles(id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_recruiter_notes_updated_at ON public.recruiter_notes;
CREATE TRIGGER trg_recruiter_notes_updated_at
  BEFORE UPDATE ON public.recruiter_notes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profiles_updated_at();

-- ============================================================================
-- 3. INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_companies_verification_status ON public.companies(verification_status);
CREATE INDEX IF NOT EXISTS idx_recruiter_profiles_company_id ON public.recruiter_profiles(company_id);
CREATE INDEX IF NOT EXISTS idx_jobs_company_id ON public.jobs(company_id);
CREATE INDEX IF NOT EXISTS idx_jobs_recruiter_id ON public.jobs(recruiter_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status_deadline ON public.jobs(status, application_deadline);
CREATE INDEX IF NOT EXISTS idx_job_applications_job_id ON public.job_applications(job_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_student_id ON public.job_applications(student_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_status ON public.job_applications(status);
CREATE INDEX IF NOT EXISTS idx_recruiter_notes_application_id ON public.recruiter_notes(application_id);
CREATE INDEX IF NOT EXISTS idx_student_recruiter_consent_discoverable
  ON public.student_recruiter_consent(is_discoverable)
  WHERE is_discoverable = TRUE;

-- ============================================================================
-- 4. SECURITY DEFINER ROLE HELPERS (AVOID RLS RECURSION)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.user_roles
  WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_recruiter_company_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT company_id
  FROM public.recruiter_profiles
  WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_verified_recruiter()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.recruiter_profiles rp ON rp.id = ur.user_id
    JOIN public.companies c ON c.id = rp.company_id
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'recruiter'
      AND c.verification_status = 'Verified'
  );
$$;

-- ============================================================================
-- 5. CONSENT-GATED CANDIDATE DISCOVERY RPC (VERIFIED RECRUITERS ONLY)
--    Never exposes email, phone, private DSA notes, AI interview prep,
--    interview feedback, goals, or Risk & Recovery data.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_consented_candidates_for_recruiter(
  p_student_id UUID DEFAULT NULL
)
RETURNS TABLE (
  student_id UUID,
  display_name TEXT,
  is_anonymized BOOLEAN,
  department TEXT,
  graduation_year INTEGER,
  cgpa NUMERIC(3,2),
  target_role TEXT,
  github_url TEXT,
  linkedin_url TEXT,
  leetcode_url TEXT,
  share_education BOOLEAN,
  share_aptitude_summary BOOLEAN,
  share_interview_summary BOOLEAN,
  share_profile_links BOOLEAN,
  skills JSONB,
  projects JSONB,
  dsa_attempts JSONB,
  aptitude_tests JSONB,
  mock_interviews JSONB,
  preferred_roles TEXT[],
  preferred_technologies TEXT[]
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_id UUID;
  v_verified BOOLEAN;
  v_role TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT ur.role INTO v_role
  FROM public.user_roles ur
  WHERE ur.user_id = auth.uid();

  IF COALESCE(v_role, '') <> 'recruiter' THEN
    RAISE EXCEPTION 'Forbidden: recruiter role required';
  END IF;

  SELECT rp.company_id, (c.verification_status = 'Verified')
  INTO v_company_id, v_verified
  FROM public.recruiter_profiles rp
  JOIN public.companies c ON c.id = rp.company_id
  WHERE rp.id = auth.uid();

  IF v_company_id IS NULL OR NOT COALESCE(v_verified, FALSE) THEN
    -- Unverified recruiters do not receive candidate discovery access.
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    p.id AS student_id,
    CASE
      WHEN COALESCE(src.share_display_name, TRUE) THEN p.full_name
      ELSE 'Candidate #' || UPPER(SUBSTRING(p.id::text FROM 1 FOR 6))
    END AS display_name,
    NOT COALESCE(src.share_display_name, TRUE) AS is_anonymized,
    CASE WHEN COALESCE(src.share_education, TRUE) THEN p.department ELSE NULL END AS department,
    CASE WHEN COALESCE(src.share_education, TRUE) THEN p.graduation_year ELSE NULL END AS graduation_year,
    CASE WHEN COALESCE(src.share_education, TRUE) THEN p.cgpa ELSE NULL END AS cgpa,
    p.target_role,
    CASE WHEN COALESCE(src.share_profile_links, FALSE) THEN p.github_url ELSE NULL END AS github_url,
    CASE WHEN COALESCE(src.share_profile_links, FALSE) THEN p.linkedin_url ELSE NULL END AS linkedin_url,
    CASE WHEN COALESCE(src.share_profile_links, FALSE) THEN p.leetcode_url ELSE NULL END AS leetcode_url,
    COALESCE(src.share_education, TRUE) AS share_education,
    COALESCE(src.share_aptitude_summary, TRUE) AS share_aptitude_summary,
    COALESCE(src.share_interview_summary, TRUE) AS share_interview_summary,
    COALESCE(src.share_profile_links, FALSE) AS share_profile_links,
    COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', ss.id,
        'skill_name', ss.skill_name,
        'category', ss.category,
        'proficiency', ss.proficiency,
        'evidence_note', ss.evidence_note
      ) ORDER BY ss.created_at DESC)
      FROM public.student_skills ss
      WHERE ss.student_id = p.id
    ), '[]'::jsonb) AS skills,
    COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', pr.id,
        'title', pr.title,
        'description', pr.description,
        'tech_stack', COALESCE(pr.tech_stack, '{}'::text[]),
        'status', pr.status,
        'repo_url', CASE WHEN COALESCE(src.share_profile_links, FALSE) THEN pr.repo_url ELSE NULL END,
        'live_url', CASE WHEN COALESCE(src.share_profile_links, FALSE) THEN pr.live_url ELSE NULL END,
        'created_at', pr.created_at
      ) ORDER BY pr.created_at DESC)
      FROM public.projects pr
      WHERE pr.student_id = p.id
    ), '[]'::jsonb) AS projects,
    COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', da.id,
        'title', da.title,
        'platform', da.platform,
        'topic', da.topic,
        'difficulty', da.difficulty,
        'status', da.status,
        'solved_at', da.solved_at,
        'created_at', da.created_at
      ) ORDER BY da.created_at DESC)
      FROM public.dsa_attempts da
      WHERE da.student_id = p.id
    ), '[]'::jsonb) AS dsa_attempts,
    CASE
      WHEN COALESCE(src.share_aptitude_summary, TRUE) THEN COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'id', at.id,
          'section', at.section,
          'total_questions', at.total_questions,
          'correct_answers', at.correct_answers,
          'time_taken_minutes', at.time_taken_minutes,
          'test_date', at.test_date
        ) ORDER BY at.test_date DESC)
        FROM public.aptitude_tests at
        WHERE at.student_id = p.id
      ), '[]'::jsonb)
      ELSE '[]'::jsonb
    END AS aptitude_tests,
    CASE
      WHEN COALESCE(src.share_interview_summary, TRUE) THEN COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'id', mi.id,
          'interview_type', mi.interview_type,
          'problem_solving_score', mi.problem_solving_score,
          'code_quality_score', mi.code_quality_score,
          'communication_score', mi.communication_score,
          'confidence_score', mi.confidence_score,
          'interview_date', mi.interview_date
        ) ORDER BY mi.interview_date DESC)
        FROM public.mock_interviews mi
        WHERE mi.student_id = p.id
      ), '[]'::jsonb)
      ELSE '[]'::jsonb
    END AS mock_interviews,
    COALESCE(cp.preferred_roles, '{}'::text[]) AS preferred_roles,
    COALESCE(cp.preferred_technologies, '{}'::text[]) AS preferred_technologies
  FROM public.profiles p
  LEFT JOIN public.student_recruiter_consent src ON src.student_id = p.id
  LEFT JOIN public.career_preferences cp ON cp.student_id = p.id
  WHERE (p_student_id IS NULL OR p.id = p_student_id)
    AND (
      COALESCE(src.is_discoverable, FALSE) = TRUE
      OR EXISTS (
        SELECT 1
        FROM public.job_applications ja
        JOIN public.jobs j ON j.id = ja.job_id
        WHERE ja.student_id = p.id
          AND j.company_id = v_company_id
      )
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_consented_candidates_for_recruiter(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_consented_candidates_for_recruiter(UUID) TO authenticated;

-- ============================================================================
-- 6. ROW LEVEL SECURITY POLICIES FOR STAGE 9 TABLES
-- ============================================================================

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_recruiter_consent ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruiter_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruiter_notes ENABLE ROW LEVEL SECURITY;

-- user_roles
DROP POLICY IF EXISTS "user_roles_select_own" ON public.user_roles;
CREATE POLICY "user_roles_select_own"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_roles_insert_own" ON public.user_roles;
CREATE POLICY "user_roles_insert_own"
  ON public.user_roles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND (
      role = 'student'
      OR (
        role = 'recruiter'
        AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid())
      )
    )
  );

-- student_recruiter_consent
DROP POLICY IF EXISTS "student_consent_select_own" ON public.student_recruiter_consent;
CREATE POLICY "student_consent_select_own"
  ON public.student_recruiter_consent
  FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id);

DROP POLICY IF EXISTS "student_consent_insert_own" ON public.student_recruiter_consent;
CREATE POLICY "student_consent_insert_own"
  ON public.student_recruiter_consent
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "student_consent_update_own" ON public.student_recruiter_consent;
CREATE POLICY "student_consent_update_own"
  ON public.student_recruiter_consent
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "student_consent_delete_own" ON public.student_recruiter_consent;
CREATE POLICY "student_consent_delete_own"
  ON public.student_recruiter_consent
  FOR DELETE
  TO authenticated
  USING (auth.uid() = student_id);

-- companies
DROP POLICY IF EXISTS "companies_select_own_or_verified" ON public.companies;
CREATE POLICY "companies_select_own_or_verified"
  ON public.companies
  FOR SELECT
  TO authenticated
  USING (
    created_by = auth.uid()
    OR id = public.current_recruiter_company_id()
    OR verification_status = 'Verified'
  );

DROP POLICY IF EXISTS "companies_insert_recruiter" ON public.companies;
CREATE POLICY "companies_insert_recruiter"
  ON public.companies
  FOR INSERT
  TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND verification_status = 'Pending'
    AND public.current_user_role() = 'recruiter'
  );

DROP POLICY IF EXISTS "companies_update_owner" ON public.companies;
CREATE POLICY "companies_update_owner"
  ON public.companies
  FOR UPDATE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR id = public.current_recruiter_company_id()
  )
  WITH CHECK (
    created_by = auth.uid()
    OR id = public.current_recruiter_company_id()
  );

-- recruiter_profiles
DROP POLICY IF EXISTS "recruiter_profiles_select_own" ON public.recruiter_profiles;
CREATE POLICY "recruiter_profiles_select_own"
  ON public.recruiter_profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "recruiter_profiles_insert_own" ON public.recruiter_profiles;
CREATE POLICY "recruiter_profiles_insert_own"
  ON public.recruiter_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = id
    AND public.current_user_role() = 'recruiter'
    AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid())
  );

DROP POLICY IF EXISTS "recruiter_profiles_update_own" ON public.recruiter_profiles;
CREATE POLICY "recruiter_profiles_update_own"
  ON public.recruiter_profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- jobs
DROP POLICY IF EXISTS "jobs_select_recruiter_or_published" ON public.jobs;
CREATE POLICY "jobs_select_recruiter_or_published"
  ON public.jobs
  FOR SELECT
  TO authenticated
  USING (
    (
      public.current_user_role() = 'recruiter'
      AND company_id = public.current_recruiter_company_id()
    )
    OR (
      status = 'Published'
      AND EXISTS (
        SELECT 1
        FROM public.companies c
        WHERE c.id = company_id
          AND c.verification_status = 'Verified'
      )
    )
  );

DROP POLICY IF EXISTS "jobs_insert_recruiter" ON public.jobs;
CREATE POLICY "jobs_insert_recruiter"
  ON public.jobs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.current_user_role() = 'recruiter'
    AND recruiter_id = auth.uid()
    AND company_id = public.current_recruiter_company_id()
  );

DROP POLICY IF EXISTS "jobs_update_recruiter" ON public.jobs;
CREATE POLICY "jobs_update_recruiter"
  ON public.jobs
  FOR UPDATE
  TO authenticated
  USING (
    public.current_user_role() = 'recruiter'
    AND company_id = public.current_recruiter_company_id()
  )
  WITH CHECK (
    public.current_user_role() = 'recruiter'
    AND company_id = public.current_recruiter_company_id()
  );

DROP POLICY IF EXISTS "jobs_delete_recruiter" ON public.jobs;
CREATE POLICY "jobs_delete_recruiter"
  ON public.jobs
  FOR DELETE
  TO authenticated
  USING (
    public.current_user_role() = 'recruiter'
    AND company_id = public.current_recruiter_company_id()
  );

-- job_applications
DROP POLICY IF EXISTS "job_applications_select_student_or_recruiter" ON public.job_applications;
CREATE POLICY "job_applications_select_student_or_recruiter"
  ON public.job_applications
  FOR SELECT
  TO authenticated
  USING (
    student_id = auth.uid()
    OR (
      public.current_user_role() = 'recruiter'
      AND EXISTS (
        SELECT 1
        FROM public.jobs j
        WHERE j.id = job_id
          AND j.company_id = public.current_recruiter_company_id()
      )
    )
  );

DROP POLICY IF EXISTS "job_applications_insert_student" ON public.job_applications;
CREATE POLICY "job_applications_insert_student"
  ON public.job_applications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    student_id = auth.uid()
    AND public.current_user_role() = 'student'
    AND status = 'Applied'
    AND EXISTS (
      SELECT 1
      FROM public.jobs j
      JOIN public.companies c ON c.id = j.company_id
      WHERE j.id = job_id
        AND j.status = 'Published'
        AND c.verification_status = 'Verified'
    )
  );

DROP POLICY IF EXISTS "job_applications_update_recruiter" ON public.job_applications;
CREATE POLICY "job_applications_update_recruiter"
  ON public.job_applications
  FOR UPDATE
  TO authenticated
  USING (
    public.current_user_role() = 'recruiter'
    AND EXISTS (
      SELECT 1
      FROM public.jobs j
      WHERE j.id = job_id
        AND j.company_id = public.current_recruiter_company_id()
    )
  )
  WITH CHECK (
    public.current_user_role() = 'recruiter'
    AND EXISTS (
      SELECT 1
      FROM public.jobs j
      WHERE j.id = job_id
        AND j.company_id = public.current_recruiter_company_id()
    )
  );

-- recruiter_notes (strictly recruiter-private)
DROP POLICY IF EXISTS "recruiter_notes_select_company" ON public.recruiter_notes;
CREATE POLICY "recruiter_notes_select_company"
  ON public.recruiter_notes
  FOR SELECT
  TO authenticated
  USING (
    public.current_user_role() = 'recruiter'
    AND EXISTS (
      SELECT 1
      FROM public.job_applications ja
      JOIN public.jobs j ON j.id = ja.job_id
      WHERE ja.id = application_id
        AND j.company_id = public.current_recruiter_company_id()
    )
  );

DROP POLICY IF EXISTS "recruiter_notes_insert_owner" ON public.recruiter_notes;
CREATE POLICY "recruiter_notes_insert_owner"
  ON public.recruiter_notes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.current_user_role() = 'recruiter'
    AND recruiter_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.job_applications ja
      JOIN public.jobs j ON j.id = ja.job_id
      WHERE ja.id = application_id
        AND j.company_id = public.current_recruiter_company_id()
    )
  );

DROP POLICY IF EXISTS "recruiter_notes_update_owner" ON public.recruiter_notes;
CREATE POLICY "recruiter_notes_update_owner"
  ON public.recruiter_notes
  FOR UPDATE
  TO authenticated
  USING (
    public.current_user_role() = 'recruiter'
    AND recruiter_id = auth.uid()
  )
  WITH CHECK (
    public.current_user_role() = 'recruiter'
    AND recruiter_id = auth.uid()
  );

DROP POLICY IF EXISTS "recruiter_notes_delete_owner" ON public.recruiter_notes;
CREATE POLICY "recruiter_notes_delete_owner"
  ON public.recruiter_notes
  FOR DELETE
  TO authenticated
  USING (
    public.current_user_role() = 'recruiter'
    AND recruiter_id = auth.uid()
  );
