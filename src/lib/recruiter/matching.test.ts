import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCandidateDiscoverySummary,
  evaluateJobMatch,
  mapRpcRowToCandidatePrivacyProfile,
} from "./matching";
import type { CandidatePrivacyProfile, RawConsentedCandidateRow } from "./types";

const SAMPLE_JOB = {
  id: "job-1",
  title: "Full-Stack Software Engineer",
  description:
    "Build Next.js and PostgreSQL services for campus hiring workflows.",
  required_skills: ["TypeScript", "React", "PostgreSQL"],
  preferred_skills: ["Docker", "Node.js"],
  min_cgpa: 7.5,
  min_aptitude_score: 70,
  min_dsa_solved: 10,
};

function makeCandidate(
  overrides?: Partial<CandidatePrivacyProfile>
): CandidatePrivacyProfile {
  return {
    studentId: "student-1",
    displayName: "Aarav Sharma",
    isAnonymized: false,
    department: "CSE",
    graduationYear: 2026,
    cgpa: 8.4,
    targetRole: "Full-Stack Developer",
    githubUrl: null,
    linkedinUrl: null,
    leetcodeUrl: null,
    consent: {
      shareEducation: true,
      shareAptitudeSummary: true,
      shareInterviewSummary: true,
      shareProfileLinks: false,
    },
    skills: [],
    projects: [],
    dsaAttempts: [],
    aptitudeTests: [],
    mockInterviews: [],
    preferredRoles: [],
    preferredTechnologies: [],
    ...overrides,
  };
}

describe("Stage 9 Job Matching Engine & Privacy Boundaries", () => {
  it("1. strips unconsented fields in RPC mapper cleanly", () => {
    const raw: RawConsentedCandidateRow = {
      student_id: "12345678-1234-4123-8123-1234567890ab",
      display_name: "Candidate #123456",
      is_anonymized: true,
      department: "CSE",
      graduation_year: 2026,
      cgpa: 8.9,
      target_role: "Backend Engineer",
      github_url: "https://github.com/secret",
      linkedin_url: "https://linkedin.com/in/secret",
      leetcode_url: "https://leetcode.com/secret",
      share_education: false,
      share_aptitude_summary: false,
      share_interview_summary: false,
      share_profile_links: false,
      skills: [],
      projects: [
        {
          id: "p1",
          title: "Ledger API",
          description: "Test",
          tech_stack: ["TypeScript", "PostgreSQL"],
          status: "Completed",
          repo_url: "https://github.com/private-repo",
          live_url: null,
          created_at: "2026-12-01T00:00:00Z",
        },
      ],
      dsa_attempts: [],
      aptitude_tests: [
        {
          id: "a1",
          section: "Quantitative",
          total_questions: 20,
          correct_answers: 18,
          time_taken_minutes: 20,
          test_date: "2026-12-05",
        },
      ],
      mock_interviews: [
        {
          id: "m1",
          interview_type: "Technical",
          problem_solving_score: 80,
          code_quality_score: 80,
          communication_score: 80,
          confidence_score: 80,
          interview_date: "2026-12-05",
        },
      ],
      preferred_roles: [],
      preferred_technologies: [],
    };

    const mapped = mapRpcRowToCandidatePrivacyProfile(raw);
    assert.equal(mapped.department, null);
    assert.equal(mapped.cgpa, null);
    assert.equal(mapped.githubUrl, null);
    assert.equal(mapped.projects[0]?.repo_url, null);
    assert.equal(mapped.aptitudeTests.length, 0);
    assert.equal(mapped.mockInterviews.length, 0);
  });

  it("2. awards higher match credit to project-demonstrated skills than self-reported-only skills", () => {
    const demonstratedCandidate = makeCandidate({
      projects: [
        {
          id: "p1",
          title: "Campus Hub",
          description: "Full-stack app",
          tech_stack: ["TypeScript", "React", "PostgreSQL", "Docker"],
          status: "Completed",
          repo_url: null,
          live_url: null,
          created_at: "2026-12-01T00:00:00Z",
        },
      ],
      skills: [
        {
          id: "s1",
          skill_name: "TypeScript",
          category: "Language",
          proficiency: "Advanced",
          evidence_note: null,
        },
      ],
    });

    const selfReportedCandidate = makeCandidate({
      projects: [],
      skills: [
        {
          id: "s1",
          skill_name: "TypeScript",
          category: "Language",
          proficiency: "Advanced",
          evidence_note: null,
        },
        {
          id: "s2",
          skill_name: "React",
          category: "Framework",
          proficiency: "Intermediate",
          evidence_note: null,
        },
        {
          id: "s3",
          skill_name: "PostgreSQL",
          category: "Core CS",
          proficiency: "Intermediate",
          evidence_note: null,
        },
      ],
    });

    const demoSummary = buildCandidateDiscoverySummary(
      demonstratedCandidate,
      {
        ...SAMPLE_JOB,
        company_id: "c1",
        recruiter_id: "r1",
        employment_type: "Full-Time",
        eligibility_criteria: null,
        application_deadline: null,
        location: "Bengaluru",
        work_mode: "Hybrid",
        openings: 2,
        status: "Published",
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
      },
      "2026-12-18"
    );

    const selfSummary = buildCandidateDiscoverySummary(
      selfReportedCandidate,
      {
        ...SAMPLE_JOB,
        company_id: "c1",
        recruiter_id: "r1",
        employment_type: "Full-Time",
        eligibility_criteria: null,
        application_deadline: null,
        location: "Bengaluru",
        work_mode: "Hybrid",
        openings: 2,
        status: "Published",
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
      },
      "2026-12-18"
    );

    assert.ok(demoSummary.jobMatch && selfSummary.jobMatch);
    assert.deepEqual(demoSummary.jobMatch.matchedRequiredSkills, [
      "TypeScript",
      "React",
      "PostgreSQL",
    ]);
    assert.deepEqual(selfSummary.jobMatch.selfReportedRequiredSkills, [
      "TypeScript",
      "React",
      "PostgreSQL",
    ]);
    assert.ok(
      (demoSummary.jobMatch.matchScore ?? 0) >
        (selfSummary.jobMatch.matchScore ?? 0)
    );
  });

  it("3. treats missing or unconsented aptitude and education criteria as Unknown, never failure", () => {
    const candidate = makeCandidate({
      cgpa: null,
      consent: {
        shareEducation: false,
        shareAptitudeSummary: false,
        shareInterviewSummary: false,
        shareProfileLinks: false,
      },
      projects: [
        {
          id: "p1",
          title: "Next App",
          description: null,
          tech_stack: ["TypeScript", "React", "PostgreSQL"],
          status: "Completed",
          repo_url: null,
          live_url: null,
          created_at: "2026-12-01T00:00:00Z",
        },
      ],
      dsaAttempts: [],
      aptitudeTests: [],
    });

    const summary = buildCandidateDiscoverySummary(candidate, null, "2026-12-18");
    const match = evaluateJobMatch(SAMPLE_JOB, candidate, summary.careerDna);

    assert.equal(match.eligibilityStatus, "Unknown");
    assert.ok(
      match.eligibilityChecks.every((c) => c.status === "Unknown")
    );
    assert.equal(match.missingRequirements.length, 0);
    assert.equal(match.unknownCriteria.length, 3);
    assert.ok(match.evidenceCompleteness < 100);
  });

  it("4. flags unmet thresholds accurately when observed evidence falls short", () => {
    const candidate = makeCandidate({
      cgpa: 6.4,
      projects: [
        {
          id: "p1",
          title: "Mini App",
          description: null,
          tech_stack: ["React"],
          status: "Completed",
          repo_url: null,
          live_url: null,
          created_at: "2026-12-01T00:00:00Z",
        },
      ],
      aptitudeTests: [
        {
          id: "a1",
          section: "Quantitative",
          total_questions: 20,
          correct_answers: 10,
          time_taken_minutes: 25,
          test_date: "2026-12-10",
        },
      ],
      dsaAttempts: [
        {
          id: "d1",
          title: "Two Sum",
          platform: "LeetCode",
          topic: "Arrays",
          difficulty: "Easy",
          status: "Solved",
          solved_at: "2026-12-10",
          created_at: "2026-12-10T00:00:00Z",
        },
      ],
    });

    const summary = buildCandidateDiscoverySummary(candidate, null, "2026-12-18");
    const match = evaluateJobMatch(SAMPLE_JOB, candidate, summary.careerDna);

    assert.equal(match.eligibilityStatus, "Unmet");
    assert.ok(match.missingRequiredSkills.includes("PostgreSQL"));
    assert.ok(match.missingRequirements.length >= 2);
    assert.ok(
      (match.matchScore ?? 100) >= 0 && (match.matchScore ?? 100) <= 100
    );
  });

  it("5. returns null matchScore and zero completeness when student has zero observable evidence", () => {
    const emptyCandidate = makeCandidate({
      cgpa: null,
      projects: [],
      skills: [],
      dsaAttempts: [],
      aptitudeTests: [],
      mockInterviews: [],
    });

    const summary = buildCandidateDiscoverySummary(emptyCandidate, null, "2026-12-18");
    const match = evaluateJobMatch(SAMPLE_JOB, emptyCandidate, summary.careerDna);

    assert.equal(match.matchScore, null);
    assert.equal(match.evidenceCompleteness, 0);
  });
});
