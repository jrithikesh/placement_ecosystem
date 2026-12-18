# INFINIX 26 — Placement Intelligence Ecosystem

A campus-level placement preparation and career intelligence platform built with a modular monolithic Next.js App Router architecture and Supabase PostgreSQL.

## Project Documentation & Hackathon Submission Report

- **Full Project Report (Markdown):** [INFINIX 26 Project Report (`docs/INFINIX_26_PROJECT_REPORT.md`)](docs/INFINIX_26_PROJECT_REPORT.md)
- **Formatted Submission Report (PDF):** [INFINIX 26 Project Report PDF (`docs/INFINIX_26_PROJECT_REPORT.pdf`)](docs/INFINIX_26_PROJECT_REPORT.pdf)

> Comprehensive 24-section engineering and product documentation covering problem statement compliance, core tracking modules, Career DNA, Placement Risk & Recovery, 5-Round AI Interview Arena, Consent-Gated Recruiter Portal, per-student GitHub–LeetSync workflow, architecture diagrams, 18-table PostgreSQL RLS schema, scoring methodologies, and verification evidence.

## Technology Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling & UI:** Tailwind CSS v4, shadcn/ui, Lucide React
- **Database & Auth:** Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`, `@supabase/supabase-js`)
- **Validation & Forms:** Zod, React Hook Form (`@hookform/resolvers`)
- **Data Visualization:** Recharts

## Installation

```bash
npm install
```

## Environment Variables

Copy `.env.example` to `.env.local` and populate your project credentials:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_gemini_server_api_key
GITHUB_APP_CLIENT_ID=your_github_app_client_id
GITHUB_APP_CLIENT_SECRET=your_github_app_client_secret
GITHUB_APP_REDIRECT_URI=http://localhost:3000/api/github/callback
GITHUB_TOKEN_ENCRYPTION_KEY=your_64_hex_char_aes256_secret
```

> **Security note:** `GEMINI_API_KEY`, `GITHUB_APP_CLIENT_SECRET`, and `GITHUB_TOKEN_ENCRYPTION_KEY` are strictly server-only and must never be prefixed with `NEXT_PUBLIC_` or imported into client components.

## Prerequisites – LeetCode to GitHub Integration

Automatic DSA synchronization in INFINIX 26 reads solution files from each student's personal GitHub repository populated by **LeetSync**. Simply connecting a GitHub account to INFINIX 26 does **not** retroactively or automatically pull LeetCode history unless LeetSync has already pushed your solutions into that GitHub repository.

### Student Setup Workflow

1. Create or sign in to your **LeetCode** account.
2. Install the **LeetSync Chrome extension** from the official Chrome Web Store:
   [LeetSync – LeetCode to GitHub Sync](https://chromewebstore.google.com/detail/leetsync-leetcode-to-gith/ppkbejeolfcbaomanmbpjdbkfcjfhjnd) (`https://chromewebstore.google.com/detail/leetsync-leetcode-to-gith/ppkbejeolfcbaomanmbpjdbkfcjfhjnd`).
3. Open LeetSync in Chrome, sign in, and connect your individual GitHub account.
4. Configure LeetSync to push your accepted LeetCode submissions to a dedicated personal GitHub repository, and verify that solutions appear in that repository.
5. Sign in to **INFINIX 26** using your student account.
6. Open **DSA Tracker** (`/student/dsa`) and click **Connect GitHub** under the GitHub / LeetSync integration panel.
7. Select the exact same GitHub repository you configured in LeetSync.
8. Click **Save Repository & Sync** to import your existing solution files from that repository.
9. Click **Sync Now** in the DSA Tracker whenever you push new solutions to import incremental updates without duplicating existing records.

### Important Clarifications

- **External prerequisite:** The LeetSync Chrome extension is an external browser prerequisite; INFINIX 26 does not replace LeetSync or sync directly inside LeetCode.
- **Repository readiness required:** Students must configure LeetSync and push solutions to their chosen GitHub repository before expecting automatic updates in INFINIX 26. Merely connecting GitHub does not automatically import LeetCode history.
- **GitHub-only read scope:** INFINIX 26 imports solution metadata and file references from GitHub (with read-only repository metadata/contents permissions); it never accesses private LeetCode account credentials, cookies, or private LeetCode endpoints.
- **Manual fallback remains available:** Installing the Chrome extension is optional—students who do not install LeetSync can continue logging and editing problems manually via **Add Manual Entry** in the DSA Tracker.

## Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com).
2. From **Project Settings → API**, copy the **Project URL** and **anon public key** into `.env.local`.
3. Ensure Email/Password authentication is enabled under **Authentication → Providers**.

## Running Migrations

Execute the SQL migrations in exact numerical order against your Supabase database (`supabase/migrations/001_init.sql` through `005_github_leetsync.sql`) using either option:

- **Supabase SQL Editor:** Open **SQL Editor → New Query**, paste and run each migration file sequentially:
  1. `supabase/migrations/001_init.sql` (7 core student tables, indexes, constraints, and RLS)
  2. `supabase/migrations/002_career_dna.sql` (`career_preferences` table and RLS)
  3. `supabase/migrations/003_recruiter_portal.sql` (`user_roles`, consent gating, companies, recruiter profiles, jobs, applications, notes, and role helpers)
  4. `supabase/migrations/004_interview_arena.sql` (`interview_arena_sessions` and RLS)
  5. `supabase/migrations/005_github_leetsync.sql` (`github_connections`, `github_imports`, `dsa_attempts` source/provenance columns, and RLS)
- **Supabase CLI (if linked):**
  ```bash
  supabase db push
  ```

## Seeding Demo Data

`supabase/seed.sql` never fabricates `auth.users` IDs. Create a real demo authentication user and profile first:

1. In Supabase Dashboard, go to **Authentication → Users → Add User → Create new user**.
2. Use the email `demo.student@infinix26.edu` and set a password (auto-confirm the user).
3. Copy the newly created user's UUID and insert their profile row in the **SQL Editor**:

```sql
INSERT INTO public.profiles (
  id,
  full_name,
  email,
  department,
  graduation_year,
  cgpa,
  target_role,
  target_companies,
  github_url,
  linkedin_url,
  leetcode_url
)
VALUES (
  '<DEMO_AUTH_USER_UUID>',
  'Aarav Mehta',
  'demo.student@infinix26.edu',
  'Computer Science & Engineering',
  2027,
  8.74,
  'Software Development Engineer',
  ARRAY['Atlassian', 'Razorpay', 'Microsoft'],
  'https://github.com/demo-student',
  'https://linkedin.com/in/demo-student',
  'https://leetcode.com/u/demo-student'
);
```

4. Run the contents of `supabase/seed.sql` in the **SQL Editor**. It populates 16 DSA problems, 4 technical skills, 3 projects, 4 mock interviews, 5 aptitude tests, and 4 preparation goals for `demo.student@infinix26.edu`.

## Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
