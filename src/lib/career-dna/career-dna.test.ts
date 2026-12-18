import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildCareerDnaReport } from "./index";
import type { CareerDnaDataset } from "./types";
import type {
  AptitudeTestRow,
  CareerPreferencesRow,
  DsaAttemptRow,
  MockInterviewRow,
  ProfileRow,
  ProjectRow,
  StudentSkillRow,
} from "../../types/database";

const STUDENT_ID = "11111111-1111-4111-8111-111111111111";

const baseProfile: ProfileRow = {
  id: STUDENT_ID,
  full_name: "Career Tester",
  email: "career@example.edu",
  department: "Computer Science",
  graduation_year: 2027,
  cgpa: 8.6,
  target_role: null,
  target_companies: null,
  github_url: null,
  linkedin_url: null,
  leetcode_url: null,
  resume_url: null,
  updated_at: "2026-12-18T00:00:00Z",
};

function makeDataset(
  overrides: Partial<CareerDnaDataset> = {}
): CareerDnaDataset {
  return {
    profile: baseProfile,
    skills: [],
    dsaAttempts: [],
    projects: [],
    mockInterviews: [],
    aptitudeTests: [],
    goals: [],
    preferences: null,
    todayIso: "2026-12-18",
    ...overrides,
  };
}

function makeSkill(
  id: string,
  skill_name: string,
  proficiency: StudentSkillRow["proficiency"] = "Advanced"
): StudentSkillRow {
  return {
    id,
    student_id: STUDENT_ID,
    skill_name,
    category: "Language",
    proficiency,
    evidence_note: null,
    created_at: "2026-12-18T00:00:00Z",
  };
}

function makeProject(
  id: string,
  tech_stack: string[],
  status: ProjectRow["status"] = "Completed"
): ProjectRow {
  return {
    id,
    student_id: STUDENT_ID,
    title: `Project ${id}`,
    description: "Built production module",
    tech_stack,
    status,
    repo_url: "https://github.com/demo/repo",
    live_url: null,
    created_at: "2026-12-18T00:00:00Z",
  };
}

function makeDsa(
  id: string,
  topic = "Arrays",
  difficulty: DsaAttemptRow["difficulty"] = "Medium"
): DsaAttemptRow {
  return {
    id,
    student_id: STUDENT_ID,
    title: `Problem ${id}`,
    platform: "LeetCode",
    problem_url: null,
    topic,
    difficulty,
    status: "Solved",
    notes: null,
    ai_interview_notes: null,
    solved_at: "2026-12-18",
    created_at: "2026-12-18T00:00:00Z",
  };
}

function makeAptitude(
  id: string,
  correct: number,
  total = 20
): AptitudeTestRow {
  return {
    id,
    student_id: STUDENT_ID,
    section: "Quantitative",
    total_questions: total,
    correct_answers: correct,
    time_taken_minutes: 20,
    test_date: "2026-12-18",
  };
}

function makeInterview(id: string, score = 82): MockInterviewRow {
  return {
    id,
    student_id: STUDENT_ID,
    interview_type: "Technical",
    interviewer: "Mentor",
    problem_solving_score: score,
    code_quality_score: score,
    communication_score: score,
    confidence_score: score,
    feedback: "Solid structure",
    interview_date: "2026-12-18",
  };
}

describe("Career DNA Engine", () => {
  it("1. handles an empty student profile cleanly with Insufficient Data and zero confidence", () => {
    const report = buildCareerDnaReport(makeDataset());

    assert.equal(report.dimensions.length, 5);
    assert.ok(report.dimensions.every((d) => d.score === null && d.status === "Insufficient Data"));
    assert.equal(report.topMatches.length, 5);
    assert.equal(report.allRoles.length, 10);
    assert.ok(report.allRoles.every((r) => r.compatibilityScore === 0 && r.evidenceConfidence === 0));
    assert.equal(report.evidenceClassification.demonstratedSkills.length, 0);
  });

  it("2. distinguishes self-reported profile skills from project-demonstrated skills and never awards full proficiency for self-reported alone", () => {
    const report = buildCareerDnaReport(
      makeDataset({
        skills: [
          makeSkill("1", "TypeScript", "Advanced"),
          makeSkill("2", "React", "Advanced"),
          makeSkill("3", "PostgreSQL", "Advanced"),
          makeSkill("4", "Tailwind CSS", "Advanced"),
        ],
      })
    );

    assert.equal(report.evidenceClassification.demonstratedSkills.length, 0);
    assert.equal(report.evidenceClassification.selfReportedSkills.length, 4);

    const fullstack = report.allRoles.find((r) => r.roleId === "fullstack");
    assert.ok(fullstack);
    assert.equal(fullstack.demonstratedMatches.length, 0);
    assert.ok(fullstack.selfReportedMatches.length >= 3);
    assert.ok(fullstack.compatibilityScore < 50); // partial credit only (0.35), never full 100
    assert.ok(report.roadmap.some((a) => a.id === "roadmap-verify-self-reported"));
  });

  it("3. evaluates a student with substantial DSA evidence without treating missing interviews/aptitude as zero ability", () => {
    const dsaAttempts: DsaAttemptRow[] = [
      ...Array.from({ length: 8 }, (_, i) => makeDsa(`a${i}`, "Arrays", "Medium")),
      ...Array.from({ length: 6 }, (_, i) => makeDsa(`g${i}`, "Graphs", "Medium")),
      ...Array.from({ length: 6 }, (_, i) => makeDsa(`d${i}`, "Dynamic Programming", "Hard")),
      ...Array.from({ length: 5 }, (_, i) => makeDsa(`t${i}`, "Trees", "Easy")),
    ];

    const report = buildCareerDnaReport(makeDataset({ dsaAttempts }));
    const sde = report.allRoles.find((r) => r.roleId === "sde");
    const psDim = report.dimensions.find((d) => d.key === "problemSolving");

    assert.ok(psDim && psDim.score !== null && psDim.score >= 85);
    assert.ok(sde);
    assert.ok(sde.compatibilityScore >= 85); // missing dimensions are excluded from numerator/denominator
    assert.equal(sde.confidenceLabel, "Moderate"); // 1 of 5 dimensions has depth, confidence is not High
  });

  it("4. evaluates a student with strong Full-Stack projects and weak aptitude accurately", () => {
    const report = buildCareerDnaReport(
      makeDataset({
        projects: [
          makeProject("p1", ["TypeScript", "React", "Next.js", "PostgreSQL", "Tailwind CSS"], "Completed"),
          makeProject("p2", ["TypeScript", "Next.js", "PostgreSQL"], "Completed"),
        ],
        aptitudeTests: [makeAptitude("a1", 9, 20)], // 45%
      })
    );

    const fullstack = report.allRoles.find((r) => r.roleId === "fullstack");
    assert.ok(fullstack);
    assert.ok(fullstack.demonstratedMatches.includes("TypeScript / JavaScript"));
    assert.ok(fullstack.demonstratedMatches.includes("React / Next.js"));
    assert.ok(report.topMatches.some((r) => r.roleId === "fullstack"));
    assert.ok(
      fullstack.weakDimensions.some((w) => w.dimension === "Analytical Aptitude")
    );
    assert.ok(report.roadmap.some((a) => a.id === "roadmap-aptitude-drill"));
  });

  it("5. flags Low Evidence Confidence and High Skill Gap Severity when student has strong aptitude but no technical evidence", () => {
    const report = buildCareerDnaReport(
      makeDataset({
        aptitudeTests: [makeAptitude("a1", 19, 20), makeAptitude("a2", 18, 20)], // 92.5%
      })
    );

    const analyst = report.allRoles.find((r) => r.roleId === "data-analyst");
    assert.ok(analyst);
    assert.ok(analyst.compatibilityScore >= 85); // high on observed aptitude
    assert.equal(analyst.confidenceLabel, "Low"); // low evidence confidence because 4 dimensions are missing
    assert.equal(analyst.skillGapSeverity, "High");
  });

  it("6. yields High Evidence Confidence and normalized 0-100 scores when complementary evidence exists", () => {
    const report = buildCareerDnaReport(
      makeDataset({
        skills: [makeSkill("s1", "TypeScript", "Advanced")],
        projects: [
          makeProject("p1", ["TypeScript", "React", "Next.js", "PostgreSQL", "Tailwind CSS"], "Completed"),
          makeProject("p2", ["TypeScript", "Node.js", "PostgreSQL", "Docker"], "Completed"),
        ],
        dsaAttempts: Array.from({ length: 16 }, (_, i) =>
          makeDsa(`d${i}`, i % 2 === 0 ? "Arrays" : "Graphs", "Medium")
        ),
        aptitudeTests: [makeAptitude("a1", 17, 20), makeAptitude("a2", 18, 20)],
        mockInterviews: [makeInterview("m1", 82), makeInterview("m2", 86)],
      })
    );

    const top = report.topMatches[0];
    assert.ok(top);
    assert.ok(top.compatibilityScore >= 75 && top.compatibilityScore <= 100);
    assert.equal(top.confidenceLabel, "High");
    assert.equal(top.skillGapSeverity, "Low");
    assert.ok(report.allRoles.every((r) => r.compatibilityScore >= 0 && r.compatibilityScore <= 100));
  });

  it("7. keeps ranking deterministic and never lets Career Preferences inflate compatibility scores", () => {
    const base = makeDataset({
      projects: [makeProject("p1", ["TypeScript", "React", "Next.js", "PostgreSQL", "Tailwind CSS"], "Completed")],
      dsaAttempts: [makeDsa("d1", "Arrays", "Medium")],
    });

    const withoutPrefs = buildCareerDnaReport(base);
    const prefs: CareerPreferencesRow = {
      student_id: STUDENT_ID,
      preferred_roles: ["Cybersecurity Analyst"],
      areas_of_interest: ["Security"],
      preferred_technologies: ["Linux"],
      career_direction: "Security Engineering",
      updated_at: "2026-12-18T00:00:00Z",
    };
    const withPrefs = buildCareerDnaReport({ ...base, preferences: prefs });

    const cyberBefore = withoutPrefs.allRoles.find((r) => r.roleId === "cybersecurity");
    const cyberAfter = withPrefs.allRoles.find((r) => r.roleId === "cybersecurity");
    assert.ok(cyberBefore && cyberAfter);
    assert.equal(cyberBefore.compatibilityScore, cyberAfter.compatibilityScore);
    assert.equal(cyberAfter.matchesUserPreference, true);
    assert.deepEqual(
      withoutPrefs.allRoles.map((r) => r.roleId),
      withPrefs.allRoles.map((r) => r.roleId)
    );
  });
});
