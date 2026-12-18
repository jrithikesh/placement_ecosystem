import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { InterviewArenaSessionRow, ProjectRow } from "../../types/database";
import { buildPlacementDashboardAnalytics } from "../analytics";
import {
  buildArenaPerformanceReport,
  buildInitialRoundData,
  computeOverallArenaScore,
  evaluateRound1Deterministic,
  evaluateRoundHeuristicFallback,
  sanitizeSessionForClient,
} from "./engine";
import type { ArenaSessionRoundData } from "./types";

const DEMO_PROJECTS: ProjectRow[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    student_id: "22222222-2222-4222-8222-222222222222",
    title: "Placement Readiness Engine",
    description: "Built with PostgreSQL RLS and Next.js App Router.",
    tech_stack: ["TypeScript", "Next.js", "PostgreSQL"],
    status: "Completed",
    repo_url: null,
    live_url: null,
    created_at: "2026-12-01T00:00:00Z",
  },
];

describe("Stage 10 Interview Arena Engine", () => {
  it("1. initializes 5 rounds anchored in actual student projects and hides unsubmitted keys", () => {
    const rd = buildInitialRoundData(DEMO_PROJECTS, 0);
    assert.equal(rd.round1.questions.length, 6);
    assert.equal(rd.round3.questions.length, 3);
    assert.equal(rd.round4.selectedProjectId, DEMO_PROJECTS[0].id);
    assert.equal(rd.round5.questions.length, 3);

    const fakeSession: InterviewArenaSessionRow = {
      id: "33333333-3333-4333-8333-333333333333",
      student_id: DEMO_PROJECTS[0].student_id,
      status: "in_progress",
      current_round: 1,
      started_at: "2026-12-18T08:00:00Z",
      completed_at: null,
      overall_score: null,
      total_duration_seconds: 0,
      round_data: rd as unknown as InterviewArenaSessionRow["round_data"],
      performance_report: null,
      updated_at: "2026-12-18T08:00:00Z",
    };

    const sanitized = sanitizeSessionForClient(fakeSession);
    const firstQ = sanitized.round1.questions[0] as unknown as Record<string, unknown>;
    assert.equal("correctIndex" in firstQ, false);
    assert.equal("explanation" in firstQ, false);
    assert.equal(sanitized.round2.problem.referenceApproach, undefined);
    assert.equal(sanitized.round3.questions[0].modelAnswer, undefined);
  });

  it("2. evaluates Round 1 aptitude deterministically and reveals answer keys afterward", () => {
    const rd = buildInitialRoundData([], 0);
    const allCorrectAnswers: Record<string, number> = {};
    for (const q of rd.round1.questions) {
      allCorrectAnswers[q.id] = q.correctIndex;
    }

    const perfectEval = evaluateRound1Deterministic(
      rd.round1.questions,
      allCorrectAnswers,
      150,
      360,
      false
    );
    assert.equal(perfectEval.score, 100);
    assert.equal(perfectEval.evaluationMode, "deterministic");
    assert.equal(perfectEval.questionFeedback?.length, 6);
    assert.ok(perfectEval.questionFeedback?.every((f) => f.isCorrect === true));

    const zeroEval = evaluateRound1Deterministic(
      rd.round1.questions,
      {},
      360,
      360,
      true
    );
    assert.equal(zeroEval.score, 0);
    assert.equal(zeroEval.timeAnalysis?.timedOut, true);
  });

  it("3. computes overall score as exact average of rounds 1-5 and builds report", () => {
    const rd: ArenaSessionRoundData = buildInitialRoundData(DEMO_PROJECTS, 1);
    const r1Answers: Record<string, number> = {};
    rd.round1.questions.forEach((q, idx) => {
      r1Answers[q.id] = idx < 4 ? q.correctIndex : (q.correctIndex + 1) % 4;
    });

    rd.round1.evaluation = evaluateRound1Deterministic(
      rd.round1.questions,
      r1Answers,
      200,
      360,
      false
    );
    rd.round2.evaluation = {
      ...evaluateRoundHeuristicFallback({
        roundNumber: 2,
        textSamples: [
          {
            id: rd.round2.problem.id,
            prompt: rd.round2.problem.title,
            answer:
              "Use sliding window with last-seen character map to maintain O(n) single pass.",
          },
        ],
        codeText: "function solve(s) { let left = 0; const seen = new Map(); return 0; }",
        timeComplexity: "O(n)",
        spaceComplexity: "O(m)",
        elapsedSeconds: 300,
        timeLimitSeconds: 720,
        timedOut: false,
      }),
      score: 85,
    };
    rd.round3.evaluation = {
      ...evaluateRoundHeuristicFallback({
        roundNumber: 3,
        textSamples: rd.round3.questions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          answer: "Detailed core CS explanation covering key concepts clearly.",
        })),
        elapsedSeconds: 240,
        timeLimitSeconds: 480,
        timedOut: false,
      }),
      score: 70,
    };
    rd.round4.evaluation = {
      ...evaluateRoundHeuristicFallback({
        roundNumber: 4,
        textSamples: rd.round4.questions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          answer: "PostgreSQL RLS ensured strict ownership isolation.",
        })),
        elapsedSeconds: 220,
        timeLimitSeconds: 480,
        timedOut: false,
      }),
      score: 90,
    };
    rd.round5.evaluation = {
      ...evaluateRoundHeuristicFallback({
        roundNumber: 5,
        textSamples: rd.round5.questions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          answer: "Handled team trade-offs transparently via structured architecture review.",
        })),
        elapsedSeconds: 180,
        timeLimitSeconds: 360,
        timedOut: false,
      }),
      score: 80,
    };

    const expected = Math.round(
      (rd.round1.evaluation.score + 85 + 70 + 90 + 80) / 5
    );
    assert.equal(
      computeOverallArenaScore([
        rd.round1.evaluation.score,
        85,
        70,
        90,
        80,
      ]),
      expected
    );

    const report = buildArenaPerformanceReport(rd, 1140);
    assert.equal(report.overallScore, expected);
    assert.equal(report.roundScores.length, 5);
    assert.equal(report.strongestRound.roundNumber, 4);
    assert.ok(report.recommendations.length >= 1);
  });

  it("4. enforces 0-100 score bounds and rejects incomplete overall computation", () => {
    assert.throws(() => computeOverallArenaScore([80, 90, 70]));
    assert.equal(computeOverallArenaScore([120, -10, 100, 100, 100]), 80);

    const fallbackEmpty = evaluateRoundHeuristicFallback({
      roundNumber: 2,
      textSamples: [{ id: "q1", prompt: "DSA", answer: "" }],
      codeText: "",
      timeComplexity: "",
      spaceComplexity: "",
      elapsedSeconds: 60,
      timeLimitSeconds: 720,
      timedOut: false,
    });
    assert.ok(fallbackEmpty.score >= 0 && fallbackEmpty.score <= 25);
    assert.equal(fallbackEmpty.evaluationMode, "heuristic_fallback");
  });

  it("5. integrates only completed Arena sessions into placement analytics without double-counting", () => {
    const completedArena: InterviewArenaSessionRow = {
      id: "arena-done-1",
      student_id: DEMO_PROJECTS[0].student_id,
      status: "completed",
      current_round: 5,
      started_at: "2026-12-17T08:00:00Z",
      completed_at: "2026-12-17T08:40:00Z",
      overall_score: 84,
      total_duration_seconds: 2100,
      round_data: {
        round2: { evaluation: { score: 86 } },
        round3: { evaluation: { score: 82 } },
        round4: { evaluation: { score: 84 } },
        round5: { evaluation: { score: 88 } },
      } as unknown as InterviewArenaSessionRow["round_data"],
      performance_report: null,
      updated_at: "2026-12-17T08:40:00Z",
    };

    const abandonedArena: InterviewArenaSessionRow = {
      ...completedArena,
      id: "arena-abandoned-2",
      status: "abandoned",
      overall_score: null,
      completed_at: null,
    };

    const analytics = buildPlacementDashboardAnalytics({
      profile: null,
      skills: [],
      dsaAttempts: [],
      projects: DEMO_PROJECTS,
      mockInterviews: [],
      aptitudeTests: [],
      goals: [],
      arenaSessions: [completedArena, abandonedArena],
      todayIso: "2026-12-18",
    });

    assert.equal(analytics.interviews.totalInterviews, 1);
    assert.equal(analytics.interviews.averageOverallScore, 84);
    assert.equal(
      analytics.interviewTrend[0]?.interviewer,
      "Interview Arena (5-Round AI)"
    );
    assert.ok(
      analytics.recentActivity.some(
        (a) => a.module === "arena" && a.href === "/student/interview-arena"
      )
    );
  });
});
