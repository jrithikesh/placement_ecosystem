import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildRiskRecoveryReport, classifyRiskScore } from "./index";
import type { RiskRecoveryDataset } from "./types";
import type {
  AptitudeTestRow,
  DsaAttemptRow,
  GoalRow,
  MockInterviewRow,
  ProfileRow,
  ProjectRow,
  StudentSkillRow,
} from "../../types/database";

const STUDENT_ID = "11111111-1111-4111-8111-111111111111";

const baseProfile: ProfileRow = {
  id: STUDENT_ID,
  full_name: "Risk Tester",
  email: "risk@example.edu",
  department: "Computer Science",
  graduation_year: 2027,
  cgpa: 8.4,
  target_role: "Software Development Engineer",
  target_companies: ["Atlassian"],
  github_url: null,
  linkedin_url: null,
  leetcode_url: null,
  resume_url: null,
  updated_at: "2026-12-18T00:00:00Z",
};

function makeDataset(
  overrides: Partial<RiskRecoveryDataset> = {}
): RiskRecoveryDataset {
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

function makeDsa(
  id: string,
  partial: Partial<DsaAttemptRow> = {}
): DsaAttemptRow {
  return {
    id,
    student_id: STUDENT_ID,
    title: `Problem ${id}`,
    platform: "LeetCode",
    problem_url: null,
    topic: "Arrays",
    difficulty: "Medium",
    status: "Solved",
    notes: null,
    ai_interview_notes: null,
    solved_at: "2026-12-17",
    created_at: "2026-12-17T00:00:00Z",
    ...partial,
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
    description: "Built production app",
    tech_stack,
    status,
    repo_url: "https://github.com/demo/app",
    live_url: "https://demo.vercel.app",
    created_at: "2026-12-16T00:00:00Z",
  };
}

function makeAptitude(
  id: string,
  correct: number,
  total = 20,
  test_date = "2026-12-17"
): AptitudeTestRow {
  return {
    id,
    student_id: STUDENT_ID,
    section: "Quantitative",
    total_questions: total,
    correct_answers: correct,
    time_taken_minutes: 20,
    test_date,
  };
}

function makeInterview(
  id: string,
  score: number,
  interview_date = "2026-12-17"
): MockInterviewRow {
  return {
    id,
    student_id: STUDENT_ID,
    interview_type: "Technical",
    interviewer: "Mentor",
    problem_solving_score: score,
    code_quality_score: score,
    communication_score: score,
    confidence_score: score,
    feedback: "Feedback",
    interview_date,
  };
}

function makeGoal(id: string, partial: Partial<GoalRow> = {}): GoalRow {
  return {
    id,
    student_id: STUDENT_ID,
    title: `Goal ${id}`,
    category: "DSA",
    target_value: 10,
    current_value: 8,
    deadline: "2026-12-30",
    status: "Active",
    ...partial,
  };
}

describe("Stage 8 Risk & Recovery Engine", () => {
  it("classifies risk thresholds deterministically", () => {
    assert.equal(classifyRiskScore(0), "Low");
    assert.equal(classifyRiskScore(24), "Low");
    assert.equal(classifyRiskScore(25), "Moderate");
    assert.equal(classifyRiskScore(49), "Moderate");
    assert.equal(classifyRiskScore(50), "High");
    assert.equal(classifyRiskScore(74), "High");
    assert.equal(classifyRiskScore(75), "Critical");
    assert.equal(classifyRiskScore(100), "Critical");
  });

  it("1. handles insufficient recorded data without falsely flagging High or Critical risk", () => {
    const report = buildRiskRecoveryReport(makeDataset());

    assert.equal(report.hasSufficientEvidence, false);
    assert.equal(report.dataConfidenceScore, 0);
    assert.equal(report.dataConfidenceLabel, "Low");
    assert.equal(report.overallRiskScore, 0);
    assert.equal(report.overallRiskCategory, "Low");
    assert.ok(report.dimensions.every((d) => d.riskCategory === "Insufficient Data"));
  });

  it("2. evaluates a strong student with consistent performance as Low risk and High confidence", () => {
    const dsaAttempts = [
      ...Array.from({ length: 6 }, (_, i) => makeDsa(`a${i}`, { topic: "Arrays", solved_at: "2026-12-18" })),
      ...Array.from({ length: 5 }, (_, i) => makeDsa(`g${i}`, { topic: "Graphs", solved_at: "2026-12-17" })),
      ...Array.from({ length: 5 }, (_, i) => makeDsa(`t${i}`, { topic: "Trees", solved_at: "2026-12-16" })),
      ...Array.from({ length: 5 }, (_, i) => makeDsa(`d${i}`, { topic: "Dynamic Programming", solved_at: "2026-12-15" })),
    ];
    const skills: StudentSkillRow[] = [
      {
        id: "s1",
        student_id: STUDENT_ID,
        skill_name: "TypeScript",
        category: "Language",
        proficiency: "Advanced",
        evidence_note: "Used in projects",
        created_at: "2026-12-16T00:00:00Z",
      },
    ];

    const report = buildRiskRecoveryReport(
      makeDataset({
        skills,
        dsaAttempts,
        projects: [
          makeProject("p1", ["TypeScript", "Python", "PostgreSQL", "Docker"]),
          makeProject("p2", ["TypeScript", "Next.js", "PostgreSQL"]),
        ],
        aptitudeTests: [makeAptitude("a1", 17, 20), makeAptitude("a2", 18, 20)],
        mockInterviews: [makeInterview("m1", 84), makeInterview("m2", 86)],
        goals: [makeGoal("g1", { current_value: 9, target_value: 10 })],
      })
    );

    assert.equal(report.hasSufficientEvidence, true);
    assert.equal(report.dataConfidenceLabel, "High");
    assert.equal(report.overallRiskCategory, "Low");
    assert.ok(report.overallRiskScore < 25);
    assert.ok(report.strongestAreas.length >= 4);
  });

  it("3. captures conflicting indicators: weak DSA alongside strong projects", () => {
    const report = buildRiskRecoveryReport(
      makeDataset({
        dsaAttempts: [
          makeDsa("d1", { status: "Needs Revision", solved_at: "2026-12-01" }),
          makeDsa("d2", { status: "Needs Revision", solved_at: "2026-12-01" }),
        ],
        projects: [
          makeProject("p1", ["TypeScript", "Python", "PostgreSQL", "Docker"]),
          makeProject("p2", ["TypeScript", "Next.js", "PostgreSQL"]),
        ],
      })
    );

    const dsaDim = report.dimensions.find((d) => d.key === "dsa");
    const techDim = report.dimensions.find((d) => d.key === "technicalSkills");
    assert.ok(dsaDim && dsaDim.riskScore !== null && dsaDim.riskScore >= 60);
    assert.ok(techDim && techDim.riskScore !== null && techDim.riskScore < 25);
    assert.ok(report.urgentAreas.some((a) => a.key === "dsa"));
    assert.ok(report.strongestAreas.some((a) => a.key === "technicalSkills"));
  });

  it("4. captures strong aptitude alongside weak interview scores", () => {
    const report = buildRiskRecoveryReport(
      makeDataset({
        aptitudeTests: [
          makeAptitude("a1", 18, 20, "2026-12-16"),
          makeAptitude("a2", 19, 20, "2026-12-17"),
        ],
        mockInterviews: [
          makeInterview("m1", 65, "2026-12-10"),
          makeInterview("m2", 45, "2026-12-17"),
        ],
      })
    );

    const aptDim = report.dimensions.find((d) => d.key === "aptitude");
    const intDim = report.dimensions.find((d) => d.key === "interviews");
    assert.ok(aptDim && aptDim.riskScore !== null && aptDim.riskScore < 25);
    assert.ok(intDim && intDim.riskScore !== null && intDim.riskScore >= 55);
  });

  it("5. flags overdue goals and stale activity and reflects completed goals on recalculation", () => {
    const overdueGoals: GoalRow[] = [
      makeGoal("g1", {
        title: "Clear overdue preparation goal milestones",
        deadline: "2026-12-05",
        current_value: 2,
        target_value: 10,
        status: "Active",
      }),
      makeGoal("g2", {
        title: "Another overdue goal",
        deadline: "2026-12-08",
        current_value: 1,
        target_value: 5,
        status: "Active",
      }),
    ];

    const beforeReport = buildRiskRecoveryReport(
      makeDataset({
        dsaAttempts: [makeDsa("d1", { solved_at: "2026-11-20" })], // stale (>14d)
        goals: overdueGoals,
      })
    );

    const goalDimBefore = beforeReport.dimensions.find(
      (d) => d.key === "goalsAndConsistency"
    );
    assert.ok(goalDimBefore && goalDimBefore.riskScore !== null && goalDimBefore.riskScore >= 70);
    assert.ok(beforeReport.roadmap.immediate.some((a) => a.id === "rec-overdue-goals"));

    // Simulate student completing both goals and logging fresh DSA activity
    const afterReport = buildRiskRecoveryReport(
      makeDataset({
        dsaAttempts: [makeDsa("d1", { solved_at: "2026-12-18" })],
        goals: overdueGoals.map((g) => ({
          ...g,
          current_value: g.target_value,
          status: "Completed",
        })),
      })
    );

    const goalDimAfter = afterReport.dimensions.find(
      (d) => d.key === "goalsAndConsistency"
    );
    assert.ok(goalDimAfter && goalDimAfter.riskScore !== null && goalDimAfter.riskScore < 20);
  });

  it("6. prevents duplicate roadmap actions, bounds scores 0-100, and tracks goal completionStatus", () => {
    const existingGoals: GoalRow[] = [
      makeGoal("g1", {
        title: "Complete 2 mock interviews above 75/100",
        status: "Completed",
        current_value: 2,
        target_value: 2,
      }),
    ];

    const report = buildRiskRecoveryReport(
      makeDataset({
        goals: existingGoals,
        dsaAttempts: [makeDsa("d1", { status: "Needs Revision" }), makeDsa("d2", { status: "Needs Revision" })],
      })
    );

    const allActions = [
      ...report.roadmap.immediate,
      ...report.roadmap.thisWeek,
      ...report.roadmap.next30Days,
    ];
    const ids = allActions.map((a) => a.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(report.roadmap.immediate.length <= 3);
    assert.ok(report.roadmap.thisWeek.length <= 3);
    assert.ok(report.roadmap.next30Days.length <= 3);

    const interviewAction = allActions.find(
      (a) => a.id === "rec-mock-interviews"
    );
    assert.ok(interviewAction);
    assert.equal(interviewAction.completionStatus, "Completed");

    assert.ok(report.overallRiskScore >= 0 && report.overallRiskScore <= 100);
    assert.ok(
      report.dimensions.every(
        (d) => d.riskScore === null || (d.riskScore >= 0 && d.riskScore <= 100)
      )
    );
  });
});
