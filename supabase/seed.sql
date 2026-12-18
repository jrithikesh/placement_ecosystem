-- INFINIX 26: Placement Intelligence Ecosystem
-- Stage 1: Realistic Seed Data for a Verified Demo Student Account
--
-- PREREQUISITE:
-- 1. Create a real authentication user in Supabase Auth (Authentication -> Users -> Add User)
--    with email: demo.student@infinix26.edu
-- 2. Create (or let onboarding create) the matching row in public.profiles with that user's UUID.
--    (See README.md for the exact SQL / Dashboard setup steps.)
-- 3. Execute this seed script in the Supabase SQL Editor or via Supabase CLI.

DO $$
DECLARE
  v_demo_email CONSTANT TEXT := 'demo.student@infinix26.edu';
  v_student_id UUID;
BEGIN
  -- Resolve the real authenticated demo user and ensure their profile exists
  SELECT p.id
    INTO v_student_id
    FROM public.profiles p
   WHERE LOWER(p.email) = LOWER(v_demo_email)
   LIMIT 1;

  IF v_student_id IS NULL THEN
    SELECT u.id
      INTO v_student_id
      FROM auth.users u
     WHERE LOWER(u.email) = LOWER(v_demo_email)
     LIMIT 1;

    IF v_student_id IS NULL THEN
      RAISE EXCEPTION
        'Demo auth user (%) not found in auth.users. Create the user in Supabase Auth and its profile in public.profiles before running seed.sql.',
        v_demo_email;
    END IF;

    RAISE EXCEPTION
      'Demo auth user (%) exists (id=%), but no matching row exists in public.profiles. Insert the demo profile row first before running seed.sql.',
      v_demo_email,
      v_student_id;
  END IF;

  -- Clean previous seed records for this demo user so the script can be re-run safely
  DELETE FROM public.student_skills WHERE student_id = v_student_id;
  DELETE FROM public.dsa_attempts WHERE student_id = v_student_id;
  DELETE FROM public.projects WHERE student_id = v_student_id;
  DELETE FROM public.mock_interviews WHERE student_id = v_student_id;
  DELETE FROM public.aptitude_tests WHERE student_id = v_student_id;
  DELETE FROM public.goals WHERE student_id = v_student_id;

  -- 1. Technical Skills (4)
  INSERT INTO public.student_skills (student_id, skill_name, category, proficiency, evidence_note)
  VALUES
    (
      v_student_id,
      'TypeScript & Next.js',
      'Full-Stack Web',
      'Advanced',
      'Built type-safe App Router applications with Zod validation and SSR.'
    ),
    (
      v_student_id,
      'PostgreSQL & SQL Tuning',
      'Databases',
      'Intermediate',
      'Designed normalized schemas, composite indexes, and RLS policies.'
    ),
    (
      v_student_id,
      'Data Structures & Algorithms',
      'Core CS',
      'Intermediate',
      'Consistent LeetCode practice across graphs, DP, trees, and sliding window.'
    ),
    (
      v_student_id,
      'Distributed Systems Basics',
      'System Design',
      'Beginner',
      'Studied caching, rate limiting, and read-replica trade-offs.'
    );

  -- 2. DSA Attempts (16 problems across multiple topics)
  INSERT INTO public.dsa_attempts (
    student_id, title, platform, problem_url, topic, difficulty, status, notes, ai_interview_notes, solved_at
  )
  VALUES
    (
      v_student_id,
      'Two Sum',
      'LeetCode',
      'https://leetcode.com/problems/two-sum/',
      'Arrays & Hashing',
      'Easy',
      'Solved',
      'Single-pass hash map lookup in O(n) time and O(n) space.',
      '{"time_complexity": "O(n)", "space_complexity": "O(n)", "follow_up": "Sorted two-pointer variant"}'::jsonb,
      CURRENT_DATE - 21
    ),
    (
      v_student_id,
      'Group Anagrams',
      'LeetCode',
      'https://leetcode.com/problems/group-anagrams/',
      'Arrays & Hashing',
      'Medium',
      'Solved',
      'Used 26-char frequency tuple key instead of sorting each string.',
      NULL,
      CURRENT_DATE - 19
    ),
    (
      v_student_id,
      'Container With Most Water',
      'LeetCode',
      'https://leetcode.com/problems/container-with-most-water/',
      'Two Pointers',
      'Medium',
      'Solved',
      'Greedy inward move on the shorter boundary wall.',
      NULL,
      CURRENT_DATE - 18
    ),
    (
      v_student_id,
      'Longest Substring Without Repeating Characters',
      'LeetCode',
      'https://leetcode.com/problems/longest-substring-without-repeating-characters/',
      'Sliding Window',
      'Medium',
      'Solved',
      'Tracked last seen character index to jump left pointer cleanly.',
      '{"time_complexity": "O(n)", "space_complexity": "O(min(n, charset))"}'::jsonb,
      CURRENT_DATE - 16
    ),
    (
      v_student_id,
      'Minimum Window Substring',
      'LeetCode',
      'https://leetcode.com/problems/minimum-window-substring/',
      'Sliding Window',
      'Hard',
      'Needs Revision',
      'Off-by-one when decrementing formed count; re-practice without hints.',
      NULL,
      CURRENT_DATE - 15
    ),
    (
      v_student_id,
      'Valid Parentheses',
      'LeetCode',
      'https://leetcode.com/problems/valid-parentheses/',
      'Stack',
      'Easy',
      'Solved',
      'Standard closing-to-opening delimiter map with stack.',
      NULL,
      CURRENT_DATE - 14
    ),
    (
      v_student_id,
      'Daily Temperatures',
      'LeetCode',
      'https://leetcode.com/problems/daily-temperatures/',
      'Stack',
      'Medium',
      'Solved',
      'Monotonic decreasing stack storing indices.',
      NULL,
      CURRENT_DATE - 13
    ),
    (
      v_student_id,
      'Search in Rotated Sorted Array',
      'LeetCode',
      'https://leetcode.com/problems/search-in-rotated-sorted-array/',
      'Binary Search',
      'Medium',
      'Solved',
      'Identify sorted half before narrowing target bounds.',
      NULL,
      CURRENT_DATE - 11
    ),
    (
      v_student_id,
      'LRU Cache',
      'LeetCode',
      'https://leetcode.com/problems/lru-cache/',
      'Linked List',
      'Medium',
      'Needs Revision',
      'Sentinel head/tail doubly linked list + hash map; review edge case for capacity 1.',
      '{"key_insight": "Dummy head and tail eliminate null checks on eviction"}'::jsonb,
      CURRENT_DATE - 10
    ),
    (
      v_student_id,
      'Binary Tree Level Order Traversal',
      'LeetCode',
      'https://leetcode.com/problems/binary-tree-level-order-traversal/',
      'Trees',
      'Medium',
      'Solved',
      'BFS queue capturing snapshot size per depth level.',
      NULL,
      CURRENT_DATE - 9
    ),
    (
      v_student_id,
      'Lowest Common Ancestor of a Binary Tree',
      'LeetCode',
      'https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/',
      'Trees',
      'Medium',
      'Solved',
      'Post-order recursion returning non-null branch or current root.',
      NULL,
      CURRENT_DATE - 8
    ),
    (
      v_student_id,
      'Number of Islands',
      'LeetCode',
      'https://leetcode.com/problems/number-of-islands/',
      'Graphs',
      'Medium',
      'Solved',
      'Iterative BFS flood fill to avoid stack overflow on large grids.',
      NULL,
      CURRENT_DATE - 6
    ),
    (
      v_student_id,
      'Course Schedule',
      'LeetCode',
      'https://leetcode.com/problems/course-schedule/',
      'Graphs',
      'Medium',
      'Solved',
      'Kahn topological sort with in-degree queue.',
      NULL,
      CURRENT_DATE - 5
    ),
    (
      v_student_id,
      'Coin Change',
      'LeetCode',
      'https://leetcode.com/problems/coin-change/',
      'Dynamic Programming',
      'Medium',
      'Solved',
      '1D bottom-up DP initialized to amount + 1 sentinel.',
      NULL,
      CURRENT_DATE - 4
    ),
    (
      v_student_id,
      'Longest Increasing Subsequence',
      'GeeksforGeeks',
      'https://www.geeksforgeeks.org/longest-increasing-subsequence-dp-3/',
      'Dynamic Programming',
      'Medium',
      'Attempted',
      'Implemented O(n^2) DP; need to write patience-sorting O(n log n) solution.',
      NULL,
      CURRENT_DATE - 2
    ),
    (
      v_student_id,
      'Kth Largest Element in a Stream',
      'LeetCode',
      'https://leetcode.com/problems/kth-largest-element-in-a-stream/',
      'Heap / Priority Queue',
      'Easy',
      'Solved',
      'Maintained min-heap of size k.',
      NULL,
      CURRENT_DATE - 1
    );

  -- 3. Projects (3)
  INSERT INTO public.projects (student_id, title, description, tech_stack, status, repo_url, live_url)
  VALUES
    (
      v_student_id,
      'CampusQueue — Placement Drive Scheduler',
      'Slot booking and recruiter panel coordination system handling concurrent interview schedules.',
      ARRAY['Next.js', 'TypeScript', 'PostgreSQL', 'Tailwind CSS'],
      'Completed',
      'https://github.com/demo-student/campus-queue',
      'https://campus-queue-demo.vercel.app'
    ),
    (
      v_student_id,
      'QueryLens — SQL Execution Plan Explainer',
      'Web tool that parses PostgreSQL EXPLAIN ANALYZE JSON output and flags sequential scans.',
      ARRAY['React', 'TypeScript', 'PostgreSQL', 'Recharts'],
      'Completed',
      'https://github.com/demo-student/query-lens',
      NULL
    ),
    (
      v_student_id,
      'PrepPulse — Behavioral Mock Review Companion',
      'Structured STAR-method feedback tracker and rubric evaluator for campus interview prep.',
      ARRAY['Next.js', 'Supabase', 'Zod', 'Lucide'],
      'In Progress',
      'https://github.com/demo-student/prep-pulse',
      NULL
    );

  -- 4. Mock Interviews (4)
  INSERT INTO public.mock_interviews (
    student_id, interview_type, interviewer, problem_solving_score, code_quality_score, communication_score, confidence_score, feedback, interview_date
  )
  VALUES
    (
      v_student_id,
      'Technical',
      'Alumni Mentor — Backend Engineer',
      74,
      78,
      72,
      70,
      'Strong edge-case recognition on arrays; verbalize time complexity before coding.',
      CURRENT_DATE - 20
    ),
    (
      v_student_id,
      'Technical',
      'Faculty Placement Panel',
      84,
      82,
      80,
      79,
      'Clean graph traversal implementation and clear dry-run walkthrough.',
      CURRENT_DATE - 12
    ),
    (
      v_student_id,
      'System Design',
      'Senior SDE Reviewer',
      76,
      75,
      81,
      76,
      'Good API contract design; dive deeper into database partitioning and cache invalidation.',
      CURRENT_DATE - 7
    ),
    (
      v_student_id,
      'HR',
      'Campus Career Coach',
      82,
      80,
      88,
      85,
      'Concise STAR stories around project trade-offs and team conflict resolution.',
      CURRENT_DATE - 3
    );

  -- 5. Aptitude Tests (5)
  INSERT INTO public.aptitude_tests (
    student_id, section, total_questions, correct_answers, time_taken_minutes, test_date
  )
  VALUES
    (v_student_id, 'Quantitative', 25, 18, 28, CURRENT_DATE - 18),
    (v_student_id, 'Logical', 20, 17, 21, CURRENT_DATE - 14),
    (v_student_id, 'Verbal', 25, 22, 19, CURRENT_DATE - 10),
    (v_student_id, 'Mixed', 40, 31, 42, CURRENT_DATE - 5),
    (v_student_id, 'Quantitative', 30, 25, 30, CURRENT_DATE - 1);

  -- 6. Preparation Goals (4)
  INSERT INTO public.goals (
    student_id, title, category, target_value, current_value, deadline, status
  )
  VALUES
    (
      v_student_id,
      'Solve 150 Blind/NeetCode DSA Problems',
      'DSA',
      150,
      86,
      CURRENT_DATE + 30,
      'Active'
    ),
    (
      v_student_id,
      'Complete 3 Production-Grade Portfolio Projects',
      'Project',
      3,
      2,
      CURRENT_DATE + 21,
      'Active'
    ),
    (
      v_student_id,
      'Finish 4 Timed Quantitative & Mixed Aptitude Drills',
      'Aptitude',
      4,
      4,
      CURRENT_DATE - 2,
      'Completed'
    ),
    (
      v_student_id,
      'Complete 5 Peer System Design Mock Rounds',
      'Mock Interview',
      5,
      2,
      CURRENT_DATE - 1,
      'Overdue'
    );

  -- 7. Stage 9 Demo Discovery Consent (demo student only)
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_student_id, 'student')
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.student_recruiter_consent (
    student_id,
    is_discoverable,
    share_display_name,
    share_education,
    share_aptitude_summary,
    share_interview_summary,
    share_profile_links
  )
  VALUES (v_student_id, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE)
  ON CONFLICT (student_id) DO NOTHING;
END;
$$;

-- Stage 9 Optional Controlled Demo Recruiter Seed
-- Runs when `demo.recruiter@infinix26.edu` has been created in Supabase Auth (Users -> Add User).
DO $$
DECLARE
  v_recruiter_email CONSTANT TEXT := 'demo.recruiter@infinix26.edu';
  v_recruiter_id UUID;
  v_company_id UUID;
  v_job_fullstack_id UUID;
  v_job_sde_id UUID;
BEGIN
  SELECT u.id
    INTO v_recruiter_id
    FROM auth.users u
   WHERE LOWER(u.email) = LOWER(v_recruiter_email)
   LIMIT 1;

  IF v_recruiter_id IS NULL THEN
    RAISE NOTICE 'Optional demo recruiter (%) not found in auth.users; skipping Stage 9 recruiter seed.', v_recruiter_email;
    RETURN;
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_recruiter_id, 'recruiter')
  ON CONFLICT (user_id) DO NOTHING;

  SELECT rp.company_id
    INTO v_company_id
    FROM public.recruiter_profiles rp
   WHERE rp.id = v_recruiter_id;

  IF v_company_id IS NULL THEN
    INSERT INTO public.companies (
      name,
      industry,
      website,
      description,
      verification_status,
      created_by
    )
    VALUES (
      'Veridian Systems Campus Hiring',
      'Enterprise Software & Cloud Infrastructure',
      'https://veridiansystems.example.com',
      'Product engineering group hiring campus graduates for full-stack web platforms and distributed backend services.',
      'Verified',
      v_recruiter_id
    )
    RETURNING id INTO v_company_id;
  ELSE
    UPDATE public.companies
       SET verification_status = 'Verified'
     WHERE id = v_company_id;
  END IF;

  INSERT INTO public.recruiter_profiles (
    id,
    company_id,
    recruiter_name,
    designation,
    official_email
  )
  VALUES (
    v_recruiter_id,
    v_company_id,
    'Meera Nair',
    'Lead University Recruiting Partner',
    v_recruiter_email
  )
  ON CONFLICT (id) DO UPDATE
    SET company_id = EXCLUDED.company_id,
        recruiter_name = EXCLUDED.recruiter_name,
        designation = EXCLUDED.designation;

  IF NOT EXISTS (
    SELECT 1 FROM public.jobs WHERE company_id = v_company_id
  ) THEN
    INSERT INTO public.jobs (
      company_id,
      recruiter_id,
      title,
      description,
      employment_type,
      required_skills,
      preferred_skills,
      eligibility_criteria,
      min_cgpa,
      min_aptitude_score,
      min_dsa_solved,
      application_deadline,
      location,
      work_mode,
      openings,
      status
    )
    VALUES (
      v_company_id,
      v_recruiter_id,
      'Full-Stack Software Engineer (Campus 2026)',
      'Build customer-facing TypeScript and Next.js applications backed by PostgreSQL APIs and clean validation pipelines.',
      'Full-Time',
      ARRAY['TypeScript', 'React', 'Next.js', 'PostgreSQL', 'Tailwind CSS'],
      ARRAY['Node.js', 'Zod', 'Docker', 'System Design'],
      'B.Tech / B.E. CSE or IT with strong web engineering portfolio projects.',
      7.50,
      70,
      10,
      CURRENT_DATE + 45,
      'Bengaluru, India',
      'Hybrid',
      4,
      'Published'
    )
    RETURNING id INTO v_job_fullstack_id;

    INSERT INTO public.jobs (
      company_id,
      recruiter_id,
      title,
      description,
      employment_type,
      required_skills,
      preferred_skills,
      eligibility_criteria,
      min_cgpa,
      min_aptitude_score,
      min_dsa_solved,
      application_deadline,
      location,
      work_mode,
      openings,
      status
    )
    VALUES (
      v_company_id,
      v_recruiter_id,
      'Backend Systems Intern (Summer)',
      'Work on core API services, database query tuning, and algorithmic problem solving across microservices.',
      'Internship',
      ARRAY['Python', 'SQL', 'PostgreSQL', 'Git'],
      ARRAY['Redis', 'Docker', 'TypeScript'],
      'Pre-final or final year engineering students with demonstrated SQL or backend work.',
      7.00,
      65,
      12,
      CURRENT_DATE + 30,
      'Hyderabad, India',
      'On-Site',
      3,
      'Published'
    )
    RETURNING id INTO v_job_sde_id;
  END IF;
END;
$$;
