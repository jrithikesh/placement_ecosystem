import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildPlacementDashboardAnalytics } from "./index";
import type { StudentAnalyticsDataset } from "./types";
import type {
  AptitudeTestRow,
  DsaAttemptRow,
  GoalRow,
  MockInterviewRow,
  ProfileRow,
  ProjectRow,
} from "../../types/database";

const STUDENT_ID = "11111111-1111-4111-8111-111111111111";

const baseProfile: ProfileRow = {
  id: STUDENT_ID,
  full_name: "Test Student",
  email: "test@example.edu",
  department: "Computer Science",
  graduation_year: 2027,
  cgpa: 8.5,
  target_role: "Software Engineer",
  target_companies: ["Atlassian"],
  github_url: null,
  linkedin_url: null,
  leetcode_url: null,
  resume_url: null,
  updated_at: "2026-12-18T00:00:00Z",
};

function makeDataset(
  overrides: Partial<StudentAnalyticsDataset> = {}
): StudentAnalyticsDataset {
  return {
    profile: baseProfile,
    skills: [],
    dsaAttempts: [],
    projects: [],
    mockInterviews: [],
    aptitudeTests: [],
    goals: [],
    todayIso: "2026-12-18",
    ...overrides,
  };
}

function makeDsa(
  id: string,
  partial: Partial<DsaAttemptRow>
): DsaAttemptRow {
  return {
    id,
    student_id: STUDENT_ID,
    title: `Problem ${id}`,
    platform: "LeetCode",
    problem_url: null,
    topic: "Arrays",
    difficulty: "Easy",
    status: "Solved",
    notes: null,
    ai_interview_notes: null,
    solved_at: "2026-12-18",
    created_at: "2026-12-18T08:00:00Z",
    ...partial,
  };
}

function makeInterview(
  id: string,
  partial: Partial<MockInterviewRow>
): MockInterviewRow {
  return {
    id,
    student_id: STUDENT_ID,
    interview_type: "Technical",
    interviewer: "Panel",
    problem_solving_score: 80,
    code_quality_score: 80,
    communication_score: 80,
    confidence_score: 80,
    feedback: null,
    interview_date: "2026-12-18",
    ...partial,
  };
}

function makeAptitude(
  id: string,
  partial: Partial<AptitudeTestRow>
): AptitudeTestRow {
  return {
    id,
    student_id: STUDENT_ID,
    section: "Quantitative",
    total_questions: 20,
    correct_answers: 16,
    time_taken_minutes: 20,
    test_date: "2026-12-18",
    ...partial,
  };
}

function makeGoal(id: string, partial: Partial<GoalRow>): GoalRow {
  return {
    id,
    student_id: STUDENT_ID,
    title: `Goal ${id}`,
    category: "DSA",
    target_value: 10,
    current_value: 5,
    deadline: "2026-12-30",
    status: "Active",
    ...partial,
  };
}

describe("Placement Analytics Engine", () => {
  it("1. handles a student with zero records without NaN, Infinity, or fake streaks", () => {
    const res = buildPlacementDashboardAnalytics(makeDataset());

    assert.equal(res.kpis.dsaSolved, 0);
    assert.equal(res.kpis.currentStreak, 0);
    assert.equal(res.kpis.averageAptitudeAccuracy, null);
    assert.equal(res.kpis.averageInterviewScore, null);
    assert.equal(res.kpis.projectCompletionPercentage, 0);
    assert.equal(res.kpis.activeGoals, 0);
    assert.equal(res.weakAreas.length, 0);
    assert.equal(res.recommendations.length, 1);
    assert.equal(res.recommendations[0].id, "onboarding-start");
    assert.equal(res.streakHeatmap.length, 84);
    assert.equal(res.recentActivity.length, 0);
  });

  it("2. counts distinct calendar dates for DSA streak when multiple problems are solved on the same day", () => {
    const res = buildPlacementDashboardAnalytics(
      makeDataset({
        todayIso: "2026-12-18",
        dsaAttempts: [
          makeDsa("1", { solved_at: "2026-12-18" }),
          makeDsa("2", { solved_at: "2026-12-18" }),
          makeDsa("3", { solved_at: "2026-12-18" }),
          makeDsa("4", { solved_at: "2026-12-17" }),
          makeDsa("5", { solved_at: "2026-12-17" }),
          makeDsa("6", { solved_at: "2026-12-16", status: "Attempted" }),
        ],
      })
    );

    assert.equal(res.dsa.currentStreak, 2);
    assert.equal(res.dsa.longestStreak, 2);
    assert.equal(res.dsa.totalSolved, 5);
  });

  it("3. preserves DSA streak when latest solved activity was yesterday", () => {
    const res = buildPlacementDashboardAnalytics(
      makeDataset({
        todayIso: "2026-12-18",
        dsaAttempts: [
          makeDsa("1", { solved_at: "2026-12-17" }),
          makeDsa("2", { solved_at: "2026-12-16" }),
          makeDsa("3", { solved_at: "2026-12-15" }),
        ],
      })
    );

    assert.equal(res.dsa.currentStreak, 3);
  });

  it("4. resets DSA streak to zero when latest activity is older than yesterday", () => {
    const res = buildPlacementDashboardAnalytics(
      makeDataset({
        todayIso: "2026-12-18",
        dsaAttempts: [
          makeDsa("1", { solved_at: "2026-12-16" }),
          makeDsa("2", { solved_at: "2026-12-15" }),
        ],
      })
    );

    assert.equal(res.dsa.currentStreak, 0);
    assert.equal(res.dsa.longestStreak, 2);
  });

  it("5. calculates weighted topic mastery accurately (Easy=1, Medium=2, Hard=3 out of 15)", () => {
    const res = buildPlacementDashboardAnalytics(
      makeDataset({
        dsaAttempts: [
          makeDsa("1", { topic: "Graphs", difficulty: "Easy", status: "Solved" }),
          makeDsa("2", { topic: "Graphs", difficulty: "Medium", status: "Solved" }),
          makeDsa("3", { topic: "Graphs", difficulty: "Hard", status: "Solved" }),
          makeDsa("4", { topic: "Graphs", difficulty: "Hard", status: "Needs Revision" }),
        ],
      })
    );

    const graphs = res.topicBreakdown.find((t) => t.topic === "Graphs");
    assert.ok(graphs);
    assert.equal(graphs.weightedSolvedPoints, 6);
    assert.equal(graphs.masteryPercentage, 40); // round(6/15 * 100)
    assert.equal(graphs.solvedCount, 3);
    assert.equal(graphs.totalAttempts, 4);
  });

  it("6. calculates aptitude accuracy and average time per question safely", () => {
    const res = buildPlacementDashboardAnalytics(
      makeDataset({
        aptitudeTests: [
          makeAptitude("1", {
            section: "Quantitative",
            total_questions: 20,
            correct_answers: 15,
            time_taken_minutes: 30,
            test_date: "2026-12-10",
          }),
          makeAptitude("2", {
            section: "Logical",
            total_questions: 25,
            correct_answers: 20,
            time_taken_minutes: 15,
            test_date: "2026-12-15",
          }),
        ],
      })
    );

    assert.equal(res.aptitude.totalTests, 2);
    assert.equal(res.aptitude.averageAccuracy, 77.5); // (75 + 80) / 2
    assert.equal(res.aptitude.latestTestAccuracy, 80);
    assert.equal(res.aptitude.averageTimePerQuestionMinutes, 1); // 45 / 45
  });

  it("7. computes mock interview averages and score delta across four dimensions", () => {
    const res = buildPlacementDashboardAnalytics(
      makeDataset({
        mockInterviews: [
          makeInterview("1", {
            interview_date: "2026-12-10",
            problem_solving_score: 70,
            code_quality_score: 70,
            communication_score: 70,
            confidence_score: 70,
          }),
          makeInterview("2", {
            interview_date: "2026-12-15",
            problem_solving_score: 80,
            code_quality_score: 84,
            communication_score: 88,
            confidence_score: 84,
          }),
        ],
      })
    );

    assert.equal(res.interviews.totalInterviews, 2);
    assert.equal(res.interviews.latestInterviewScore, 84);
    assert.equal(res.interviews.averageOverallScore, 77);
    assert.equal(res.interviews.scoreDelta, 14);
  });

  it("8. detects weak areas accurately across DSA, Interviews, and Aptitude", () => {
    const res = buildPlacementDashboardAnalytics(
      makeDataset({
        dsaAttempts: [
          makeDsa("1", { topic: "Dynamic Programming", status: "Needs Revision" }),
          makeDsa("2", { topic: "Dynamic Programming", status: "Needs Revision" }),
          makeDsa("3", { topic: "Dynamic Programming", status: "Solved" }),
        ],
        mockInterviews: [
          makeInterview("1", {
            interview_date: "2026-12-10",
            communication_score: 80,
            problem_solving_score: 82,
          }),
          makeInterview("2", {
            interview_date: "2026-12-15",
            communication_score: 60,
            problem_solving_score: 60,
          }),
        ],
        aptitudeTests: [
          makeAptitude("1", {
            section: "Verbal",
            total_questions: 20,
            correct_answers: 10,
            test_date: "2026-12-15",
          }),
        ],
      })
    );

    const ids = res.weakAreas.map((w) => w.id);
    assert.ok(ids.includes("dsa-dynamic-programming"));
    assert.ok(ids.includes("interview-communication"));
    assert.ok(ids.includes("interview-problem-solving"));
    assert.ok(ids.includes("aptitude-verbal"));
  });

  it("9. detects overdue incomplete goals without mutating database records", () => {
    const goals: GoalRow[] = [
      makeGoal("1", {
        title: "Overdue Target",
        deadline: "2026-12-10",
        status: "Active",
        current_value: 4,
        target_value: 10,
      }),
      makeGoal("2", {
        title: "Finished Target",
        deadline: "2026-12-10",
        status: "Completed",
        current_value: 10,
        target_value: 10,
      }),
    ];

    const res = buildPlacementDashboardAnalytics(
      makeDataset({
        todayIso: "2026-12-18",
        goals,
      })
    );

    assert.equal(res.goals.overdueGoals, 1);
    assert.equal(res.goals.completedGoals, 1);
    assert.equal(goals[0].status, "Active"); // original input untouched
    assert.ok(res.weakAreas.some((w) => w.id === "goal-1"));
  });

  it("10. generates actionable, deduplicated recommendations tied to actual weaknesses", () => {
    const projects: ProjectRow[] = [
      {
        id: "p1",
        student_id: STUDENT_ID,
        title: "Ongoing App",
        description: null,
        tech_stack: ["Next.js"],
        status: "In Progress",
        repo_url: null,
        live_url: null,
        created_at: "2026-12-12T00:00:00Z",
      },
    ];

    const res = buildPlacementDashboardAnalytics(
      makeDataset({
        dsaAttempts: [
          makeDsa("1", {
            topic: "Dynamic Programming",
            status: "Needs Revision",
            solved_at: "2026-12-10",
          }),
          makeDsa("2", {
            topic: "Dynamic Programming",
            status: "Needs Revision",
            solved_at: "2026-12-11",
          }),
        ],
        projects,
      })
    );

    const recIds = res.recommendations.map((r) => r.id);
    assert.equal(new Set(recIds).size, recIds.length);
    assert.ok(recIds.includes("dsa-revision-session"));
    assert.ok(recIds.includes("dsa-dp-foundation"));
    assert.ok(recIds.includes("dsa-consistency-target"));
    assert.ok(recIds.includes("projects-finish-in-progress"));
  });

  it("11. deduplicates manual and GitHub-imported copies and isolates unverified Synced from GitHub from verified Solved", () => {
    const analytics = buildPlacementDashboardAnalytics(
      makeDataset({
        dsaAttempts: [
          makeDsa("m1", {
            title: "Two Sum",
            problem_slug: "two-sum",
            source: "manual",
            status: "Solved",
            difficulty: "Easy",
            topic: "Arrays",
            solved_at: "2026-12-18",
          }),
          makeDsa("g1", {
            title: "Two Sum",
            problem_slug: "two-sum",
            source: "github",
            status: "Synced from GitHub",
            programming_language: "Python",
            difficulty: "Easy",
            topic: "Arrays",
            solved_at: "2026-12-17",
          }),
          makeDsa("g2", {
            title: "Mystery Graph",
            problem_slug: "mystery-graph",
            source: "github",
            status: "Synced from GitHub",
            programming_language: "C++",
            difficulty: null,
            topic: "Metadata Pending",
            metadata_confidence: "pending",
            solved_at: "2026-12-16",
          }),
        ],
      })
    );

    assert.equal(analytics.dsa.totalAttempted, 2);
    assert.equal(analytics.dsa.totalSolved, 1);
    assert.equal(analytics.dsa.syncedUnverifiedCount, 1);
    assert.equal(analytics.dsa.githubImportedCount, 2);
    assert.equal(analytics.dsa.manualCount, 1);
    assert.equal(analytics.dsa.metadataPendingCount, 1);
    assert.equal(analytics.dsa.languageDistribution?.length, 2);
    assert.ok(
      !analytics.weakAreas.some((w) => w.area.includes("Metadata Pending"))
    );
  });
});
