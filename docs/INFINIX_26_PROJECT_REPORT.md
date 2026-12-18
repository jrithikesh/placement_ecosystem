# INFINIX 26 — Placement Intelligence Ecosystem

> **Definitive Project Architecture, Engineering & Product Report**  
> **Project Track:** Placement Preparation & Progress Tracking Platform  
> **Architecture:** Modular Monolithic Full-Stack Next.js 16 (App Router) + Supabase PostgreSQL (RLS) + Google Gemini AI + GitHub OAuth / LeetSync  
> **Live Repository:** [github.com/jrithikesh/placement_ecosystem](https://github.com/jrithikesh/placement_ecosystem)  
> **Report Date:** December 2026

---

## Table of Contents

1. [Cover Page](#1-cover-page)
2. [Executive Summary](#2-executive-summary)
3. [Original Problem Statement](#3-original-problem-statement)
4. [Understanding the Customer's Problem](#4-understanding-the-customers-problem)
5. [Our Proposed Solution — INFINIX 26](#5-our-proposed-solution--infinix-26)
6. [Complete Functional Requirement Fulfilment Matrix](#6-complete-functional-requirement-fulfilment-matrix)
7. [Detailed Core Module Explanations](#7-detailed-core-module-explanations)
8. [Additional Innovations and Their Real-World Value](#8-additional-innovations-and-their-real-world-value)
9. [Complete Student Journey](#9-complete-student-journey)
10. [Recruiter Journey and Talent Discovery](#10-recruiter-journey-and-talent-discovery)
11. [AI-Powered Capabilities](#11-ai-powered-capabilities)
12. [Career Intelligence and Placement Readiness](#12-career-intelligence-and-placement-readiness)
13. [System Architecture](#13-system-architecture)
14. [Technology Stack and Engineering Decisions](#14-technology-stack-and-engineering-decisions)
15. [Database Architecture and Data Flow](#15-database-architecture-and-data-flow)
16. [Security, Authentication and Privacy Architecture](#16-security-authentication-and-privacy-architecture)
17. [UI/UX Design Philosophy](#17-uiux-design-philosophy)
18. [Analytics, Scoring Methodology and Intelligence Engines](#18-analytics-scoring-methodology-and-intelligence-engines)
19. [GitHub–LeetSync Integration Workflow](#19-githubleetsync-integration-workflow)
20. [Testing, Quality Assurance and Engineering Validation](#20-testing-quality-assurance-and-engineering-validation)
21. [Stakeholder Benefits](#21-stakeholder-benefits)
22. [Product Differentiation and Innovation](#22-product-differentiation-and-innovation)
23. [Future Product Vision](#23-future-product-vision)
24. [Conclusion](#24-conclusion)

---

## 1. Cover Page

| Field | Specification |
| :--- | :--- |
| **Platform Name** | **INFINIX 26 — Placement Intelligence Ecosystem** |
| **Problem Statement Track** | Placement Preparation & Progress Tracking Platform |
| **Engineering Scope** | Full-Stack Student Portal, Deterministic Analytics & Intelligence Engines, Five-Round AI Interview Arena, Consent-Gated Recruiter Portal, and Per-Student GitHub / LeetSync Pipeline |
| **Primary Stack** | Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript 5, Tailwind CSS `4.3.3`, shadcn/ui, Recharts `3.11.3`, Zod `4.6.7`, Supabase (`@supabase/ssr`, PostgreSQL + RLS), `@google/genai` (`gemini-3.5-flash-lite`) |
| **Database Footprint** | **18** PostgreSQL tables across 5 versioned SQL migrations (`001`–`005`), all deployed and active with strict Row-Level Security |
| **Application Footprint** | **54** built routes (`30+` authenticated REST API handlers, `12` Student Portal views, `8` Recruiter Portal views, public landing/auth views) |
| **Automated Validation** | **47/47** deterministic & integration unit tests passing across 9 suites; zero TypeScript errors; zero ESLint errors/warnings; zero client-exposed secrets |

![INFINIX 26 Landing Page](./assets/landing-page.png)  
*Figure 1.1 — INFINIX 26 public landing interface (`/`), highlighting role entry points for Students and Recruiters along with the institutional Warm Ivory, Forest Charcoal, Sage, Burnt Amber, and Slate visual design tokens.*

---

## 2. Executive Summary

Campus placements represent one of the highest-stakes transitions in undergraduate engineering education, yet student preparation remains deeply fragmented. Learners track coding problems in spreadsheets or isolated competitive programming accounts, store technical projects across disparate repositories, attend mock interviews whose feedback disappears in chat logs, take timed aptitude quizzes without longitudinal trend analysis, and prepare without structured visibility into how well their effort aligns with actual job descriptions. On the hiring side, campus recruiters struggle to separate unverified resume claims from genuine, evidence-backed engineering skill without violating student privacy.

**INFINIX 26 — Placement Intelligence Ecosystem** resolves this gap cleanly. It fulfills every single requirement of the **Placement Preparation & Progress Tracking Platform** specification—student profile management, DSA problem tracking, topic-wise mastery, project and technical skill portfolios, mock interview evaluation, quantitative/logical/verbal aptitude analytics, personal goal tracking, and visual progress dashboards—using strict server-side authentication, schema validation, and PostgreSQL Row-Level Security (RLS).

Rather than stopping at passive record-keeping, INFINIX 26 extends the core platform into six tightly integrated innovations backed by transparent mathematics and consent-first security:

1. **AI Problem-to-Interview Engine:** Converts any logged DSA problem into a structured technical interview study pack (pattern intuition, trade-offs, 3 distinct interview variations with reveal-on-demand approaches, 5 tailored follow-ups, edge cases, and common pitfalls) cached directly in PostgreSQL JSONB to eliminate redundant AI latency and API cost.
2. **Career DNA (Profiling & Role Matching):** Computes a 5-dimensional evidence profile and deterministically evaluates compatibility across **10 curated software and data career roles**, explicitly distinguishing *project-demonstrated evidence* from *self-reported skills* and separating *Evidence Confidence* from *Compatibility Score*.
3. **Placement Risk & Recovery Intelligence:** Evaluates 6 preparation risk dimensions (`Low`, `Moderate`, `High`, `Critical`) alongside a separate data-completeness score, surfacing concrete immediate, weekly, and 30-day recovery roadmaps convertible directly into tracked student goals without duplicate entries.
4. **Five-Round Interactive Interview Arena:** Simulates an end-to-end ~40-minute placement assessment across **Aptitude (curated key-verified)**, **DSA Coding & Complexity**, **Technical Core CS**, **Project Defence (strictly grounded in the student's actual portfolio)**, and **HR & Behavioural** rounds, persisting drafts and producing consolidated performance reports.
5. **Consent-Gated Recruiter Portal:** Equips verified campus employers with company onboarding, job management, deterministic evidence-based candidate discovery, private evaluation notes, and application shortlisting—governed by granular student consent toggles and PostgreSQL `SECURITY DEFINER` RPC projection.
6. **Per-Student GitHub / LeetSync Auto-Synchronisation:** Eliminates manual coding-log friction by allowing each student to connect their individual GitHub account (`jrithikesh` verified live in OAuth + repository discovery) via AES-256-GCM encrypted read-only credentials, parse their personal LeetSync Chrome extension repository across nested folders and languages, enrich problem difficulty/topics from public LeetCode catalog metadata, and deduplicate synced records seamlessly with existing manual DSA entries.

Every quantitative readiness score, streak counter, Career DNA match percentage, Placement Risk tier, Aptitude accuracy figure, and Recruiter compatibility score is computed **deterministically in pure TypeScript** (`0` invented metrics, `0` opaque AI black-box scores). Generative AI (`gemini-3.5-flash-lite`, executed strictly server-side with Zod schema validation) is reserved exclusively for qualitative synthesis—explanation, variation authoring, open-ended rubric review, and narrative coaching—ensuring institutional credibility, repeatability, and graceful availability even if upstream AI quotas fluctuate.

---

## 3. Original Problem Statement

Below is the exact original hackathon project specification preserved verbatim from project inception:

> **Project Title:** Placement Preparation & Progress Tracking Platform
>
> **Problem Statement:**
> "Students preparing for campus placements often struggle to monitor their progress across coding practice, technical projects and mock interviews. Develop a centralized platform that tracks preparation activities, monitors performance through analytics and helps students identify areas requiring improvement."
>
> **Functional Requirements:**
> - Student profile management.
> - DSA problem-solving tracker.
> - Topic-wise coding progress.
> - Project and technical skill management.
> - Mock interview score tracking.
> - Aptitude performance tracking.
> - Personal goal setting.
> - Progress analytics and visual dashboards.

Every architectural choice in INFINIX 26 traces back to these eight requirements as the bedrock of the platform.

---

## 4. Understanding the Customer's Problem

Students preparing for campus hiring cohorts typically manage five disconnected preparation workstreams simultaneously:

- **Siloed Algorithmic Practice:** Coding submissions live across LeetCode, GeeksforGeeks, or local scripts. Without unified topic aggregation, a student who solves 40 Array problems and 1 Graph problem sees only "41 solved" rather than recognizing critical coverage gaps in Dynamic Programming or Trees, nor do they track problems marked *Needs Revision*.
- **Unstructured Interview Preparation:** Solving a problem once does not guarantee interview readiness. Students frequently fail follow-up questions in live rounds (*"What if input size doubles?", "Can you optimize space?", "How does a minor constraint shift change the invariant?"*) because static solution logs lack guided active-recall variations.
- **Disconnected Projects & Claimed Skills:** Learners list technologies like PostgreSQL or Docker on resumes without linking shipped repositories, live deployments, or structured project execution milestones—leaving both the student and hiring teams unable to separate self-reported familiarity from verified implementation.
- **Ephemeral Feedback in Mock Interviews & Aptitude:** Scorecards from mock interviews (problem solving, code quality, communication, confidence) and quantitative/logical/verbal drills are rarely correlated over time. Declining accuracy in Quantitative speed or Communication dips remain invisible until placement drives begin.
- **Directionless Goal Setting & Late Gap Discovery:** Goals created in note apps lack automatic progress alignment against deadlines. Students often realize only during final placement weeks which skills are missing for target roles such as Backend Engineer, Data Analyst, or ML Engineer.
- **Friction Between Preparation & Hiring Verification:** Even well-prepared students spend dozens of hours manually re-entering coding activity and repeating identical credentials, while recruiters waste screening bandwidth parsing unstandardized PDFs without privacy-safe access to real coding and project evidence.

---

## 5. Our Proposed Solution — INFINIX 26

**INFINIX 26 — Placement Intelligence Ecosystem** addresses every facet of this lifecycle in a single **modular monolithic Next.js 16 architecture** backed by **Supabase Auth and PostgreSQL**.

### Architectural Philosophy

Rather than stitching together fragile microservices or maintaining a generic dashboard wrapper, INFINIX 26 unifies **three functional layers** into one cohesive application:

1. **System of Record (Stages 1–3, Stage 11):** Authenticated, schema-validated tracking across student academic profiles, categorized technical skills, manual + GitHub/LeetSync-imported DSA logs, shipped projects, 4-dimension mock interviews, timed aptitude tests, and deadline-bound goals.
2. **Deterministic Intelligence Layer (Stages 4, 7, 8, 9):** Pure TypeScript analytical engines calculate weighted topic mastery, distinct-day streaks, multi-factor readiness scores, Career DNA role alignment (`10` roles), Placement Risk diagnostics (`6` dimensions), and consent-scoped job matching without AI hallucination or black-box opacity.
3. **Structured AI & Active Assessment Layer (Stages 5, 10):** Server-isolated Google Gemini (`gemini-3.5-flash-lite`) transforms saved DSA entries into rich Problem-to-Interview study guides, powers open-ended rubric assessment in the 5-round Interview Arena, and synthesizes clear coaching narratives alongside deterministic metrics.

Through explicit dual portals—the **Student Portal (`/student/*`)** and the **Recruiter Portal (`/recruiter/*`)**—INFINIX 26 closes the loop between daily technical preparation and verified campus recruitment while ensuring every record belongs strictly to its owner via PostgreSQL Row-Level Security (`auth.uid()`).

---

## 6. Complete Functional Requirement Fulfilment Matrix

The following matrix demonstrates exact 1-to-1 compliance with all eight original functional requirements alongside the ecosystem extensions built cleanly atop each core pillar.

| # | Original Functional Requirement | INFINIX 26 Implementation | Database Table(s) | API Endpoint(s) | UI Route(s) | Practical Benefit & Ecosystem Extension |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Student profile management** | Academic details (`department`, `graduation_year`, validated `cgpa` `0–10`), `target_role`, `target_companies[]`, verified profile URLs (`GitHub`, `LinkedIn`, `LeetCode`, `Resume`), automatic auth profile sync, plus granular recruiter discoverability consent controls. | `profiles`, `user_roles`, `student_recruiter_consent` | `GET/PATCH /api/profile`, `GET/PATCH /api/student/consent` | `/student/profile`, `/register` | Centralizes academic identity, anchors recruiter eligibility filtering cleanly, and keeps student privacy under explicit opt-in consent. |
| **2** | **DSA problem-solving tracker** | Full CRUD for DSA attempts across platforms, difficulty levels (`Easy`, `Medium`, `Hard`), statuses (`Solved`, `Attempted`, `Needs Revision`, `Synced from GitHub`), solution URLs, reflection notes, **plus AI Problem-to-Interview study packs & GitHub LeetSync auto-import**. | `dsa_attempts`, `github_connections`, `github_imports` | `GET/POST /api/dsa`, `PATCH/DELETE /api/dsa/[id]`, `POST /api/dsa/[id]/interview-prep`, `/api/github/*` | `/student/dsa` | Eliminates repetitive logging via GitHub–LeetSync sync while preserving manual entry and turning each problem into structured interview mastery. |
| **3** | **Topic-wise coding progress** | Tracks **11 core DSA topics** (`Arrays`, `Strings`, `Linked Lists`, `Stacks`, `Queues`, `Trees`, `Graphs`, `Dynamic Programming`, `Greedy`, `Binary Search`, `Recursion`) with difficulty-weighted mastery scores (`1 / 2 / 3 pts` out of `15`), topic chips, and weak-topic detection. | `dsa_attempts` | `GET /api/analytics/dashboard`, `GET /api/dsa` | `/student/dashboard`, `/student/dsa` | Exposes blind spots (e.g., high revision ratios or under-practiced Graphs/DP) rather than rewarding raw problem count alone. |
| **4** | **Project and technical skill management** | Categorized skills (`Language`, `Framework`, `Core CS`, `Tool`) with proficiency tiers and duplicate prevention, paired with project portfolios (`tech_stack[]`, status, `repo_url`, `live_url`). Powers demonstrated-vs-self-reported Career DNA & Interview Arena Round 4 defence. | `student_skills`, `projects` | `GET/POST /api/skills`, `PATCH/DELETE /api/skills/[id]`, `GET/POST /api/projects`, `PATCH/DELETE /api/projects/[id]` | `/student/profile`, `/student/projects` | Separates resume claims from shipped project evidence and auto-generates architecture defence questions grounded in real repositories. |
| **5** | **Mock interview score tracking** | Structured log for `Technical`, `HR`, and `System Design` interviews scoring `problem_solving_score`, `code_quality_score`, `communication_score`, and `confidence_score` (`0–100`) plus interviewer feedback and historical trend deltas. Integrated with Round 2–5 Arena simulations. | `mock_interviews`, `interview_arena_sessions` | `GET/POST /api/interviews`, `PATCH/DELETE /api/interviews/[id]`, `/api/interview-arena/sessions/*` | `/student/interviews`, `/student/interview-arena` | Detects >=10-point score drops or communication averages below 65 across sessions before campus interviews begin. |
| **6** | **Aptitude performance tracking** | Tracks `Quantitative`, `Logical`, `Verbal`, and `Mixed` test logs enforcing `total_questions > 0`, `correct_answers <= total_questions`, and positive duration; calculates section accuracy and average speed per question. Integrated with timed Round 1 Arena drills. | `aptitude_tests` | `GET/POST /api/aptitude`, `PATCH/DELETE /api/aptitude/[id]` | `/student/aptitude` | Flags sections below `60%` latest accuracy and reveals time-management bottlenecks cleanly without divide-by-zero risks. |
| **7** | **Personal goal setting** | Milestone tracker across `DSA`, `Project`, `Mock Interview`, `Aptitude`, and `Other` categories with target/current counters, dynamic overdue deadline checks, strict completion validation, and one-click conversion from Career DNA & Risk recommendations. | `goals` | `GET/POST /api/goals`, `PATCH/DELETE /api/goals/[id]` | `/student/goals`, `/student/career-dna`, `/student/risk-recovery` | Connects high-level diagnostics directly to actionable semester deadlines without mutating source records artificially. |
| **8** | **Progress analytics and visual dashboards** | Interactive 6-KPI readiness overview, weighted topic mastery bar chart, 84-day (12-week) distinct-day solving heatmap, interview dimension radar/trend lines, aptitude section charts, deterministic weak-area alerts, and module-linked next steps. | Reads across all `7` student tables + `interview_arena_sessions` | `GET /api/analytics/dashboard` | `/student/dashboard` | Converts raw preparation logs into an executive readiness view free of fabricated metrics or opaque black-box percentages. |

---

## 7. Detailed Core Module Explanations

Every core student module operates within an authenticated Server Component shell (`StudentShell`) that resolves session identity server-side via `@supabase/ssr` and renders crisp editorial views backed by Zod-validated REST APIs returning a uniform `{ data, error }` contract.

### A. Student Profile & Skills Management (`/student/profile`)

- **User Problem:** Students scatter academic metadata, competitive coding handles, and skill lists across static documents without differentiating beginner familiarity from tested strength.
- **Functionality & Workflow:** Students manage their `full_name`, read-only authentication `email`, `department`, `graduation_year`, `cgpa` (bounded `0.00–10.00`), `target_role`, `target_companies[]`, and portfolio URLs (`github_url`, `linkedin_url`, `leetcode_url`, `resume_url`). Alongside profile details, a dedicated Skills Manager captures `skill_name`, `category` (`Language`, `Framework`, `Core CS`, `Tool`), `proficiency` (`Beginner`, `Intermediate`, `Advanced`), and an `evidence_note`. Duplicate skill names per student are prevented deterministically at both the PostgreSQL unique-constraint level (`student_id, LOWER(skill_name)`) and API layer.
- **Consent Control Panel:** Embedded cleanly within profile management, students toggle `discoverable_by_recruiters`, identity display vs. anonymized alias (`Candidate-<hash>`), education visibility, portfolio links, and whether aptitude or mock interview summaries may be inspected by verified employers.
- **Analytics & Benefit:** Directly supplies Career DNA role expectations, recruiter eligibility checks (`CGPA`, graduation cohort), and GitHub profile linkage.

### B. DSA Problem Tracker (`/student/dsa`)

![DSA Preparation Tracker](./assets/dsa-tracker.png)  
*Figure 7.1 — Live DSA Tracker (`/student/dsa`) displaying problem counts (`Total Logged: 16`, `Solved: 13`, `Attempted: 1`, `Needs Revision: 2`), topic mastery chips, multi-criteria filtering, and the `Generate Interview Preparation` action per logged problem.*

- **User Problem:** Manually maintaining spreadsheets of coding attempts lacks fast status updates, revision queues, programming-language context, or interview-grade follow-up reflection.
- **Functionality & Workflow:** Supports full Create, Read, Update, and Delete workflows plus instant status switching (`Solved`, `Attempted`, `Needs Revision`, plus `Synced from GitHub` for auto-imported submissions). Students filter by topic, difficulty, status, and search by problem title. Companion **GitHub–LeetSync integration** sits cleanly above the tracker to sync personal repositories without overwriting existing manual DSA entries.
- **Data Captured:** `title`, `platform`, `problem_url`, `topic`, `difficulty`, `status`, `notes`, `solved_at`, `source`, `problem_slug`, `programming_language`, `metadata_source`, and cached `ai_interview_notes` JSONB.
- **Practical Benefit:** Every logged problem doubles as an entry point to active AI interview preparation (`POST /api/dsa/[id]/interview-prep`) and feeds directly into topic mastery and daily streak computation.

### C. Topic-Wise Coding Analytics (`/student/dashboard` & `/student/dsa`)

- **User Problem:** Raw problem totals obscure uneven preparation across core campus-interview domains.
- **Functionality & Analytics:** Aggregates DSA activity deterministically across the **11 core curriculum topics** (`Arrays`, `Strings`, `Linked Lists`, `Stacks`, `Queues`, `Trees`, `Graphs`, `Dynamic Programming`, `Greedy`, `Binary Search`, `Recursion`). Difficulty weighting assigns **1 point** per Easy solved problem, **2 points** per Medium, and **3 points** per Hard against a configurable `15`-point topic benchmark (`min(100, round(weightedPoints / 15 * 100))`).
- **Practical Benefit:** Surfacing exact difficulty breakdowns (`E / M / H`) alongside percentages prevents students from mistaking 10 trivial warm-up problems for balanced interview readiness.

### D. Projects & Technical Skill Management (`/student/projects`)

- **User Problem:** Students build academic and hackathon projects that remain invisible to analytics engines and mock interview drills.
- **Functionality & Workflow:** Clean card/list interface filtered by status (`In Progress`, `Completed`) capturing `title`, `description`, multi-tag `tech_stack[]`, `repo_url`, and `live_url`. Summary indicators display completion ratio and distinct technology breadth.
- **Ecosystem Leverage:** Listed technologies in `tech_stack[]` act as **primary empirical proof** inside Career DNA (`1.0` credit multiplier for Completed projects, `0.75` for In Progress) and automatically seed realistic architectural questions inside **Interview Arena Round 4 (Project Defence)**.

### E. Mock Interview Tracking (`/student/interviews`)

- **User Problem:** Qualitative feedback from mock rounds fades quickly, making multi-dimension score growth hard to prove or analyze.
- **Functionality & Workflow:** Records structured evaluations for `Technical`, `HR`, and `System Design` interviews with explicit `0–100` integer constraints across four rubric axes (`Problem Solving`, `Code Quality`, `Communication`, `Confidence`) plus `interviewer`, `interview_date`, and qualitative `feedback`.
- **Analytics Generated:** Computes composite per-session scores, historical deltas (latest score vs. prior baseline), average dimension breakdown, and automated weakness flags if recent communication or problem-solving averages dip below `65` or decline by `>= 10` points. Completed 5-round **Interview Arena** runs seamlessly augment overall interview analytics without double-counting records.

### F. Aptitude Tracking (`/student/aptitude`)

- **User Problem:** Quantitative, Logical, and Verbal screening rounds eliminate candidates early despite strong coding skills when accuracy or pacing lags.
- **Functionality & Workflow:** Validates every record strictly (`total_questions > 0`, `0 <= correct_answers <= total_questions`, `time_taken_minutes > 0`) across `Quantitative`, `Logical`, `Verbal`, and `Mixed` sections.
- **Analytics Generated:** Safe-guards against divide-by-zero across all empty sets, deriving overall accuracy, latest test accuracy, section-by-section accuracy profiles, average minutes per question, and historical performance charts. Any section whose latest recorded accuracy drops below `60%` raises an immediate diagnostic flag.

### G. Personal Goal Setting (`/student/goals`)

- **User Problem:** Broad resolutions (*"Learn DP"*) lack quantifiable progress bars and timely overdue alerts.
- **Functionality & Workflow:** Students manage measurable goals (`DSA`, `Project`, `Mock Interview`, `Aptitude`, `Other`) tracking `target_value`, `current_value`, `deadline`, and computed effective status (`Active`, `Completed`, `Overdue`). Completion is permitted strictly when `current_value` achieves `target_value`, and overdue detection compares against actual deadlines deterministically in read queries without mutating stored database records as a side effect.
- **Smart Goal Integration:** Priority interventions from both **Career DNA** and **Placement Risk & Recovery** include duplicate-aware *"Add to Goals"* actions so insights become enforceable deadlines in one click.

### H. Progress Analytics & Visual Dashboards (`/student/dashboard`)

![Live Student Dashboard](./assets/student-dashboard.png)  
*Figure 7.2 — Live authenticated Student Dashboard (`/student/dashboard`) rendered for seeded student Aarav Mehta (`36 total records`), presenting 6 live KPI cards, difficulty-weighted Topic-Wise DSA Mastery chart (`Recharts`), and 12-week (`84`-day) solving consistency heatmap.*

- **Functionality & Experience:** Built on React Server Components loading `computePlacementDashboardAnalytics()` directly from the student's live Supabase dataset:
  - **6 Executive KPI Cards:** DSA Solved (+ logged/revision split), DSA Streak (current, best, 30-day active days), Aptitude Avg, Interview Avg (+ score delta), Project Completion Ratio, and Active Goals (+ overdue callout).
  - **6 Recharts Visualizations:** Topic-wise weighted DSA mastery chart, 84-day (12-week) distinct-day GitHub-style solving activity heatmap, aptitude accuracy trend, aptitude section breakdown, mock interview multi-dimension profile, and goal milestone distribution.
  - **Zero Empty Filler:** New student accounts see honest `Insufficient Data` empty states with direct module CTAs rather than fabricated placeholder numbers.

---

## 8. Additional Innovations and Their Real-World Value

INFINIX 26 deliberately extends the baseline specification into six high-impact innovations that transform a passive tracker into an intelligent, connected placement ecosystem.

### 8.1 AI Problem-to-Interview Engine (`/student/dsa` + `POST /api/dsa/[id]/interview-prep`)

Simply marking a LeetCode question *Solved* leaves students vulnerable to minor twists during live technical interviews. Clicking **"Generate Interview Preparation"** on any DSA record dispatches a server-only Gemini request constrained by an exact JSON Schema and Zod validator. Every study pack structures six high-retention sections:
- **Core Algorithm & Pattern:** Underlying algorithmic pattern, plain-language intuition, proof of why the invariant works, required data structures, and exact Big-O Time/Space complexity.
- **Alternative Approaches:** Up to two genuine trade-off approaches with comparative complexity (explicitly avoiding contrived filler when alternatives do not meaningfully apply).
- **Three Distinct Variations:** Meaningful constraint mutations testing the same core concept, each rendered with an interactive **reveal-on-demand expected approach** so students actively reason before peeking at hints.
- **Five Targeted Interview Follow-ups:** Problem-specific probing questions covering scale, memory constraints, duplicates, and edge inputs.
- **Common Mistakes, Edge Cases & Interview Tips:** Actionable pitfall checklists separated cleanly for rapid pre-interview review.

Results are cached permanently in `dsa_attempts.ai_interview_notes` (`JSONB`), displaying a clear cached badge on revisit so subsequent study sessions open instantaneously with **zero duplicate AI calls**.

### 8.2 Career DNA — Intelligent Profiling & 10-Role Matching (`/student/career-dna`)

Students frequently prepare indiscriminately because they lack objective visibility into which engineering or analytical roles best match their actual track record. **Career DNA** transforms platform evidence into five normalized (`0–100`) ability dimensions—**Technical Proficiency**, **Problem-Solving Ability**, **Analytical Aptitude**, **Interview Readiness**, and **Project Experience**—and evaluates deterministic fit across a configurable 10-role catalogue (`Software Development Engineer`, `Frontend Developer`, `Backend Developer`, `Full-Stack Developer`, `Data Analyst`, `Data Scientist`, `Machine Learning Engineer`, `QA / Automation Engineer`, `Cloud / DevOps Engineer`, and `Cybersecurity Analyst`).

 Crucially, Career DNA enforces **three strict epistemic safeguards**:
1. **Demonstrated vs. Self-Reported Separation:** Skills validated inside real `projects.tech_stack[]` receive full or near-full evidence weight (`1.0` completed / `0.75` in progress), whereas self-reported profile tags receive a conservative `0.35` ceiling so students are rewarded for building proof rather than padding skill tags.
2. **Confidence vs. Compatibility Independence:** A `compatibilityScore` (`0–100`) is always paired side-by-side with a separate `confidenceScore` (`0–100` measuring data completeness) and `skillGapSeverity`. Missing data never masquerades as zero ability, and high scores on thin evidence clearly indicate `Low Confidence`.
3. **One-Click Roadmap Goal Conversion:** Missing required skills, unverified skills, and weak assessment areas map into prioritized preparation steps convertible directly into `goals`.

### 8.3 Placement Risk & Recovery Intelligence (`/student/risk-recovery`)

Waiting until campus placement drives arrive to detect falling preparation velocity leaves minimal time to recover. **Placement Risk & Recovery** evaluates six transparent preparation risk dimensions (`DSA`, `Technical Skills`, `Aptitude`, `Mock Interviews`, `Goals & Consistency`, and `Career Alignment`), classifying current readiness risk into **Low (`< 25`)**, **Moderate (`25–49`)**, **High (`50–74`)**, or **Critical (`>= 75`)** alongside an independent `dataConfidenceScore`.

Rather than labeling students negatively or fabricating placement probability predictions, the engine isolates **insufficient data** from **demonstrated decline** (e.g., inactivity decay, `>= 40%` revision backlogs, aptitude dips `< 60%`, overdue goals, or critical missing skills for target roles) and prescribes a structured, non-overwhelming recovery schedule split into **Immediate Actions**, **This Week**, and **Next 30 Days**—all convertible into tracked goals with duplicate protection.

### 8.4 Recruiter Portal & Consent-Gated Talent Discovery (`/recruiter/*`)

Most student trackers operate in isolation from employers, forcing talented undergraduates into repetitive cold applications while recruiters rely on self-reported resume bullet points. INFINIX 26 introduces a complete, verification-gated **Recruiter Portal**:
- **Employer Onboarding & Verification Guards:** Recruiters register with company metadata (`companies`, `recruiter_profiles`). Database triggers (`guard_company_verification_status()` and `guard_job_publish_requires_verified_company()`) block non-privileged users from self-approving verification or publishing open jobs before verification.
- **Consent-First Candidate Discovery:** Verified recruiters browse candidates exclusively via the PostgreSQL `SECURITY DEFINER` RPC `get_consented_candidates_for_recruiter()`, returning only students who explicitly opted in—anonymizing names when requested, stripping email addresses unconditionally, honoring education/link/aptitude/interview visibility flags, and withholding private Goals, AI prep notes, and Placement Risk narratives.
- **Deterministic Evidence Matching:** Evaluates job openings against candidate proof (`40%` required skills with project vs. self-reported differentiation, `10%` preferred skills, `25%` technical/DSA evidence, `15%` Career DNA alignment, `10%` eligibility criteria), explicitly marking unshared or missing eligibility data as `Unknown` rather than automatic rejection.
- **Pipeline & Private Notes:** Supports full application status transitions (`Applied` -> `Under Review` -> `Shortlisted` / `Rejected`) with company-scoped `recruiter_notes` completely invisible to students.

### 8.5 Interview Arena — Five-Round Placement Simulation (`/student/interview-arena`)

![Five-Round Interview Arena Architecture](./assets/workflow-interview-arena.png)  
*Figure 8.1 — Sequential five-round Interview Arena pipeline (~40 minutes total) unifying deterministic timed aptitude, AI-reviewed coding and Core CS, project-anchored architecture defence, and consolidated longitudinal analytics.*

Students routinely experience sharp context switches across multi-stage campus drives without end-to-end simulation practice. **Interview Arena** delivers a sequential, timed ~40-minute solo campus placement assessment spanning all five industry-standard rounds:
1. **Round 1 — Timed Aptitude (`6 min`):** Curated Quantitative, Logical, and Verbal MCQs graded deterministically against verified server-side answer keys (never exposed prior to submission).
2. **Round 2 — DSA Coding & Complexity (`12 min`):** Meaningful coding challenge with constraints, solution editor, approach write-up, and complexity analysis reviewed via structured AI rubric + deterministic fallback (explicitly disclosed as *AI-reviewed rather than sandbox code execution*).
3. **Round 3 — Technical Core CS (`8 min`):** Undergraduate CS fundamentals (`DBMS`, `OS`, `Computer Networks`, `OOP`, `Programming`) with misconception detection and post-submit model explanations.
4. **Round 4 — Project Defence (`8 min`):** Anchor selection from the student's actual `projects` portfolio, generating architecture, trade-off, and scaling defence questions strictly grounded in recorded `tech_stack[]` and descriptions without inventing unbuilt features.
5. **Round 5 — HR & Behavioural (`6 min`):** Structured campus placement questions evaluating communication clarity, ownership, and STAR-method reasoning without personality stereotyping.

Each completed session persists to `interview_arena_sessions`, computes an exact unweighted 5-round average readiness score (`Strong Readiness >= 82`, `Competitive Foundation >= 68`, `Developing Readiness >= 52`, `Needs Structured Practice < 52`), and links weaknesses directly back to remediation modules.

### 8.6 Individual GitHub & LeetSync Auto-Synchronisation (`/student/dsa` + `/api/github/*`)

Requiring students to type every solved LeetCode problem manually creates drop-off within weeks. INFINIX 26 automates DSA activity capture per student:
- Every student connects **their own personal GitHub account** through signed HMAC OAuth state and server-side **AES-256-GCM** encrypted token storage.
- Selecting the student's personal **LeetSync Chrome extension** repository triggers recursive Git Tree traversal supporting heterogeneous folder structures and programming languages (`.ts`, `.py`, `.java`, `.cpp`, etc.), SHA-based incremental change detection, companion README/metadata extraction, conservative public LeetCode GraphQL enrichment (with `"Metadata Pending"` honesty whenever unverified), slug-based deduplication alongside manually entered problems, and manual metadata override locks.

---

## 9. Complete Student Journey

A student's lifecycle inside INFINIX 26 connects daily practice to verified placement readiness through a cohesive workflow:

![Student Registration Flow](./assets/student-registration.png)  
*Figure 9.1 — Student registration & verification feedback (`/register`) displaying Zod-validated academic onboarding and isolated student workspace provisioning.*

![Student Sign In](./assets/student-login.png)  
*Figure 9.2 — Institutional Student Portal sign-in interface (`/login`) integrated cleanly with proxy session protection and post-login redirect validation.*

1. **Onboarding & Profile Setup (`/register` -> `/login` -> `/student/profile`):** Student registers with institutional or personal credentials, academic branch, graduation cohort, and CGPA, initializes their RLS-protected `profiles` row, adds categorized technical skills, and configures employer visibility preferences under consent controls.
2. **DSA Logging & GitHub–LeetSync Setup (`/student/dsa`):** Student installs the LeetSync Chrome extension, connects their personal GitHub account inside the DSA Tracker, selects their LeetSync repository, and syncs historical + ongoing accepted submissions alongside manual practice logs across other platforms.
3. **Deep Interview Mastery (`Generate Interview Preparation`):** For challenging topics such as Graphs or Dynamic Programming, the student generates a structured Problem-to-Interview study guide, tests themselves on the 3 constraint-shifted variations before revealing expected approaches, and reviews the cached notes before technical rounds.
4. **Portfolio, Aptitude & Mock Drills (`/student/projects`, `/student/aptitude`, `/student/interviews`):** Student ships projects with live/GitHub links, logs timed Quantitative/Logical/Verbal tests, and records mentor/peer mock interview rubric scores.
5. **Visual Analytics & Weak-Area Triage (`/student/dashboard`):** Student monitors weighted topic mastery, 84-day heatmap streaks, interview trajectory, and deterministic weak-area recommendations.
6. **Career DNA & Risk Recovery Alignment (`/student/career-dna`, `/student/risk-recovery`):** Student inspects their top matching career tracks among 10 roles, examines skill gaps separating self-reported familiarity from project proof, reviews any Preparation Risk dimensions, and converts priority recovery interventions directly into deadline-bound `goals` (`/student/goals`).
7. **Full Dress Rehearsal (`/student/interview-arena`):** Before campus recruitment drives, the student completes a 40-minute 5-round Interview Arena simulation including live Project Defence on their own shipped build.
8. **Evidence-Backed Job Discovery & Application (`/student/opportunities`):** Once ready, the student browses verified open roles, inspects transparent eligibility and skill alignment previews, submits consent-gated applications, and monitors application milestones (`Applied` -> `Under Review` -> `Shortlisted`).

---

## 10. Recruiter Journey and Talent Discovery

The **Recruiter Portal (`/recruiter/*`)** operates with dedicated Forest Charcoal sidebar branding and server-enforced role separation (`user_roles.role = 'recruiter'`), ensuring zero accidental crossover with student routes or private student records.

![Recruiter Sign In](./assets/recruiter-login.png)  
*Figure 10.1 — Recruiter Portal sign-in view (`/recruiter/login`) clearly communicating company verification gating, student email privacy, and isolation of private placement risk analytics.*

![Recruiter & Company Registration](./assets/recruiter-register.png)  
*Figure 10.2 — Employer Onboarding flow (`/recruiter/register`) collecting verified recruiter credentials and corporate metadata.*

1. **Employer Registration & Verification (`/recruiter/register` / `/recruiter/onboarding`):** Hiring managers submit recruiter identity (`name`, `designation`, `official_email`) and organization profile (`company_name`, `industry`, `website`, `description`). New companies enter `Pending` verification status, enforced by database triggers so unverified accounts cannot publish public campus roles or browse consented talent profiles unrestrictedly.
2. **Hiring Dashboard (`/recruiter/dashboard`):** Displays live database metrics across active openings, total applications, shortlisted counts, candidates awaiting review, pipeline distribution, and recent company recruiting activity.
3. **Opportunity Management (`/recruiter/jobs`, `/recruiter/jobs/[id]`):** Recruiters author structured opportunities specifying `required_skills[]`, `preferred_skills[]`, `employment_type`, `work_mode`, `location`, `openings_count`, `deadline`, and transparent eligibility thresholds (`min_cgpa`, `min_aptitude_score`, `min_dsa_solved`, `graduation_year`). Opportunities transition smoothly between `Draft`, `Open` (guarded by verified company status), and `Closed`.
4. **Consent-Gated Candidate Discovery (`/recruiter/candidates`, `/recruiter/candidates/[id]`):** Recruiters search and filter consented candidates across demonstrated project skills, self-reported skills, DSA solved volume, Career DNA alignment, and consent-permitted aptitude/interview averages. Individual candidate views clearly display evidence provenance (`Project-Demonstrated` vs. `Self-Reported`, `Unknown` where opted out) alongside deterministic job match explanations (and optional AI-summarized match rationales derived purely from consent-safe fields).
5. **Shortlisting & Team Notes (`/recruiter/applications/*`):** Recruiters advance applicants through `Under Review`, `Shortlisted`, or `Rejected`, storing internal `recruiter_notes` isolated exclusively to authenticated members of the same verified company.

---

## 11. AI-Powered Capabilities

INFINIX 26 treats generative AI with disciplined engineering rigor—never delegating numeric truth, grading keys, or privacy-sensitive calculations to probabilistic text generation.

### Strict Separation: Deterministic Computation vs. Generative AI

| Capability | Execution Type | Model / Algorithm | Validation & Safeguards |
| :--- | :--- | :--- | :--- |
| Placement Analytics, Topic Mastery, Streaks, Weak-Area Detection | **100% Deterministic** | Pure TypeScript (`src/lib/analytics/index.ts`) | Verified across 11 unit tests; safe against `NaN`/`Infinity`/empty datasets |
| Career DNA Dimensions, 10-Role Match & Confidence Scores | **100% Deterministic** | Pure TypeScript (`src/lib/career-dna/index.ts`) | Enforces `0.35` self-reported cap & non-penalization of missing data |
| Placement Risk & Recovery Classification (`Low`/`Mod`/`High`/`Critical`) | **100% Deterministic** | Pure TypeScript (`src/lib/risk-recovery/index.ts`) | Normalized 6-dimension weighting; confidence reported separately |
| Interview Arena Round 1 Aptitude Evaluation | **100% Deterministic** | Server-side Curated Bank (`question-bank.ts`) | Pre-validated answer keys stripped from unsubmitted client responses |
| Recruiter Candidate Eligibility & Job Matching Scores | **100% Deterministic** | Pure TypeScript (`src/lib/recruiter/matching.ts`) | Excludes risk scores; classifies unconsented/missing eligibility as `Unknown` |
| **DSA Problem-to-Interview Study Pack** | **Generative AI (Cached)** | `gemini-3.5-flash-lite` (`@google/genai`) | Strict Response JSON Schema + Zod parse + JSONB cache in `dsa_attempts` |
| **Interview Arena Rounds 2–5 Open-Ended Rubric Review** | **Generative AI + Deterministic Fallback** | `gemini-3.5-flash-lite` (`@google/genai`) | Anchored in explicit project fields; deterministic keyword/length rubric fallback |
| **Career DNA, Risk Recovery & Recruiter Candidate Narratives** | **Generative AI (Advisory)** | `gemini-3.5-flash-lite` (`@google/genai`) | Summarizes pre-computed metrics in plain language; cannot modify numeric scores |

### Key AI Engineering Safeguards
- **Zero Client Exposure:** `GEMINI_API_KEY` is read exclusively in server-side modules (`src/lib/ai/*`) and never prefixed with `NEXT_PUBLIC_`. Production bundle scans across all `.next/static` chunks confirm `0` occurrences.
- **Structured Output Integrity:** Gemini calls utilize `responseMimeType: "application/json"` with strict `Type.OBJECT` schema declarations and post-parse validation through Zod (`interviewPrepNotesSchema`, Arena evaluation schemas, narrative schemas) before persisting or returning data.
- **Resilience & Cost Control:** Missing keys, upstream `429` rate limits, or network faults raise clean typed errors (`GeminiServiceError`) that leave DSA CRUD, Analytics, Career DNA, Risk Recovery, and Arena Round 1 completely operational, while JSONB caching ensures previously generated DSA prep guides load in milliseconds with zero repeat token spend.

---

## 12. Career Intelligence and Placement Readiness

Traditional preparation apps report *volume* (*"You solved 50 problems"*) without answering *readiness for a specific career direction*. INFINIX 26 unifies preparation signals into actionable career intelligence through two coupled engines:

### Five-Dimensional Career Profiling (`Career DNA`)
Every student's activity feeds five orthogonal dimensions (`0–100` where evidence exists, `null` -> `Insufficient Data` otherwise):
1. **Technical Proficiency:** Combines validated project technology usage with proficiency-weighted skills (`Advanced` > `Intermediate` > `Beginner`), ensuring self-reported skills cannot generate high scores without shipped project corroboration.
2. **Problem-Solving Ability:** Synthesizes total DSA solved count, weighted topic mastery, medium/hard complexity balance, solving consistency streak, and revision ratio health.
3. **Analytical Aptitude:** Tracks overall and section-specific (`Quantitative`, `Logical`, `Verbal`, `Mixed`) test accuracy and response pacing.
4. **Interview Readiness:** Integrates 4-axis mock interview averages and score stability across Technical, HR, and System Design assessments.
5. **Project Experience:** Quantifies shipped deliverables, completion proportion, verified repository/deployment URLs, and distinct technology diversity—avoiding double counting of technology stacks already scored under Technical Proficiency.

### Six-Dimensional Early Warning (`Placement Risk & Recovery`)
Working hand-in-hand with Career DNA, **Placement Risk & Recovery** continuously detects misalignment early:
- Identifies **DSA preparation risk** (low coverage, stagnant streaks, high Needs Revision ratios).
- Flags **uncorroborated technical skills** (skills required by preferred roles lacking project usage).
- Catches **aptitude drops** (`< 60%`), **interview declines** (`>= 10` pt drops or `< 65` trailing average), **overdue goals**, and **career alignment gaps**, automatically synthesizing realistic **Immediate / This Week / 30-Day** actions directly linked to target modules and tracked goals.

---

## 13. System Architecture

INFINIX 26 uses a **modular monolithic full-stack architecture** within a single Next.js 16 App Router codebase, maximizing developer velocity, strict type sharing across frontend/backend boundaries, clean separation of concerns, and simplified production deployment.

![System Architecture Overview](./assets/arch-system-overview.png)  
*Figure 13.1 — Complete INFINIX 26 modular monolithic system architecture across Client Portals, Next.js 16 Proxy & API Core, Deterministic Engines vs. Server-Only AI/Sync Services, and Supabase PostgreSQL + External Integrations.*

### Layer-by-Layer Responsibility Breakdown
- **Presentation Layer (`src/app/*`, `src/components/*`):** React Server Components pre-hydrate dashboard and workspace states safely without exposing backend tokens, while lightweight Client Components (`"use client"`) power React Hook Form inputs, Recharts interactive charts, Interview Arena timers, GitHub repo selection, and responsive mobile navigation drawers.
- **Routing & Auth Proxy Layer (`src/lib/supabase/middleware.ts`, `src/lib/supabase/redirects.ts`):** Intercepts protected routes (`/student/*`, `/recruiter/*`, `/api/*`), refreshes Supabase SSR cookies seamlessly, verifies user role (`student` vs. `recruiter`), prevents open-redirect vulnerabilities, and redirects unauthenticated traffic cleanly.
- **Validation & API Contract Layer (`src/app/api/*`, `src/lib/validators/*`):** Over 30 App Router REST handlers parse incoming requests through strict Zod schemas, derive user identity exclusively from `supabase.auth.getUser()` (never client payloads), and respond consistently via `{ data, error }`.
- **Pure Intelligence & Business Logic Layer (`src/lib/analytics`, `src/lib/career-dna`, `src/lib/risk-recovery`, `src/lib/interview-arena`, `src/lib/recruiter`, `src/lib/github`):** Zero UI dependencies, independently unit-tested (`47` tests across `9` suites), cleanly decoupled from database transport.
- **Persistence & External Service Layer (`supabase/migrations/*`, `src/lib/ai/*`, `src/lib/github/client.ts`):** Supabase PostgreSQL with 18 RLS-enabled tables, server-only Gemini AI calls, GitHub REST API integration, and public LeetCode GraphQL catalog metadata lookup.

---

## 14. Technology Stack and Engineering Decisions

| Layer | Technology Chosen | Role in INFINIX 26 | Key Engineering Rationale |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js `16.5.3` (App Router, Turbopack) | SSR/RSC pages, proxy middleware, REST route handlers | Co-locates UI, API validation, and AI orchestration in a single modular monolith with fast Turbopack builds and zero CORS overhead. |
| **UI Runtime** | React `19.3.1` + TypeScript 5 (`strict`) | Component rendering & end-to-end compile-time safety | Strong contracts across PostgreSQL row types (`src/types/database.ts`), engine inputs, and frontend props eliminate runtime schema drift. |
| **Design System** | Tailwind CSS `4.3.3` + `shadcn/ui` + `lucide-react` | Institutional editorial styling tokens & accessible primitives | Guarantees restrained 1px borders, Warm Ivory canvas, clean Radix dialogs/selects, and crisp zero-clutter iconography. |
| **Visualizations** | Recharts `3.11.3` | Topic mastery bar charts, aptitude trends, interview breakdowns | Declarative responsive SVG charting tuned directly to `#202923`, `#B7C7AE`, `#C58A55`, and `#A9B7C7` tokens. |
| **Validation** | React Hook Form `7.93.0` + Zod `4.6.7` | Symmetric client + server schema enforcement | Shared Zod schemas validate form UX, API mutations, and Gemini JSON payloads identically. |
| **Database & Auth** | Supabase PostgreSQL + `@supabase/ssr` + `@supabase/supabase-js` | Cookie-backed SSR auth, 18 relational tables, triggers, RPCs, RLS | Database-enforced tenant isolation ensures compromised API inputs cannot cross student/company boundaries. |
| **AI Integration** | `@google/genai` (`gemini-3.5-flash-lite`) | Problem-to-Interview prep, Arena R2–R5 review, narratives | Low-latency structured JSON Schema support with server-only isolation and clean fallback error typing. |
| **External Sync** | GitHub OAuth App + REST API + `node:crypto` (`aes-256-gcm`) | Per-student LeetSync repository import | Read-only scoped repository traversal with encrypted resting tokens and zero third-party OAuth storage services. |

---

## 15. Database Architecture and Data Flow

All persistence resides in Supabase PostgreSQL across **5 idempotent SQL migrations (`001`–`005`)** governing **18 core and extension tables**, **4 security/trigger helper functions**, and **strict RLS policies**—all verified live (`HTTP 200`) on the remote Supabase instance.

![Database & RLS Privacy Architecture](./assets/arch-database-rls.png)  
*Figure 15.1 — 18-table relational topology segmented across the Student Private Domain (`auth.uid()` isolation), the Consent & Company Verification Boundary, and the Recruiter Hiring Workspace.*

### Complete Migration & Table Inventory (`001`–`005`, All Applied Remotely)

| Migration | Table(s) / Extensions Introduced | Primary Purpose & Key Integrity Constraints |
| :---: | :--- | :--- |
| **`001_init.sql`** | `profiles`, `student_skills`, `dsa_attempts`, `projects`, `mock_interviews`, `aptitude_tests`, `goals` | Core student tables anchored to `auth.users(id) ON DELETE CASCADE`; `cgpa` constrained `0–10`; unique `(student_id, LOWER(skill_name))`; mock interview scores bounded `0–100`; valid aptitude question counts (`> 0`) & `correct <= total`. |
| **`002_career_dna.sql`** | `career_preferences` | Stores explicit student target roles, areas of interest, preferred technologies, and career direction cleanly separated from objective evidence scores. |
| **`003_recruiter_portal.sql`** | `user_roles`, `student_recruiter_consent`, `companies`, `recruiter_profiles`, `jobs`, `job_applications`, `recruiter_notes` | Dual-role isolation (`student` / `recruiter`), consent flags, employer verification status (`Pending`/`Verified`/`Rejected`), unique `(job_id, student_id)` application constraint, trigger guards preventing privilege escalation, and `get_consented_candidates_for_recruiter()` RPC. |
| **`004_interview_arena.sql`** | `interview_arena_sessions` | Tracks sequential 5-round simulation state (`In Progress` / `Completed` / `Abandoned`), `current_round` (`1..5`), JSONB round payloads/rubrics, overall score (`0–100`), and consolidated report. |
| **`005_github_leetsync.sql`** | `github_connections`, `github_imports` + `dsa_attempts` extensions (`source`, `problem_slug`, `programming_language`, `metadata_source`) | Stores per-student GitHub user metadata, selected repository, sync state, AES-256-GCM encrypted token (`access_token_encrypted`), deduplicated per-file SHA audit log (`github_imports`), and foreign key linking (`dsa_attempt_id ON DELETE SET NULL`). |

---

## 16. Security, Authentication and Privacy Architecture

Security in INFINIX 26 follows a **defense-in-depth** architecture spanning network middleware, API validation, cryptography, and PostgreSQL row-level authorization:

- **Cookie-Backed SSR Authentication & Role Routing:** Every `/student/*` and `/recruiter/*` server page and `/api/*` endpoint authenticates via `supabase.auth.getUser()` on the server. Students attempting to visit recruiter pages or recruiters visiting student routes are cleanly redirected according to `user_roles`. Open-redirect payloads (protocol-relative `//`, external URLs) are blocked (`redirects.test.ts` verified).
- **Zero Client-Supplied Identity Trust:** All POST, PATCH, and DELETE handlers derive `student_id` or `recruiter_id` strictly from the authenticated server session—ignoring any user ID fields passed in request bodies.
- **PostgreSQL Row-Level Security Across All 18 Tables:**
  - Student tables enforce `auth.uid() = id` (`profiles`) or `auth.uid() = student_id`.
  - Employer records scope strictly via `current_recruiter_company_id()` and `is_verified_recruiter()`.
  - Database triggers prevent companies from modifying their own `verification_status` or publishing open jobs prior to admin verification.
- **Granular Recruiter Privacy Boundary:**
  - Candidate discovery reads exclusively through `get_consented_candidates_for_recruiter()`.
  - Students who disable discoverability never appear in recruiter search.
  - Even for discoverable students, **email addresses, personal notes, `goals`, `interview_arena_sessions`, AI prep notes, and `Risk & Recovery` classifications are never projected to recruiters**. Optional identity anonymization replaces student names with anonymized labels while hiding unconsented education, profile links, aptitude, or interview summaries.
- **GitHub OAuth CSRF & Token Cryptography (`src/lib/github/crypto.ts`):**
  - OAuth requests issue an `HttpOnly`, `SameSite=Lax` signed cookie embedding a 24-byte random nonce and `userId` authenticated via HMAC-SHA256. Callbacks verify exact user identity and expiration before accepting codes.
  - GitHub OAuth access tokens are encrypted on the server using **AES-256-GCM** (random 12-byte IV, authenticated cipher tag) prior to persisting in `github_connections.access_token_encrypted`, stripped unconditionally by `sanitizeGitHubConnection()` before API responses, and decrypted solely inside server-only sync routines.
- **Zero Secret Leakage:** Production static bundle scanning confirms `0` occurrences of server keys (`GEMINI_API_KEY`, `GITHUB_APP_CLIENT_SECRET`, `GITHUB_TOKEN_ENCRYPTION_KEY`, `service_role`, or `access_token_encrypted`) inside built client JavaScript, and `.env.local` stays strictly untracked by Git.

---

## 17. UI/UX Design Philosophy

INFINIX 26 rejects generic dark-neon or glassmorphic AI dashboard templates in favor of an **Editorial Institutional Technology** aesthetic built around high-contrast legibility, restrained hierarchy, and zero visual noise.

### Exact Design System Tokens (`src/app/globals.css`)

| Semantic Token | Hex Value | Role in Application Interface |
| :--- | :---: | :--- |
| **Warm Ivory** (`--ivory`) | `#F5F2EA` | Primary canvas background, warm paper readability, calm extended study ergonomics |
| **Forest Charcoal** (`--charcoal`) | `#202923` | Primary typography, active student navigation pill, Recruiter shell contrast sidebar, crisp action buttons |
| **Sage** (`--sage`) | `#B7C7AE` | Positive progress indicators, mastered DSA topics, completed projects, verified company badges |
| **Burnt Amber** (`--amber`) | `#C58A55` | Priority interventions, attention flags, revision queues, AI actions, primary recruiter highlights |
| **Slate** (`--slate-tone`) | `#A9B7C7` | Secondary metadata, attempted problem states, neutral architectural context |

### Experience & Responsiveness Principles
- **Consistent Editorial Typography:** `Geist` sans-serif (`--font-geist-sans`) paired with `Geist Mono` (`--font-geist-mono`) for uppercase micro-eyebrows, dates, complexity notations (`O(n log n)`), and tabular KPI numerals (`tabular-nums`).
- **Dual-Mode Layout Continuity:** Desktop views anchor persistent sidebars (`StudentShell` in Warm Alabaster `#EFECE2` for 11 student modules; `RecruiterShell` in Forest Charcoal `#202923` for employer workflows), seamlessly collapsing into Escape-closable mobile drawers without horizontal overflow (`1440×900`, `1280×800`, and `375×812` viewports).
- **Thoughtful Learning & Destructive Safety UX:** Interactive variation spoilers prevent passive reading; cached AI status pills clarify provenance; confirmation dialogs guard deletes; and honest empty states guide students rather than displaying synthetic placeholder charts.

---

## 18. Analytics, Scoring Methodology and Intelligence Engines

All numeric indicators in INFINIX 26 are reproducible, auditable, and strictly bounded (`0–100`):

### 1. DSA Topic Mastery & Distinct-Day Streaks (`src/lib/analytics/index.ts`)
- **Weighted Topic Mastery:** Across `11` canonical topics, each **Solved** problem contributes `Easy = 1`, `Medium = 2`, or `Hard = 3` points against a default target of `15` weighted points:
  $$\text{Topic Mastery (\%)} = \min\!\left(100,\; \mathrm{round}\!\left(\frac{\text{Weighted Solved Points}}{15} \times 100\right)\right)$$
- **Deduplicated Counting:** Manual and GitHub-synced records sharing a normalized problem slug or title+topic key are deduplicated cleanly prior to analytics aggregation so cross-source imports never double-count solved metrics; unverified `Synced from GitHub` records remain isolated from verified `Solved` counts unless confirmed.
- **Streak & Heatmap:** Counts distinct UTC calendar dates with >=1 solved entry over an 84-day (12-week) window; preserves streak continuity if the most recent solved activity occurred today or yesterday, resetting cleanly to `0` otherwise.
- **Weak-Area Triggers:**
  - *DSA Topics:* `< 3` solved problems **or** `>= 40%` attempts marked `Needs Revision`.
  - *Aptitude Sections:* Latest section accuracy `< 60%`.
  - *Mock Interviews:* Average of latest two interviews `< 65` **or** `>= 10`-point drop vs. prior baseline on `Communication` or `Problem Solving`.
  - *Goals:* Incomplete targets past deadline (`Overdue`, evaluated dynamically without mutating DB state).

### 2. Career DNA Multi-Role Matching (`src/lib/career-dna/index.ts`)
- **Skill Evidence Multipliers:** Skill matched inside a **Completed** project `tech_stack[]` = **`1.0` credit**; **In Progress** project = **`0.75` credit**; **Self-reported skill only** = **`0.35` credit** (preventing resume-padding inflation); Missing = **`0`**.
- **Role Compatibility vs. Data Confidence:** Weighted across `Technical Skills`, `Problem Solving (DSA)`, `Project Execution`, `Analytical Aptitude`, and `Interview Readiness` for **10 configurable roles**. Crucially, *missing dimensions are excluded from the observed weight denominator* (`weightedSum / observedWeightSum`) so sparse starters are not scored `0` ability, while `confidenceScore = round((observedWeightSum / totalWeight) * 100)` alerts learners honestly whenever evidence coverage is partial.

### 3. Placement Risk & Recovery (`src/lib/risk-recovery/index.ts`)
- **Dimension Weights:** `DSA (0.24)`, `Technical Skills (0.18)`, `Mock Interviews (0.16)`, `Goals & Consistency (0.16)`, `Aptitude (0.14)`, `Career Alignment (0.12)`.
- **Thresholds:** Weighted risk average across dimensions with available evidence classifies preparation risk deterministically:
  - **Low Risk:** `< 25` · **Moderate Risk:** `25–49` · **High Risk:** `50–74` · **Critical Risk:** `>= 75`.
  - Separate `dataConfidenceScore` preserves clear distinction between unrecorded data and active preparation decline.

### 4. Interview Arena & Recruiter Job Match (`src/lib/interview-arena/engine.ts`, `src/lib/recruiter/matching.ts`)
- **Interview Arena Round 1 Score:** `clamp(0..100, difficultyWeightedAccuracy × 0.8 + timePerformanceScore × 0.2)`.
- **Interview Arena Composite Score:** Exact unweighted arithmetic mean of Rounds 1–5 (`strong >= 82`, `competitive >= 68`, `developing >= 52`, `< 52 needs practice`).
- **Recruiter Job Match Composite (`observedWeightSum` normalized):** `Required Skills (0.40)` + `Preferred Skills (0.10)` + `Technical & DSA Evidence (0.25)` + `Career DNA Role Alignment (0.15)` + `Eligibility Checks (0.10)`—with project-demonstrated skills weighted `1.0 / 0.75` vs. `0.35` self-reported, and unshared criteria recorded cleanly as `Unknown`.

---

## 19. GitHub–LeetSync Integration Workflow

INFINIX 26 automates ongoing DSA logging through a privacy-preserving, per-student pipeline connecting external **LeetSync** activity cleanly into the student's workspace without eliminating manual problem entry.

![GitHub LeetSync Pipeline](./assets/workflow-github-leetsync.png)  
*Figure 19.1 — Complete per-student GitHub & LeetSync synchronisation pipeline from Chrome extension commits through AES-256-GCM OAuth, tree parsing, conservative enrichment, and idempotent analytics integration.*

### End-to-End Student & Architecture Workflow
1. **External Prerequisite Setup:** Student installs the official **[LeetSync Chrome Extension](https://chromewebstore.google.com/detail/leetsync-leetcode-to-gith/ppkbejeolfcbaomanmbpjdbkfcjfhjnd)** and links it to their own LeetCode account and personal GitHub repository (INFINIX 26 does not host a shared cohort repository or scrape private LeetCode sessions).
2. **Individual GitHub OAuth Connect (`/api/github/connect` -> `/api/github/callback`):** Student authorizes INFINIX 26 via GitHub App with **minimum read-only repository permissions**. CSRF state is verified via HMAC cookie matching the active student UUID, the token is encrypted with AES-256-GCM, and the student's GitHub profile URL is saved to `profiles`.
3. **Repository Discovery & Selection (`/api/github/repositories`, `/api/github/select-repository`):** INFINIX 26 lists repositories accessible to the authenticated student so they select their personal LeetSync repository.
4. **Intelligent Multi-Layout Repository Sync (`/api/github/sync`):**
   - Fetches the Git recursive tree (bounding up to `60` changed files per sync run for predictable latency and Vercel serverless limits).
   - Identifies code solutions across nested folders and extensions (`.ts`, `.py`, `.java`, `.cpp`, `.go`, `.js`, etc.) alongside companion `README.md` or metadata files, skipping files whose `file_sha` already matches `github_imports`.
   - Enriches difficulty and canonical DSA topics via repository README/metadata first, then best-effort public LeetCode GraphQL lookup (`4s` timeout), marking gaps honestly as **`Metadata Pending`** (`metadata_source` recorded) instead of fabricating difficulty or solved status.
   - Merges seamlessly with existing manual entries by `problem_slug`, preserving manual solved history and locking any student-edited metadata (`metadata_source = 'manual'`) against overwrite on subsequent syncs.

### Verified Live Integration Status
- **Database Migration (`005_github_leetsync.sql`):** Applied remotely (`github_connections`, `github_imports`, and extended `dsa_attempts` columns verified `HTTP 200`).
- **GitHub OAuth & Repo Discovery:** Authenticated live connection verified for GitHub user **`jrithikesh`**, repository list discovery confirmed operational, and repository selection UI active inside `/student/dsa`—positioning initial repository import and sync as the immediate next live demonstration step.
- **Manual Compatibility Preserved:** Students choosing not to install LeetSync retain uninterrupted full manual DSA CRUD at `/student/dsa`.

---

## 20. Testing, Quality Assurance and Engineering Validation

Every claim in this document is anchored in freshly executed automated checks, compiled unit tests, production bundle analysis, and live Supabase verification.

### Automated Verification Summary

| Verification Gate | Command Executed | Scope Covered | Result Observed |
| :--- | :--- | :--- | :--- |
| **TypeScript Strict Check** | `npx tsc --noEmit` | Entire codebase (`src/*`, types, validators, engines, routes) | **PASS (`0` errors)** |
| **ESLint Static Analysis** | `npm run lint` | React 19 hooks rules, Next.js App Router rules, TypeScript lint rules | **PASS (`0` errors, `0` warnings)** |
| **Deterministic & Integration Test Suite** | Compiled via `tsc` + executed via `node --test` | **9 suites / 47 unit & integration tests** covering Analytics (`11`), Career DNA (`7`), Risk & Recovery (`7`), Interview Arena (`5`), Recruiter Matching & Privacy (`5`), Interview Prep Schema/Gemini Guard (`4`), GitHub Crypto/Parser/Metadata (`4`), Redirect Security (`3`), and Incremental GitHub Sync/Deduplication (`1`) | **PASS (`47 / 47` passed, `0` failed, `0` skipped)** |
| **Production Build** | `npm run build` | Next.js `16.5.3` Turbopack compilation & static/dynamic route optimization | **PASS (`54 / 54` routes built)** |
| **Client Bundle Secret Scan** | PowerShell scan across `.next\static` | Scanned all **59** static client JS/CSS artifacts for `service_role`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GITHUB_APP_CLIENT_SECRET`, `GITHUB_TOKEN_ENCRYPTION_KEY`, `access_token_encrypted` | **PASS (`0` secret hits)** |
| **Remote Database Verification** | Read-only PostgREST probe against `.env.local` Supabase project | Verified presence & accessibility of all **18** tables across migrations `001–005` plus `dsa_attempts` GitHub columns | **PASS (`HTTP 200` across all 18 tables)** |

### Module Operational Readiness Matrix

| Module / Capability | Implementation & Verification Status | Live Evidence Notes |
| :--- | :--- | :--- |
| Student Auth, Profile, Skills, Projects, Mock Interviews, Aptitude, Goals, Analytics Dashboard | **Implemented & Live E2E Verified** | Full CRUD, session persistence, redirect protection, and seeded student dashboard verified on live Supabase (`36` records for Aarav Mehta). |
| DSA Tracker + AI Problem-to-Interview Engine | **Implemented & Live E2E + Unit Verified** | Live DSA CRUD UI verified; Zod AI schema validation, JSONB caching, and Gemini error guards verified (`4/4` unit tests + live Gemini API verified). |
| Career DNA (5 Dimensions, 10 Roles) | **Implemented & Automated Verified** | Full UI, APIs, narrative generator, and migration `002` active remotely; `7/7` engine tests passing. |
| Placement Risk & Recovery (6 Dimensions) | **Implemented & Automated Verified** | Risk UI, APIs, roadmap goal conversion, and narrative summary ready; `7/7` engine tests passing. |
| Consent-Gated Recruiter Portal & Matching | **Implemented & Automated + Schema Verified** | Migration `003` tables, triggers, RPCs active (`HTTP 200`); `8` recruiter UI pages + `9` API endpoints built; `5/5` privacy/matching tests passing. |
| Interview Arena (5-Round Simulation) | **Implemented & Automated + Schema Verified** | Migration `004` (`interview_arena_sessions`) active remotely; all 5 rounds + report engine tested (`5/5` tests passing). |
| Per-Student GitHub / LeetSync Auto-Sync | **Implemented, Live OAuth Connected & Unit Verified** | Migration `005` active remotely; crypto, multi-layout parser, and deduplication tested (`5/5` tests passing); live OAuth connected as `jrithikesh` with repository discovery operational; initial repository import ready for live demo. |

---

## 21. Stakeholder Benefits

| Stakeholder | Key Benefits Delivered by INFINIX 26 |
| :--- | :--- |
| **Students** | Eliminates spreadsheet fatigue via automatic LeetSync syncing; exposes exact topic blind spots and overdue goals early; transforms every solved problem into active interview practice; benchmarks readiness objectively across 10 career paths and realistic 5-round simulations; protects personal metrics with granular consent controls. |
| **Campus Recruiters** | Replaces unverified resume keyword matching with transparent project-demonstrated vs. self-reported evidence; shortens screening cycles via deterministic multi-factor eligibility matching; maintains clean private evaluation notes inside a verified employer workspace. |
| **Placement Officers & Faculty** | Establishes a unified institutional data backbone separating preparation habits, empirical project proof, aptitude accuracy, and communication readiness—providing a clean foundation for cohort analytics and employer verification governance. |

---

## 22. Product Differentiation and Innovation

INFINIX 26 differentiates itself fundamentally from typical student placement trackers or single-purpose AI wrappers:

1. **Ecosystem Continuity Over Isolated Checklists:** Instead of isolated CRUD tabs, every action ripples cleanly across the platform—pushing a LeetCode solution triggers GitHub import -> updates DSA topic mastery & heatmap -> raises Career DNA Problem-Solving fit -> reduces Placement Risk inactivity flags -> strengthens verified Recruiter Match evidence.
2. **Algorithmic Honesty & Explainability:** Rather than returning arbitrary black-box scores, INFINIX 26 computes scores deterministically in audited TypeScript, separates *Compatibility* from *Evidence Confidence*, distinguishes *Project Proof* from *Self-Reported Claims*, marks missing metadata honestly as *Metadata Pending*, and classifies unconsented eligibility factors as *Unknown*.
3. **Active Interview Retention:** Features like reveal-on-demand DSA variations and project-anchored Round 4 Project Defence cultivate real technical depth rather than passive AI copy-pasting.
4. **Enterprise-Grade Privacy Boundary:** PostgreSQL RLS, `SECURITY DEFINER` RPC projection, company verification triggers, HMAC OAuth states, and AES-256-GCM token encryption bring production SaaS security engineering to an undergraduate campus ecosystem.

---

## 23. Future Product Vision

Building directly on INFINIX 26's clean modular monolithic core, the next evolution horizons expand institutional intelligence and automated hiring verification cleanly:

- **Dedicated Placement Officer / T&P Admin Console:** Full campus governance dashboard surfacing anonymous cohort readiness distributions, bulk company verification approvals (`Verified` / `Rejected`), placement drive scheduling, and aggregate departmental skill-gap heatmaps.
- **Automated Webhook-Driven LeetSync Updates:** Adding GitHub App repository webhooks (`push` events) atop `/api/github/sync` to refresh student `dsa_attempts` in near real time whenever LeetSync pushes a new commit.
- **Sandboxed Code Execution in Interview Arena Round 2:** Integrating isolated remote judge execution (`Judge0` / container sandboxes) alongside structured AI complexity critique so Round 2 validates live test-case runtime as well as reasoning.
- **Interview Audio Practice & Scheduling Sync:** Adding timed spoken-response rehearsal metrics and automated calendar synchronization for campus placement drives and mentor mock sessions.

---

## 24. Conclusion

**INFINIX 26 — Placement Intelligence Ecosystem** proves that campus placement software does not need to choose between rigorous tracking discipline, modern visual clarity, intelligent coaching, or privacy-preserving hiring integration. Starting from exact compliance with all eight functional requirements of the *Placement Preparation & Progress Tracking Platform* specification, the platform weaves together verified TypeScript intelligence engines, structured server-only Gemini AI (`gemini-3.5-flash-lite`), a realistic 5-round Interview Arena, a consent-gated Recruiter Portal, and individual GitHub/LeetSync automation on top of 18 Row-Level-Secured PostgreSQL tables.

With all `001`–`005` migrations active remotely, `54/54` production routes building cleanly, `47/47` unit tests passing, zero secrets leaked into client bundles, and live GitHub OAuth connectivity verified for `jrithikesh`, INFINIX 26 stands ready for examination, live demonstration, and institutional deployment.

---

*Prepared for INFINIX 26 Final Hackathon Submission — Architecture, Codebase, Database, Security & Visual Evidence Audited Against Repository State.*
