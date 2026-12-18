import type {
  InterviewArenaSessionRow,
  ProjectRow,
} from "../../types/database";
import {
  buildCuratedProjectDefenceQuestions,
  selectAptitudeRoundQuestions,
  selectDsaProblem,
  selectHrQuestions,
  selectTechnicalQuestions,
} from "./question-bank";
import type {
  AptitudeQuestion,
  ArenaPerformanceReport,
  ArenaRecommendationItem,
  ArenaRoundNumber,
  ArenaSessionRoundData,
  ClientArenaSessionView,
  RoundEvaluationResult,
} from "./types";

export const ROUND_TITLES: Record<ArenaRoundNumber, string> = {
  1: "Aptitude Assessment",
  2: "DSA Coding & Complexity",
  3: "Technical Core CS",
  4: "Project Defence",
  5: "HR & Behavioural",
};

export const ROUND_TIME_LIMITS_SECONDS: Record<ArenaRoundNumber, number> = {
  1: 360, // 6 min
  2: 720, // 12 min
  3: 480, // 8 min
  4: 480, // 8 min
  5: 360, // 6 min
};

export const ESTIMATED_TOTAL_MINUTES = 40;

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Picks the student's best default project (Completed first, else most recent)
 * without inventing any project or technology if none exists.
 */
export function pickDefaultProject(projects: ProjectRow[]): ProjectRow | null {
  if (projects.length === 0) return null;
  const completed = projects.find((p) => p.status === "Completed");
  return completed ?? projects[0] ?? null;
}

export function buildInitialRoundData(
  projects: ProjectRow[],
  seedOffset = Math.floor(Date.now() / 1000)
): ArenaSessionRoundData {
  const defaultProject = pickDefaultProject(projects);

  return {
    mode: "solo_ai_v1",
    round1: {
      timeLimitSeconds: ROUND_TIME_LIMITS_SECONDS[1],
      questions: selectAptitudeRoundQuestions(seedOffset),
      draftAnswers: {},
      draftElapsedSeconds: 0,
    },
    round2: {
      timeLimitSeconds: ROUND_TIME_LIMITS_SECONDS[2],
      problem: selectDsaProblem(seedOffset),
      draftAnswer: {
        language: "TypeScript",
        code: "",
        explanation: "",
        timeComplexity: "",
        spaceComplexity: "",
      },
      draftElapsedSeconds: 0,
    },
    round3: {
      timeLimitSeconds: ROUND_TIME_LIMITS_SECONDS[3],
      questions: selectTechnicalQuestions(seedOffset),
      draftAnswers: {},
      draftElapsedSeconds: 0,
    },
    round4: {
      timeLimitSeconds: ROUND_TIME_LIMITS_SECONDS[4],
      selectedProjectId: defaultProject?.id ?? null,
      selectedProjectTitle:
        defaultProject?.title ??
        "Architecture Design Scenario (No Project Recorded)",
      selectedProjectTechStack: defaultProject?.tech_stack ?? [],
      selectedProjectDescription: defaultProject?.description ?? null,
      questions: buildCuratedProjectDefenceQuestions(defaultProject),
      questionsSource: "curated_fallback",
      draftAnswers: {},
      draftElapsedSeconds: 0,
    },
    round5: {
      timeLimitSeconds: ROUND_TIME_LIMITS_SECONDS[5],
      questions: selectHrQuestions(seedOffset),
      draftAnswers: {},
      draftElapsedSeconds: 0,
    },
  };
}

/**
 * Deterministic Round 1 evaluation against curated answer keys.
 * Scoring rubric: 80% accuracy (weighted slightly by Hard vs Medium) + 20% time efficiency.
 */
export function evaluateRound1Deterministic(
  questions: AptitudeQuestion[],
  answers: Record<string, number>,
  elapsedSeconds: number,
  timeLimitSeconds: number,
  timedOut = false
): RoundEvaluationResult {
  const submittedAt = new Date().toISOString();
  if (questions.length === 0) {
    return {
      roundNumber: 1,
      roundTitle: ROUND_TITLES[1],
      score: 0,
      evaluationMode: "deterministic",
      evaluationNotice: "Deterministic aptitude key evaluation.",
      rubric: [],
      strengths: [],
      weaknesses: ["No aptitude questions available."],
      detailedFeedback: "Round 1 contained no questions.",
      suggestedImprovements: ["Retry with a fresh session."],
      submittedAt,
    };
  }

  let correctCount = 0;
  let earnedWeight = 0;
  let totalWeight = 0;
  const bySection = new Map<string, { correct: number; total: number }>();

  const questionFeedback = questions.map((q) => {
    const weight = q.difficulty === "Hard" ? 1.25 : 1.0;
    totalWeight += weight;

    const selected = answers[q.id];
    const isCorrect =
      typeof selected === "number" && selected === q.correctIndex;
    if (isCorrect) {
      correctCount += 1;
      earnedWeight += weight;
    }

    const sec = bySection.get(q.section) ?? { correct: 0, total: 0 };
    sec.total += 1;
    if (isCorrect) sec.correct += 1;
    bySection.set(q.section, sec);

    return {
      questionId: q.id,
      prompt: q.prompt,
      isCorrect,
      modelAnswer: q.options[q.correctIndex],
      explanation: q.explanation,
      misconceptionNote: isCorrect
        ? undefined
        : typeof selected === "number"
          ? `Selected "${q.options[selected]}" instead of "${q.options[q.correctIndex]}".`
          : "Question left unanswered.",
    };
  });

  const rawAccuracyPct = clampScore((correctCount / questions.length) * 100);
  const difficultyWeightedAccuracy =
    totalWeight > 0 ? clampScore((earnedWeight / totalWeight) * 100) : 0;

  const boundedElapsed = Math.max(0, Math.min(elapsedSeconds, timeLimitSeconds));
  const timeRatio = boundedElapsed / Math.max(1, timeLimitSeconds);
  const timePerformanceScore =
    correctCount === 0 || timedOut
      ? timedOut
        ? clampScore(rawAccuracyPct * 0.6)
        : 20
      : clampScore(100 - Math.max(0, timeRatio - 0.5) * 60);

  const overallRoundScore = clampScore(
    difficultyWeightedAccuracy * 0.8 + timePerformanceScore * 0.2
  );

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  for (const [section, counts] of bySection.entries()) {
    const secAcc = Math.round((counts.correct / counts.total) * 100);
    if (secAcc >= 75) {
      strengths.push(`${section} reasoning (${counts.correct}/${counts.total} correct)`);
    } else {
      weaknesses.push(
        `${section} accuracy needs improvement (${counts.correct}/${counts.total} correct)`
      );
    }
  }

  if (strengths.length === 0) {
    strengths.push("Completed timed quantitative, logical, and verbal set");
  }
  if (weaknesses.length === 0) {
    weaknesses.push("Maintain speed consistency under harder quantitative variations");
  }

  const suggestedImprovements: string[] = [];
  if (rawAccuracyPct < 75) {
    suggestedImprovements.push(
      "Log targeted timed sets in the Aptitude module focusing on missed sections below 75%."
    );
  }
  if (timedOut) {
    suggestedImprovements.push(
      "Practice pacing under strict per-question time caps (under 60s per problem)."
    );
  }
  if (suggestedImprovements.length === 0) {
    suggestedImprovements.push(
      "Continue periodic Mixed aptitude drills to keep response time sharp."
    );
  }

  return {
    roundNumber: 1,
    roundTitle: ROUND_TITLES[1],
    score: overallRoundScore,
    evaluationMode: "deterministic",
    evaluationNotice:
      "Evaluated deterministically against validated placement aptitude answer keys.",
    rubric: [
      {
        criterion: "Accuracy",
        score: rawAccuracyPct,
        maxScore: 100,
      },
      {
        criterion: "Question Difficulty Weighted",
        score: difficultyWeightedAccuracy,
        maxScore: 100,
      },
      {
        criterion: "Time Performance",
        score: timePerformanceScore,
        maxScore: 100,
      },
    ],
    strengths,
    weaknesses,
    detailedFeedback: `Answered ${correctCount} of ${questions.length} questions accurately (${rawAccuracyPct}%) in ${Math.round(elapsedSeconds / 60 * 10) / 10} minutes${timedOut ? " (timer expired)" : ""}.`,
    suggestedImprovements,
    questionFeedback,
    timeAnalysis: {
      elapsedSeconds,
      timeLimitSeconds,
      timedOut,
      averageSecondsPerQuestion: Math.round(elapsedSeconds / questions.length),
    },
    submittedAt,
  };
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Controlled heuristic fallback evaluator used ONLY when Gemini AI is unavailable
 * or rate-limited. Never pretends AI ran or test cases executed.
 */
export function evaluateRoundHeuristicFallback(params: {
  roundNumber: 2 | 3 | 4 | 5;
  textSamples: Array<{ id: string; prompt: string; answer: string; keywords?: string[] }>;
  codeText?: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  elapsedSeconds: number;
  timeLimitSeconds: number;
  timedOut: boolean;
  reasonNotice?: string;
}): RoundEvaluationResult {
  const { roundNumber, textSamples, elapsedSeconds, timeLimitSeconds, timedOut } =
    params;
  const submittedAt = new Date().toISOString();

  let answeredCount = 0;
  let totalWords = 0;
  let keywordHits = 0;
  let totalKeywords = 0;

  for (const sample of textSamples) {
    const words = countWords(sample.answer);
    totalWords += words;
    if (words >= 8) answeredCount += 1;

    if (sample.keywords && sample.keywords.length > 0) {
      const lower = sample.answer.toLowerCase();
      for (const kw of sample.keywords) {
        totalKeywords += 1;
        const firstToken = kw.toLowerCase().split(/\s+/)[0];
        if (firstToken && lower.includes(firstToken)) {
          keywordHits += 1;
        }
      }
    }
  }

  const completionRatio =
    textSamples.length > 0 ? answeredCount / textSamples.length : 0;
  const codeWords = params.codeText ? countWords(params.codeText) : 0;
  const hasComplexity =
    Boolean(params.timeComplexity?.trim()) &&
    Boolean(params.spaceComplexity?.trim());

  let baseScore = Math.round(completionRatio * 55 + Math.min(25, totalWords / 4));
  if (roundNumber === 2) {
    baseScore = Math.round(
      (codeWords >= 12 ? 32 : codeWords > 0 ? 18 : 0) +
        (totalWords >= 20 ? 30 : totalWords >= 6 ? 15 : 0) +
        (hasComplexity ? 20 : 5)
    );
  } else if (totalKeywords > 0) {
    const kwScore = Math.round((keywordHits / totalKeywords) * 25);
    baseScore = Math.min(82, baseScore + kwScore);
  }

  const score = clampScore(Math.min(82, baseScore));

  const rubricByRound: Record<2 | 3 | 4 | 5, RoundEvaluationResult["rubric"]> = {
    2: [
      { criterion: "Reasoning Completeness", score: clampScore(totalWords >= 25 ? 72 : 42), maxScore: 100 },
      { criterion: "Algorithm & Code Structure", score: clampScore(codeWords >= 15 ? 70 : 35), maxScore: 100 },
      { criterion: "Complexity Stated", score: hasComplexity ? 75 : 25, maxScore: 100 },
      { criterion: "Edge-Case Notes", score: clampScore(totalWords >= 35 ? 65 : 35), maxScore: 100 },
    ],
    3: [
      { criterion: "Conceptual Coverage", score: score, maxScore: 100 },
      { criterion: "Technical Depth", score: clampScore(totalWords >= 60 ? 72 : 45), maxScore: 100 },
      { criterion: "Explanation Quality", score: clampScore(completionRatio * 80), maxScore: 100 },
    ],
    4: [
      { criterion: "Project Understanding", score: score, maxScore: 100 },
      { criterion: "Architectural Reasoning", score: clampScore(totalWords >= 60 ? 70 : 45), maxScore: 100 },
      { criterion: "Implementation Reflection", score: clampScore(completionRatio * 78), maxScore: 100 },
    ],
    5: [
      { criterion: "Relevance", score: clampScore(completionRatio * 82), maxScore: 100 },
      { criterion: "Clarity & STAR Structure", score: clampScore(totalWords >= 75 ? 74 : 48), maxScore: 100 },
      { criterion: "Professional Judgement", score: score, maxScore: 100 },
    ],
  };

  return {
    roundNumber,
    roundTitle: ROUND_TITLES[roundNumber],
    score,
    evaluationMode: "heuristic_fallback",
    evaluationNotice:
      params.reasonNotice ??
      "AI evaluation service was unavailable; preliminary structural completeness rubric applied (code was not executed).",
    rubric: rubricByRound[roundNumber],
    strengths:
      answeredCount > 0
        ? [`Submitted structured written responses across ${answeredCount} prompt(s).`]
        : ["Session persisted safely for review."],
    weaknesses: [
      answeredCount < textSamples.length
        ? "One or more prompts received brief or empty answers."
        : "Deep AI semantic feedback unavailable during this fallback check.",
    ],
    detailedFeedback: `Preliminary structural evaluation completed (${answeredCount}/${textSamples.length} substantive responses recorded). Note: ${roundNumber === 2 ? "Submitted DSA code is never executed automatically; complexity and approach require full review." : "AI rubric feedback was temporarily unavailable."}`,
    suggestedImprovements: [
      "Review the model explanations and compare edge cases and trade-offs carefully.",
      "Schedule an AI-assisted retry once provider capacity is available.",
    ],
    timeAnalysis: {
      elapsedSeconds,
      timeLimitSeconds,
      timedOut,
    },
    submittedAt,
  };
}

/**
 * Computes overall Arena score deterministically:
 * Overall Score = (Round 1 + Round 2 + Round 3 + Round 4 + Round 5) / 5
 */
export function computeOverallArenaScore(roundScores: number[]): number {
  if (roundScores.length !== 5) {
    throw new Error("Overall Arena score requires all 5 round evaluations.");
  }
  const sum = roundScores.reduce((acc, s) => acc + clampScore(s), 0);
  return clampScore(sum / 5);
}

export function classifyPerformanceCategory(
  score: number
): ArenaPerformanceReport["performanceCategory"] {
  if (score >= 82) return "Strong Readiness";
  if (score >= 68) return "Competitive Foundation";
  if (score >= 52) return "Developing Readiness";
  return "Needs Structured Practice";
}

export function buildArenaPerformanceReport(
  roundData: ArenaSessionRoundData,
  totalDurationSeconds: number,
  completedAt = new Date().toISOString()
): ArenaPerformanceReport {
  const evals = [
    roundData.round1.evaluation,
    roundData.round2.evaluation,
    roundData.round3.evaluation,
    roundData.round4.evaluation,
    roundData.round5.evaluation,
  ];

  if (evals.some((e) => !e)) {
    throw new Error("All 5 rounds must be evaluated before building the report.");
  }

  const completeEvals = evals as RoundEvaluationResult[];
  const overallScore = computeOverallArenaScore(completeEvals.map((e) => e.score));
  const sortedByScore = [...completeEvals].sort((a, b) => b.score - a.score);
  const strongest = sortedByScore[0];
  const weakest = sortedByScore[sortedByScore.length - 1];

  const allRubrics = completeEvals
    .flatMap((e) =>
      e.rubric.map((r) => ({ label: `${r.criterion} (${ROUND_TITLES[e.roundNumber]})`, score: r.score }))
    )
    .sort((a, b) => b.score - a.score);

  const strongestDimensions = allRubrics.slice(0, 3).map((r) => `${r.label}: ${r.score}/100`);

  const demonstratedStrengths = Array.from(
    new Set(completeEvals.flatMap((e) => e.strengths))
  ).slice(0, 5);

  const knowledgeGaps = Array.from(
    new Set(completeEvals.flatMap((e) => e.weaknesses))
  ).slice(0, 5);

  const recommendations: ArenaRecommendationItem[] = [];
  const evalByNum = new Map(completeEvals.map((e) => [e.roundNumber, e]));

  if ((evalByNum.get(2)?.score ?? 100) < 75) {
    recommendations.push({
      title: `Strengthen ${roundData.round2.problem.topic} problem solving`,
      reason: `Round 2 (DSA) scored ${evalByNum.get(2)?.score}/100. Re-practice complexity proofs and edge cases.`,
      moduleLabel: "DSA Tracker",
      href: "/student/dsa",
    });
  }

  if ((evalByNum.get(1)?.score ?? 100) < 75) {
    recommendations.push({
      title: "Build speed & accuracy in timed aptitude",
      reason: `Round 1 (Aptitude) scored ${evalByNum.get(1)?.score}/100 under timed pressure.`,
      moduleLabel: "Aptitude",
      href: "/student/aptitude",
    });
  }

  if ((evalByNum.get(4)?.score ?? 100) < 75) {
    recommendations.push({
      title: "Deepen architecture & trade-off defence on portfolio projects",
      reason: `Round 4 (Project Defence) scored ${evalByNum.get(4)?.score}/100 for "${roundData.round4.selectedProjectTitle}".`,
      moduleLabel: "Projects",
      href: "/student/projects",
    });
  }

  if ((evalByNum.get(3)?.score ?? 100) < 75 || (evalByNum.get(5)?.score ?? 100) < 75) {
    recommendations.push({
      title: "Practice structured technical & HR verbal articulation",
      reason: `Core CS (${evalByNum.get(3)?.score}/100) or HR reasoning (${evalByNum.get(5)?.score}/100) has room to sharpen.`,
      moduleLabel: "Mock Interviews",
      href: "/student/interviews",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      title: "Target role alignment in Career DNA",
      reason: `Consistent performance across all 5 rounds (${overallScore}/100). Map strengths against matching roles.`,
      moduleLabel: "Career DNA",
      href: "/student/career-dna",
    });
  }

  return {
    overallScore,
    performanceCategory: classifyPerformanceCategory(overallScore),
    totalDurationSeconds,
    completedAt,
    roundScores: completeEvals.map((e) => ({
      roundNumber: e.roundNumber,
      roundTitle: e.roundTitle,
      score: e.score,
      evaluationMode: e.evaluationMode,
    })),
    strongestRound: {
      roundNumber: strongest.roundNumber,
      roundTitle: strongest.roundTitle,
      score: strongest.score,
    },
    weakestRound: {
      roundNumber: weakest.roundNumber,
      roundTitle: weakest.roundTitle,
      score: weakest.score,
    },
    strongestDimensions,
    demonstratedStrengths,
    knowledgeGaps,
    recommendations,
    assessmentDisclaimer:
      "AI-assisted placement simulation. Scores reflect structured rubric and aptitude key evaluation rather than automated code execution or human interviewer judgement.",
  };
}

/**
 * Sanitizes an Arena session before returning it to the client so unsubmitted
 * rounds never leak Round 1 answer keys, Round 2 optimal hints, or Round 3 model answers.
 */
export function sanitizeSessionForClient(
  row: InterviewArenaSessionRow
): ClientArenaSessionView {
  const rd = row.round_data as unknown as ArenaSessionRoundData;

  const r1Submitted = Boolean(rd.round1?.evaluation);
  const r2Submitted = Boolean(rd.round2?.evaluation);
  const r3Submitted = Boolean(rd.round3?.evaluation);

  return {
    id: row.id,
    status: row.status,
    currentRound: row.current_round as ArenaRoundNumber,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    overallScore: row.overall_score,
    totalDurationSeconds: row.total_duration_seconds,
    performanceReport: row.performance_report
      ? (row.performance_report as unknown as ArenaPerformanceReport)
      : null,
    round1: {
      timeLimitSeconds: rd.round1.timeLimitSeconds,
      questions: r1Submitted
        ? rd.round1.questions
        : rd.round1.questions.map((q) => ({
            id: q.id,
            section: q.section,
            difficulty: q.difficulty,
            prompt: q.prompt,
            options: q.options,
          })),
      draftAnswers: rd.round1.draftAnswers ?? {},
      draftElapsedSeconds: rd.round1.draftElapsedSeconds ?? 0,
      submittedAnswers: rd.round1.submittedAnswers,
      evaluation: rd.round1.evaluation,
    },
    round2: {
      timeLimitSeconds: rd.round2.timeLimitSeconds,
      problem: r2Submitted
        ? rd.round2.problem
        : {
            id: rd.round2.problem.id,
            title: rd.round2.problem.title,
            topic: rd.round2.problem.topic,
            difficulty: rd.round2.problem.difficulty,
            statement: rd.round2.problem.statement,
            constraints: rd.round2.problem.constraints,
            examples: rd.round2.problem.examples,
          },
      draftAnswer: rd.round2.draftAnswer ?? {
        language: "TypeScript",
        code: "",
        explanation: "",
        timeComplexity: "",
        spaceComplexity: "",
      },
      draftElapsedSeconds: rd.round2.draftElapsedSeconds ?? 0,
      submittedAnswer: rd.round2.submittedAnswer,
      evaluation: rd.round2.evaluation,
    },
    round3: {
      timeLimitSeconds: rd.round3.timeLimitSeconds,
      questions: r3Submitted
        ? rd.round3.questions
        : rd.round3.questions.map((q) => ({
            id: q.id,
            subject: q.subject,
            prompt: q.prompt,
            keyConcepts: q.keyConcepts,
          })),
      draftAnswers: rd.round3.draftAnswers ?? {},
      draftElapsedSeconds: rd.round3.draftElapsedSeconds ?? 0,
      submittedAnswers: rd.round3.submittedAnswers,
      evaluation: rd.round3.evaluation,
    },
    round4: rd.round4,
    round5: rd.round5,
  };
}
