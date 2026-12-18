import type {
  AptitudeSection,
  AptitudeTestRow,
  DsaAttemptRow,
  GoalRow,
  InterviewArenaSessionRow,
  MockInterviewRow,
  ProjectRow,
  StudentSkillRow,
} from "../../types/database";
import { DSA_TOPICS } from "../validators/dsa-attempt";
import { isGoalPastDeadline } from "../validators/goal";
import type {
  AptitudeAnalyticsSummary,
  AptitudeSectionSummary,
  AptitudeTrendPoint,
  DsaAnalyticsSummary,
  DsaTopicMasteryItem,
  GoalAnalyticsSummary,
  GoalProgressItem,
  InterviewAnalyticsSummary,
  InterviewTrendPoint,
  PlacementDashboardAnalytics,
  ProjectAnalyticsSummary,
  RecentActivityItem,
  RecommendationItem,
  StreakHeatmapCell,
  StudentAnalyticsDataset,
  WeakAreaFlag,
} from "./types";

export * from "./types";

export interface ReadinessPillarWeights {
  dsa: number;
  projects: number;
  mockInterviews: number;
  aptitude: number;
  skills: number;
}

export const DEFAULT_READINESS_WEIGHTS: ReadinessPillarWeights = {
  dsa: 0.3,
  projects: 0.2,
  mockInterviews: 0.25,
  aptitude: 0.15,
  skills: 0.1,
};

export const TOPIC_MASTERY_WEIGHTED_TARGET = 15;
const HEATMAP_DAYS = 84; // 12 weeks
const MS_PER_DAY = 86_400_000;

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function extractDateKey(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim());
  if (!match) return null;
  const [y, m, d] = match[1].split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  if (
    Number.isNaN(utc.getTime()) ||
    utc.getUTCFullYear() !== y ||
    utc.getUTCMonth() !== m - 1 ||
    utc.getUTCDate() !== d
  ) {
    return null;
  }
  return match[1];
}

function dateKeyToUtcMs(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const ms = dateKeyToUtcMs(dateKey) + deltaDays * MS_PER_DAY;
  return new Date(ms).toISOString().slice(0, 10);
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function averageOrNull(values: number[], decimals = 1): number | null {
  if (values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return roundTo(sum / values.length, decimals);
}

function getSolvedDateKey(attempt: DsaAttemptRow): string | null {
  return (
    extractDateKey(attempt.solved_at) ?? extractDateKey(attempt.created_at)
  );
}

function getHeatmapLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count <= 4) return 3;
  return 4;
}

function getCanonicalProblemKey(attempt: DsaAttemptRow): string {
  if (attempt.problem_slug && attempt.problem_slug.trim()) {
    return attempt.problem_slug.trim().toLowerCase();
  }
  if (attempt.problem_url) {
    const m = /leetcode\.com\/problems\/([a-z0-9-]+)/i.exec(
      attempt.problem_url
    );
    if (m?.[1]) {
      return m[1].toLowerCase();
    }
  }
  const slugified = attempt.title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slugified || attempt.id;
}

const STATUS_PRIORITY: Record<DsaAttemptRow["status"], number> = {
  Solved: 4,
  "Needs Revision": 3,
  Attempted: 2,
  "Synced from GitHub": 1,
};

export function computeDsaAnalytics(
  attempts: DsaAttemptRow[],
  todayIso: string
): {
  dsa: DsaAnalyticsSummary;
  topicBreakdown: DsaTopicMasteryItem[];
  streakHeatmap: StreakHeatmapCell[];
} {
  let totalSolved = 0;
  let activeAttemptedCount = 0;
  let needsRevisionCount = 0;
  let syncedUnverifiedCount = 0;
  let githubImportedCount = 0;
  let manualCount = 0;
  let metadataPendingCount = 0;

  const languageCounts = new Map<string, number>();
  for (const rawAttempt of attempts) {
    if ((rawAttempt.source ?? "manual") === "github") {
      githubImportedCount += 1;
    } else {
      manualCount += 1;
    }
    if (
      rawAttempt.difficulty === null ||
      rawAttempt.difficulty === undefined ||
      rawAttempt.topic === "Metadata Pending" ||
      rawAttempt.metadata_confidence === "pending"
    ) {
      metadataPendingCount += 1;
    }
    const lang = rawAttempt.programming_language?.trim();
    if (lang) {
      languageCounts.set(lang, (languageCounts.get(lang) ?? 0) + 1);
    }
  }

  // Deduplicate manual + GitHub copies representing the same underlying problem
  // while preserving highest verification/solved status (never downgrading Solved).
  const deduplicatedMap = new Map<string, DsaAttemptRow>();
  for (const attempt of attempts) {
    const key = getCanonicalProblemKey(attempt);
    const existing = deduplicatedMap.get(key);
    if (!existing) {
      deduplicatedMap.set(key, attempt);
      continue;
    }
    const existingRank = STATUS_PRIORITY[existing.status] ?? 0;
    const incomingRank = STATUS_PRIORITY[attempt.status] ?? 0;
    if (incomingRank > existingRank) {
      deduplicatedMap.set(key, attempt);
    }
  }
  const uniqueAttempts = Array.from(deduplicatedMap.values());

  const difficultyDistribution = {
    easy: { total: 0, solved: 0 },
    medium: { total: 0, solved: 0 },
    hard: { total: 0, solved: 0 },
  };

  const topicMap = new Map<string, DsaTopicMasteryItem>();
  for (const canonicalTopic of DSA_TOPICS) {
    topicMap.set(canonicalTopic, {
      topic: canonicalTopic,
      totalAttempts: 0,
      solvedCount: 0,
      attemptedCount: 0,
      needsRevisionCount: 0,
      easySolved: 0,
      mediumSolved: 0,
      hardSolved: 0,
      weightedSolvedPoints: 0,
      targetPoints: TOPIC_MASTERY_WEIGHTED_TARGET,
      masteryPercentage: 0,
    });
  }

  const solvedDatesCount = new Map<string, number>();

  for (const attempt of uniqueAttempts) {
    // Only independently verified / manually marked Solved counts as accepted Solved.
    // "Synced from GitHub" indicates a solution exists in git, not verified LeetCode acceptance.
    const isSolved = attempt.status === "Solved";
    if (isSolved) {
      totalSolved += 1;
    } else if (attempt.status === "Attempted") {
      activeAttemptedCount += 1;
    } else if (attempt.status === "Needs Revision") {
      needsRevisionCount += 1;
    } else if (attempt.status === "Synced from GitHub") {
      syncedUnverifiedCount += 1;
    }

    const diffKey = attempt.difficulty?.toLowerCase();
    if (diffKey === "easy" || diffKey === "medium" || diffKey === "hard") {
      difficultyDistribution[diffKey].total += 1;
      if (isSolved) {
        difficultyDistribution[diffKey].solved += 1;
      }
    }

    const topicName = attempt.topic.trim() || "Metadata Pending";
    const entry = topicMap.get(topicName) ?? {
      topic: topicName,
      totalAttempts: 0,
      solvedCount: 0,
      attemptedCount: 0,
      needsRevisionCount: 0,
      easySolved: 0,
      mediumSolved: 0,
      hardSolved: 0,
      weightedSolvedPoints: 0,
      targetPoints: TOPIC_MASTERY_WEIGHTED_TARGET,
      masteryPercentage: 0,
    };

    entry.totalAttempts += 1;
    if (isSolved) {
      entry.solvedCount += 1;
      if (attempt.difficulty === "Easy") {
        entry.easySolved += 1;
        entry.weightedSolvedPoints += 1;
      } else if (attempt.difficulty === "Medium") {
        entry.mediumSolved += 1;
        entry.weightedSolvedPoints += 2;
      } else if (attempt.difficulty === "Hard") {
        entry.hardSolved += 1;
        entry.weightedSolvedPoints += 3;
      }
    } else if (attempt.status === "Attempted") {
      entry.attemptedCount += 1;
    } else if (attempt.status === "Needs Revision") {
      entry.needsRevisionCount += 1;
    }
    entry.masteryPercentage = Math.min(
      100,
      Math.round(
        (entry.weightedSolvedPoints / TOPIC_MASTERY_WEIGHTED_TARGET) * 100
      )
    );
    topicMap.set(topicName, entry);

    if (isSolved) {
      const dateKey = getSolvedDateKey(attempt);
      if (dateKey && dateKey <= todayIso) {
        solvedDatesCount.set(dateKey, (solvedDatesCount.get(dateKey) ?? 0) + 1);
      }
    }
  }

  // Current streak backwards from today (preserving streak if most recent solved day was yesterday)
  const yesterdayIso = addDaysToDateKey(todayIso, -1);
  let streakCursor: string | null = null;
  if (solvedDatesCount.has(todayIso)) {
    streakCursor = todayIso;
  } else if (solvedDatesCount.has(yesterdayIso)) {
    streakCursor = yesterdayIso;
  }

  let currentStreak = 0;
  while (streakCursor && solvedDatesCount.has(streakCursor)) {
    currentStreak += 1;
    streakCursor = addDaysToDateKey(streakCursor, -1);
  }

  // Longest historical streak across distinct solved dates
  const sortedDates = Array.from(solvedDatesCount.keys()).sort();
  let longestStreak = 0;
  let runningStreak = 0;
  let prevDate: string | null = null;
  for (const dateKey of sortedDates) {
    if (prevDate && addDaysToDateKey(prevDate, 1) === dateKey) {
      runningStreak += 1;
    } else {
      runningStreak = 1;
    }
    if (runningStreak > longestStreak) {
      longestStreak = runningStreak;
    }
    prevDate = dateKey;
  }

  const thirtyDaysAgo = addDaysToDateKey(todayIso, -29);
  const activeDaysLast30 = sortedDates.filter(
    (d) => d >= thirtyDaysAgo && d <= todayIso
  ).length;

  // 84-day (12-week) calendar heatmap ending on todayIso
  const streakHeatmap: StreakHeatmapCell[] = [];
  for (let offset = -(HEATMAP_DAYS - 1); offset <= 0; offset += 1) {
    const dateKey = addDaysToDateKey(todayIso, offset);
    const count = solvedDatesCount.get(dateKey) ?? 0;
    streakHeatmap.push({
      date: dateKey,
      count,
      level: getHeatmapLevel(count),
    });
  }

  const topicBreakdown = Array.from(topicMap.values());

  const languageDistribution = Array.from(languageCounts.entries())
    .map(([language, count]) => ({ language, count }))
    .sort((a, b) => b.count - a.count || a.language.localeCompare(b.language));

  return {
    dsa: {
      totalAttempted: uniqueAttempts.length,
      totalSolved,
      activeAttemptedCount,
      needsRevisionCount,
      syncedUnverifiedCount,
      githubImportedCount,
      manualCount,
      metadataPendingCount,
      uniqueProblemsCount: uniqueAttempts.length,
      languageDistribution,
      currentStreak,
      longestStreak,
      activeDaysLast30,
      difficultyDistribution,
    },
    topicBreakdown,
    streakHeatmap,
  };
}

export function computeAptitudeAnalytics(tests: AptitudeTestRow[]): {
  aptitude: AptitudeAnalyticsSummary;
  aptitudeTrend: AptitudeTrendPoint[];
} {
  const validTests = tests.filter((t) => t.total_questions > 0);
  const sortedChronological = [...validTests].sort((a, b) => {
    const da = extractDateKey(a.test_date) ?? "";
    const db = extractDateKey(b.test_date) ?? "";
    return da.localeCompare(db);
  });

  const aptitudeTrend: AptitudeTrendPoint[] = sortedChronological.map((test) => {
    const accuracy = roundTo(
      (test.correct_answers / test.total_questions) * 100,
      1
    );
    const timePerQuestionMinutes = roundTo(
      test.time_taken_minutes / test.total_questions,
      2
    );
    return {
      id: test.id,
      date: extractDateKey(test.test_date) ?? "Undated",
      section: test.section,
      accuracy,
      correctAnswers: test.correct_answers,
      totalQuestions: test.total_questions,
      timeTakenMinutes: test.time_taken_minutes,
      timePerQuestionMinutes,
    };
  });

  const accuracies = aptitudeTrend.map((t) => t.accuracy);
  const totalQuestionsSum = sortedChronological.reduce(
    (acc, t) => acc + t.total_questions,
    0
  );
  const totalTimeSum = sortedChronological.reduce(
    (acc, t) => acc + t.time_taken_minutes,
    0
  );

  const buildSectionSummary = (
    section: AptitudeSection
  ): AptitudeSectionSummary => {
    const points = aptitudeTrend.filter((t) => t.section === section);
    const q = points.reduce((acc, p) => acc + p.totalQuestions, 0);
    const c = points.reduce((acc, p) => acc + p.correctAnswers, 0);
    return {
      section,
      totalTests: points.length,
      averageAccuracy: averageOrNull(
        points.map((p) => p.accuracy),
        1
      ),
      latestAccuracy: points.length > 0 ? points[points.length - 1].accuracy : null,
      totalQuestions: q,
      totalCorrect: c,
    };
  };

  return {
    aptitude: {
      totalTests: validTests.length,
      averageAccuracy: averageOrNull(accuracies, 1),
      latestTestAccuracy:
        aptitudeTrend.length > 0
          ? aptitudeTrend[aptitudeTrend.length - 1].accuracy
          : null,
      averageTimePerQuestionMinutes:
        totalQuestionsSum > 0
          ? roundTo(totalTimeSum / totalQuestionsSum, 2)
          : null,
      sections: {
        quantitative: buildSectionSummary("Quantitative"),
        logical: buildSectionSummary("Logical"),
        verbal: buildSectionSummary("Verbal"),
        mixed: buildSectionSummary("Mixed"),
      },
    },
    aptitudeTrend,
  };
}

export function computeInterviewOverallScore(
  interview: MockInterviewRow
): number | null {
  const dims = [
    interview.problem_solving_score,
    interview.code_quality_score,
    interview.communication_score,
    interview.confidence_score,
  ].filter((v): v is number => typeof v === "number");

  return averageOrNull(dims, 1);
}

function extractArenaTrendPoint(
  session: InterviewArenaSessionRow
): InterviewTrendPoint | null {
  if (session.status !== "completed" || session.overall_score === null) {
    return null;
  }

  const rd = (session.round_data ?? {}) as Record<string, unknown>;
  const getRoundScore = (key: string): number | null => {
    const r = rd[key] as Record<string, unknown> | undefined;
    const ev = r?.evaluation as Record<string, unknown> | undefined;
    return typeof ev?.score === "number" ? ev.score : null;
  };

  const r2 = getRoundScore("round2");
  const r3 = getRoundScore("round3");
  const r4 = getRoundScore("round4");
  const r5 = getRoundScore("round5");

  return {
    id: `arena-${session.id}`,
    date: extractDateKey(session.completed_at ?? session.started_at) ?? "Undated",
    interviewType: "Technical",
    interviewer: "Interview Arena (5-Round AI)",
    overallScore: session.overall_score,
    problemSolving: r2,
    codeQuality:
      r3 !== null && r4 !== null
        ? Math.round((r3 + r4) / 2)
        : r3 ?? r4,
    communication: r5,
    confidence: null,
  };
}

export function computeInterviewAnalytics(
  interviews: MockInterviewRow[],
  arenaSessions: InterviewArenaSessionRow[] = []
): {
  interviews: InterviewAnalyticsSummary;
  interviewTrend: InterviewTrendPoint[];
} {
  const regularPoints: InterviewTrendPoint[] = interviews.map((item) => ({
    id: item.id,
    date: extractDateKey(item.interview_date) ?? "Undated",
    interviewType: item.interview_type,
    interviewer: item.interviewer,
    overallScore: computeInterviewOverallScore(item),
    problemSolving: item.problem_solving_score,
    codeQuality: item.code_quality_score,
    communication: item.communication_score,
    confidence: item.confidence_score,
  }));

  const arenaPoints = arenaSessions
    .map(extractArenaTrendPoint)
    .filter((p): p is InterviewTrendPoint => p !== null);

  const interviewTrend = [...regularPoints, ...arenaPoints].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const overallScores = interviewTrend
    .map((i) => i.overallScore)
    .filter((v): v is number => v !== null);

  const latestInterviewScore =
    overallScores.length > 0 ? overallScores[overallScores.length - 1] : null;
  let scoreDelta: number | null = null;
  if (overallScores.length >= 2 && latestInterviewScore !== null) {
    const precedingAvg = averageOrNull(overallScores.slice(0, -1), 1);
    if (precedingAvg !== null) {
      scoreDelta = roundTo(latestInterviewScore - precedingAvg, 1);
    }
  }

  const pickNums = (
    selector: (p: InterviewTrendPoint) => number | null
  ): number[] =>
    interviewTrend.map(selector).filter((v): v is number => v !== null);

  return {
    interviews: {
      totalInterviews: interviewTrend.length,
      averageOverallScore: averageOrNull(overallScores, 1),
      averageProblemSolving: averageOrNull(
        pickNums((i) => i.problemSolving),
        1
      ),
      averageCodeQuality: averageOrNull(
        pickNums((i) => i.codeQuality),
        1
      ),
      averageCommunication: averageOrNull(
        pickNums((i) => i.communication),
        1
      ),
      averageConfidence: averageOrNull(
        pickNums((i) => i.confidence),
        1
      ),
      latestInterviewScore,
      scoreDelta,
    },
    interviewTrend,
  };
}

export function computeProjectAnalytics(
  projects: ProjectRow[],
  skills: StudentSkillRow[]
): ProjectAnalyticsSummary {
  const totalProjects = projects.length;
  const completedProjects = projects.filter(
    (p) => p.status === "Completed"
  ).length;
  const inProgressProjects = totalProjects - completedProjects;
  const completionPercentage =
    totalProjects > 0 ? Math.round((completedProjects / totalProjects) * 100) : 0;

  const techCounts = new Map<string, number>();
  for (const project of projects) {
    for (const tech of project.tech_stack ?? []) {
      const cleaned = tech.trim();
      if (!cleaned) continue;
      techCounts.set(cleaned, (techCounts.get(cleaned) ?? 0) + 1);
    }
  }
  for (const skill of skills) {
    const cleaned = skill.skill_name.trim();
    if (!cleaned) continue;
    techCounts.set(cleaned, (techCounts.get(cleaned) ?? 0) + 1);
  }

  const techCoverage = Array.from(techCounts.entries())
    .map(([technology, count]) => ({ technology, count }))
    .sort((a, b) => b.count - a.count || a.technology.localeCompare(b.technology))
    .slice(0, 12);

  return {
    totalProjects,
    completedProjects,
    inProgressProjects,
    completionPercentage,
    skillsCount: skills.length,
    techCoverage,
  };
}

export function computeGoalAnalytics(
  goals: GoalRow[],
  todayIso: string
): GoalAnalyticsSummary {
  let activeGoals = 0;
  let completedGoals = 0;
  let overdueGoals = 0;

  const items: GoalProgressItem[] = goals.map((goal) => {
    const overdue = isGoalPastDeadline(goal.deadline, goal.status, todayIso);
    const effectiveStatus =
      goal.status === "Completed"
        ? "Completed"
        : overdue
        ? "Overdue"
        : goal.status;

    if (effectiveStatus === "Completed") completedGoals += 1;
    else if (effectiveStatus === "Overdue") overdueGoals += 1;
    else activeGoals += 1;

    const progressPercentage =
      goal.target_value > 0
        ? Math.min(
            100,
            Math.round((goal.current_value / goal.target_value) * 100)
          )
        : 0;

    return {
      id: goal.id,
      title: goal.title,
      category: goal.category,
      currentValue: goal.current_value,
      targetValue: goal.target_value,
      progressPercentage,
      deadline: goal.deadline,
      effectiveStatus,
    };
  });

  const overallProgressPercentage =
    items.length > 0
      ? Math.round(
          items.reduce((acc, g) => acc + g.progressPercentage, 0) / items.length
        )
      : 0;

  return {
    totalGoals: goals.length,
    activeGoals,
    completedGoals,
    overdueGoals,
    overallProgressPercentage,
    items,
  };
}

function detectInterviewDimensionWeakness(
  trend: InterviewTrendPoint[],
  dimension: "Communication" | "Problem Solving",
  pick: (p: InterviewTrendPoint) => number | null
): WeakAreaFlag | null {
  const scores = trend.map(pick).filter((v): v is number => v !== null);
  if (scores.length < 2) {
    return null;
  }

  const latest = scores[scores.length - 1];
  const latestTwoAvg = averageOrNull(scores.slice(-2), 1);
  const precedingAvg = averageOrNull(scores.slice(0, -1), 1);

  const belowThreshold = latestTwoAvg !== null && latestTwoAvg < 65;
  const declinedBy10 =
    precedingAvg !== null && precedingAvg - latest >= 10;

  if (!belowThreshold && !declinedBy10) {
    return null;
  }

  const reasons: string[] = [];
  if (belowThreshold && latestTwoAvg !== null) {
    reasons.push(
      `Latest two sessions average ${latestTwoAvg}/100 (below the 65 benchmark).`
    );
  }
  if (declinedBy10 && precedingAvg !== null) {
    const drop = roundTo(precedingAvg - latest, 1);
    reasons.push(
      `Latest score (${latest}/100) declined by ${drop} points compared with the preceding average (${precedingAvg}/100).`
    );
  }

  return {
    id: `interview-${dimension.toLowerCase().replace(/\s+/g, "-")}`,
    area: `Mock Interview — ${dimension}`,
    module: "interviews",
    reason: reasons.join(" "),
    supportingMetric:
      latestTwoAvg !== null
        ? `Last 2 avg: ${latestTwoAvg}/100 · Latest: ${latest}/100`
        : `Latest: ${latest}/100`,
    suggestedAction:
      dimension === "Communication"
        ? "Practice structured think-aloud walkthroughs and STAR behavioral framing in upcoming mock interviews."
        : "Break problems into brute-force to optimal complexity steps and verify edge cases before coding.",
    severity:
      (latestTwoAvg !== null && latestTwoAvg < 55) || declinedBy10
        ? "Needs Improvement"
        : "Attention",
    href: "/student/interviews",
  };
}

export function detectWeakAreas(params: {
  dsa: DsaAnalyticsSummary;
  topicBreakdown: DsaTopicMasteryItem[];
  interviewTrend: InterviewTrendPoint[];
  aptitude: AptitudeAnalyticsSummary;
  goals: GoalAnalyticsSummary;
}): WeakAreaFlag[] {
  const flags: WeakAreaFlag[] = [];

  // 1. DSA Weak Areas (only evaluate when the student has logged DSA activity)
  if (params.dsa.totalAttempted > 0) {
    for (const topic of params.topicBreakdown) {
      if (topic.topic === "Metadata Pending") {
        continue;
      }
      // Avoid flagging completely unstarted canonical topics until the student has meaningful overall volume (>= 5 attempts)
      const isAttemptedTopic = topic.totalAttempts > 0;
      const shouldEvaluateUnstarted = params.dsa.totalAttempted >= 5;
      if (!isAttemptedTopic && !shouldEvaluateUnstarted) {
        continue;
      }

      const lowSolved = topic.solvedCount < 3;
      const revisionRatio =
        topic.totalAttempts > 0
          ? topic.needsRevisionCount / topic.totalAttempts
          : 0;
      const highRevision = topic.totalAttempts > 0 && revisionRatio >= 0.4;

      if (!lowSolved && !highRevision) {
        continue;
      }

      const reasons: string[] = [];
      if (highRevision) {
        reasons.push(
          `${Math.round(revisionRatio * 100)}% of attempts (${topic.needsRevisionCount}/${topic.totalAttempts}) are marked Needs Revision.`
        );
      }
      if (lowSolved) {
        reasons.push(
          topic.totalAttempts === 0
            ? "No problems attempted or solved in this core topic yet."
            : `Only ${topic.solvedCount} solved problem${topic.solvedCount === 1 ? "" : "s"} (target: at least 3 solved).`
        );
      }

      flags.push({
        id: `dsa-${topic.topic.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        area: `DSA — ${topic.topic}`,
        module: "dsa",
        reason: reasons.join(" "),
        supportingMetric: `${topic.solvedCount} solved / ${topic.totalAttempts} logged · ${topic.masteryPercentage}% mastery`,
        suggestedAction: highRevision
          ? `Re-solve the ${topic.needsRevisionCount} revision problem${topic.needsRevisionCount === 1 ? "" : "s"} in ${topic.topic} without hints.`
          : `Solve ${Math.max(1, 3 - topic.solvedCount)} Easy/Medium problem${3 - topic.solvedCount === 1 ? "" : "s"} in ${topic.topic}.`,
        severity:
          highRevision || (isAttemptedTopic && topic.solvedCount === 0)
            ? "Needs Improvement"
            : "Attention",
        href: "/student/dsa",
      });
    }
  }

  // 2. Interview Weak Areas (Communication & Problem Solving)
  const commFlag = detectInterviewDimensionWeakness(
    params.interviewTrend,
    "Communication",
    (p) => p.communication
  );
  if (commFlag) flags.push(commFlag);

  const psFlag = detectInterviewDimensionWeakness(
    params.interviewTrend,
    "Problem Solving",
    (p) => p.problemSolving
  );
  if (psFlag) flags.push(psFlag);

  // 3. Aptitude Weak Areas (latest recorded accuracy < 60% per section)
  const sectionEntries: AptitudeSectionSummary[] = [
    params.aptitude.sections.quantitative,
    params.aptitude.sections.logical,
    params.aptitude.sections.verbal,
    params.aptitude.sections.mixed,
  ];
  for (const sec of sectionEntries) {
    if (sec.latestAccuracy !== null && sec.latestAccuracy < 60) {
      flags.push({
        id: `aptitude-${sec.section.toLowerCase()}`,
        area: `Aptitude — ${sec.section}`,
        module: "aptitude",
        reason: `Latest ${sec.section} test accuracy is ${sec.latestAccuracy}% (below 60% benchmark).`,
        supportingMetric: `Latest: ${sec.latestAccuracy}% · Avg: ${sec.averageAccuracy ?? sec.latestAccuracy}%`,
        suggestedAction: `Complete a timed ${sec.section} practice set and review missed question patterns.`,
        severity: sec.latestAccuracy < 45 ? "Needs Improvement" : "Attention",
        href: "/student/aptitude",
      });
    }
  }

  // 4. Overdue Goal Warnings
  for (const goal of params.goals.items) {
    if (goal.effectiveStatus === "Overdue") {
      flags.push({
        id: `goal-${goal.id}`,
        area: `Goal — ${goal.title}`,
        module: "goals",
        reason: `Deadline (${goal.deadline}) has passed with ${goal.progressPercentage}% completion.`,
        supportingMetric: `${goal.currentValue}/${goal.targetValue} completed · Due ${goal.deadline}`,
        suggestedAction:
          "Update progress on remaining milestones or adjust the target deadline realistically.",
        severity: "Needs Improvement",
        href: "/student/goals",
      });
    }
  }

  // Prioritize Needs Improvement before Attention
  return flags.sort((a, b) => {
    if (a.severity === b.severity) return 0;
    return a.severity === "Needs Improvement" ? -1 : 1;
  });
}

export function generateRecommendations(params: {
  dsa: DsaAnalyticsSummary;
  topicBreakdown: DsaTopicMasteryItem[];
  interviews: InterviewAnalyticsSummary;
  aptitude: AptitudeAnalyticsSummary;
  projects: ProjectAnalyticsSummary;
  goals: GoalAnalyticsSummary;
  weakAreas: WeakAreaFlag[];
}): RecommendationItem[] {
  const recs: RecommendationItem[] = [];
  const addedIds = new Set<string>();

  const pushRec = (rec: RecommendationItem) => {
    if (!addedIds.has(rec.id)) {
      addedIds.add(rec.id);
      recs.push(rec);
    }
  };

  const hasAnyRecords =
    params.dsa.totalAttempted > 0 ||
    params.interviews.totalInterviews > 0 ||
    params.aptitude.totalTests > 0 ||
    params.projects.totalProjects > 0 ||
    params.goals.totalGoals > 0;

  if (!hasAnyRecords) {
    pushRec({
      id: "onboarding-start",
      title: "Log your baseline DSA and profile records",
      explanation:
        "No preparation activity has been recorded yet. Logging your first few DSA problems and projects unlocks topic mastery, streak tracking, and weak-area diagnostics.",
      supportingEvidence: "0 preparation entries recorded across modules",
      priority: "High",
      suggestedAction:
        "Start by logging 2–3 recent DSA problems in the DSA Tracker.",
      href: "/student/dsa",
      moduleLabel: "DSA Tracker",
    });
    return recs;
  }

  // Revision recommendation
  if (params.dsa.needsRevisionCount >= 2) {
    pushRec({
      id: "dsa-revision-session",
      title: "Schedule a focused DSA revision session",
      explanation:
        "Several logged problems are flagged for revision. Re-solving them cleanly strengthens pattern recall under timed interview pressure.",
      supportingEvidence: `${params.dsa.needsRevisionCount} problems currently marked Needs Revision`,
      priority: "High",
      suggestedAction:
        "Revisit your Needs Revision queue and update solved problems once verified.",
      href: "/student/dsa",
      moduleLabel: "DSA Tracker",
    });
  }

  // Specific weak DSA topic recommendation (prioritizing Dynamic Programming if weak)
  const dpTopic = params.topicBreakdown.find(
    (t) => t.topic === "Dynamic Programming"
  );
  const weakDsaFlags = params.weakAreas.filter((w) => w.module === "dsa");
  if (dpTopic && dpTopic.masteryPercentage < 40 && params.dsa.totalAttempted > 0) {
    pushRec({
      id: "dsa-dp-foundation",
      title: "Build Dynamic Programming mastery with progressive problems",
      explanation:
        "Dynamic Programming mastery is still developing. Practicing 1D state transitions before 2D DP tables accelerates pattern recognition.",
      supportingEvidence: `Dynamic Programming: ${dpTopic.solvedCount} solved (${dpTopic.masteryPercentage}% mastery)`,
      priority: "High",
      suggestedAction:
        "Solve 3 beginner and intermediate Dynamic Programming problems this week.",
      href: "/student/dsa",
      moduleLabel: "DSA Tracker",
    });
  } else if (weakDsaFlags.length > 0) {
    const firstWeak = weakDsaFlags[0];
    pushRec({
      id: "dsa-weak-topic-focus",
      title: `Strengthen ${firstWeak.area.replace("DSA — ", "")}`,
      explanation:
        "Targeted practice in low-coverage topics prevents unexpected gaps during technical screening rounds.",
      supportingEvidence: firstWeak.supportingMetric,
      priority: "Medium",
      suggestedAction: firstWeak.suggestedAction,
      href: "/student/dsa",
      moduleLabel: "DSA Tracker",
    });
  }

  // Consistency / Streak recommendation
  if (params.dsa.totalAttempted > 0 && params.dsa.currentStreak === 0) {
    pushRec({
      id: "dsa-consistency-target",
      title: "Rebuild daily DSA solving consistency",
      explanation:
        "Your current solving streak is 0 days. Short, consistent daily sessions retain algorithmic patterns better than irregular cramming.",
      supportingEvidence: `Current streak: 0 days · Active days (last 30d): ${params.dsa.activeDaysLast30}`,
      priority: "Medium",
      suggestedAction:
        "Solve at least 1 Easy or Medium problem today to restart your streak.",
      href: "/student/dsa",
      moduleLabel: "DSA Tracker",
    });
  }

  // Mock Interview recommendation
  const interviewWeak = params.weakAreas.find((w) => w.module === "interviews");
  if (interviewWeak) {
    pushRec({
      id: "interview-practice",
      title: `Improve ${interviewWeak.area.replace("Mock Interview — ", "")} in mock rounds`,
      explanation:
        "Recent mock interview rubric scores indicate room to sharpen structured explanation and problem breakdown.",
      supportingEvidence: interviewWeak.supportingMetric,
      priority: "High",
      suggestedAction: interviewWeak.suggestedAction,
      href: "/student/interviews",
      moduleLabel: "Mock Interviews",
    });
  } else if (params.interviews.totalInterviews === 0) {
    pushRec({
      id: "interview-first-session",
      title: "Record your first mock interview evaluation",
      explanation:
        "No mock interview assessments are logged yet. Baseline scores across problem solving, code quality, communication, and confidence help surface blind spots early.",
      supportingEvidence: "0 mock interviews recorded",
      priority: "Medium",
      suggestedAction:
        "Log a Technical or HR mock round with dimension scores.",
      href: "/student/interviews",
      moduleLabel: "Mock Interviews",
    });
  }

  // Aptitude recommendation
  const aptitudeWeak = params.weakAreas.find((w) => w.module === "aptitude");
  if (aptitudeWeak) {
    pushRec({
      id: "aptitude-section-drill",
      title: `Run timed drills for ${aptitudeWeak.area.replace("Aptitude — ", "")}`,
      explanation:
        "Online assessment cutoffs rely on both accuracy and speed. Focused section drills raise pass consistency.",
      supportingEvidence: aptitudeWeak.supportingMetric,
      priority: "High",
      suggestedAction: aptitudeWeak.suggestedAction,
      href: "/student/aptitude",
      moduleLabel: "Aptitude",
    });
  } else if (
    params.aptitude.averageAccuracy !== null &&
    params.aptitude.averageAccuracy < 75
  ) {
    pushRec({
      id: "aptitude-accuracy-lift",
      title: "Push average aptitude accuracy above 75%",
      explanation:
        "Your aptitude accuracy is solidifying; trimming careless errors under timed conditions improves screening margins.",
      supportingEvidence: `Average accuracy: ${params.aptitude.averageAccuracy}% across ${params.aptitude.totalTests} tests`,
      priority: "Low",
      suggestedAction:
        "Take one 25-minute Mixed aptitude test and review missed questions.",
      href: "/student/aptitude",
      moduleLabel: "Aptitude",
    });
  }

  // Project & Goal recommendation
  if (params.goals.overdueGoals > 0) {
    pushRec({
      id: "goals-overdue-recovery",
      title: "Address overdue preparation goals",
      explanation:
        "One or more deadlines have passed without reaching target milestones. Re-scoping or dedicating focused blocks keeps your semester plan credible.",
      supportingEvidence: `${params.goals.overdueGoals} overdue goal${params.goals.overdueGoals === 1 ? "" : "s"} out of ${params.goals.totalGoals}`,
      priority: "High",
      suggestedAction:
        "Review overdue milestones and log recent progress or update target dates.",
      href: "/student/goals",
      moduleLabel: "Goals",
    });
  } else if (params.projects.inProgressProjects > 0) {
    pushRec({
      id: "projects-finish-in-progress",
      title: "Finish in-progress portfolio projects",
      explanation:
        "Completed, deployed projects with clean repositories carry stronger weight in technical resume reviews than unfinished builds.",
      supportingEvidence: `${params.projects.inProgressProjects} in-progress project${params.projects.inProgressProjects === 1 ? "" : "s"} (${params.projects.completionPercentage}% complete)`,
      priority: "Medium",
      suggestedAction:
        "Finalize documentation and deployment links for your active project.",
      href: "/student/projects",
      moduleLabel: "Projects",
    });
  }

  const priorityRank: Record<RecommendationItem["priority"], number> = {
    High: 0,
    Medium: 1,
    Low: 2,
  };

  return recs.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
}

function buildRecentActivity(dataset: StudentAnalyticsDataset): RecentActivityItem[] {
  const items: RecentActivityItem[] = [];

  for (const dsa of dataset.dsaAttempts) {
    const date = getSolvedDateKey(dsa);
    if (!date) continue;
    items.push({
      id: `dsa-${dsa.id}`,
      module: "dsa",
      moduleLabel: "DSA Tracker",
      title: dsa.title,
      detail: `${dsa.topic} · ${dsa.difficulty} · ${dsa.status}`,
      date,
      href: "/student/dsa",
    });
  }

  for (const project of dataset.projects) {
    const date = extractDateKey(project.created_at);
    if (!date) continue;
    items.push({
      id: `project-${project.id}`,
      module: "projects",
      moduleLabel: "Projects",
      title: project.title,
      detail: `${project.status}${
        project.tech_stack && project.tech_stack.length > 0
          ? ` · ${project.tech_stack.slice(0, 3).join(", ")}`
          : ""
      }`,
      date,
      href: "/student/projects",
    });
  }

  for (const interview of dataset.mockInterviews) {
    const date = extractDateKey(interview.interview_date);
    if (!date) continue;
    const score = computeInterviewOverallScore(interview);
    items.push({
      id: `interview-${interview.id}`,
      module: "interviews",
      moduleLabel: "Mock Interviews",
      title: `${interview.interview_type} Interview`,
      detail: `${interview.interviewer || "Mock Panel"}${
        score !== null ? ` · Overall ${score}/100` : ""
      }`,
      date,
      href: "/student/interviews",
    });
  }

  for (const test of dataset.aptitudeTests) {
    const date = extractDateKey(test.test_date);
    if (!date || test.total_questions <= 0) continue;
    const acc = roundTo((test.correct_answers / test.total_questions) * 100, 1);
    items.push({
      id: `aptitude-${test.id}`,
      module: "aptitude",
      moduleLabel: "Aptitude",
      title: `${test.section} Aptitude Test`,
      detail: `${test.correct_answers}/${test.total_questions} correct (${acc}%) · ${test.time_taken_minutes} min`,
      date,
      href: "/student/aptitude",
    });
  }

  for (const goal of dataset.goals) {
    const date = extractDateKey(goal.deadline);
    if (!date) continue;
    items.push({
      id: `goal-${goal.id}`,
      module: "goals",
      moduleLabel: "Goals",
      title: goal.title,
      detail: `${goal.category} · ${goal.current_value}/${goal.target_value} · ${goal.status}`,
      date,
      href: "/student/goals",
    });
  }

  for (const session of dataset.arenaSessions ?? []) {
    if (session.status !== "completed" || session.overall_score === null) {
      continue;
    }
    const date = extractDateKey(session.completed_at ?? session.started_at);
    if (!date) continue;
    items.push({
      id: `arena-${session.id}`,
      module: "arena",
      moduleLabel: "Interview Arena",
      title: "5-Round AI Placement Simulation",
      detail: `Completed assessment · Overall ${session.overall_score}/100`,
      date,
      href: "/student/interview-arena",
    });
  }

  return items
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);
}

export function buildPlacementDashboardAnalytics(
  dataset: StudentAnalyticsDataset
): PlacementDashboardAnalytics {
  const todayIso = extractDateKey(dataset.todayIso) ?? getTodayIsoDate();

  const { dsa, topicBreakdown, streakHeatmap } = computeDsaAnalytics(
    dataset.dsaAttempts,
    todayIso
  );
  const { aptitude, aptitudeTrend } = computeAptitudeAnalytics(
    dataset.aptitudeTests
  );
  const { interviews, interviewTrend } = computeInterviewAnalytics(
    dataset.mockInterviews,
    dataset.arenaSessions ?? []
  );
  const projects = computeProjectAnalytics(dataset.projects, dataset.skills);
  const goals = computeGoalAnalytics(dataset.goals, todayIso);

  const weakAreas = detectWeakAreas({
    dsa,
    topicBreakdown,
    interviewTrend,
    aptitude,
    goals,
  });

  const recommendations = generateRecommendations({
    dsa,
    topicBreakdown,
    interviews,
    aptitude,
    projects,
    goals,
    weakAreas,
  });

  const recentActivity = buildRecentActivity(dataset);

  const completedArenaCount = (dataset.arenaSessions ?? []).filter(
    (s) => s.status === "completed"
  ).length;

  const totalRecords =
    dataset.skills.length +
    dataset.dsaAttempts.length +
    dataset.projects.length +
    dataset.mockInterviews.length +
    completedArenaCount +
    dataset.aptitudeTests.length +
    dataset.goals.length;

  return {
    generatedAtDate: todayIso,
    profileMeta: {
      fullName:
        dataset.profile?.full_name ??
        dataset.profile?.email?.split("@")[0] ??
        "Student",
      department: dataset.profile?.department ?? null,
      graduationYear: dataset.profile?.graduation_year ?? null,
      cgpa:
        dataset.profile?.cgpa !== null && dataset.profile?.cgpa !== undefined
          ? Number(dataset.profile.cgpa)
          : null,
      targetRole: dataset.profile?.target_role ?? null,
      updatedAt: dataset.profile?.updated_at ?? null,
    },
    kpis: {
      dsaSolved: dsa.totalSolved,
      dsaTotalAttempted: dsa.totalAttempted,
      dsaNeedsRevision: dsa.needsRevisionCount,
      currentStreak: dsa.currentStreak,
      averageAptitudeAccuracy: aptitude.averageAccuracy,
      aptitudeTestsCount: aptitude.totalTests,
      averageInterviewScore: interviews.averageOverallScore,
      interviewsCount: interviews.totalInterviews,
      interviewScoreDelta: interviews.scoreDelta,
      projectCompletionPercentage: projects.completionPercentage,
      completedProjects: projects.completedProjects,
      totalProjects: projects.totalProjects,
      activeGoals: goals.activeGoals,
      overdueGoals: goals.overdueGoals,
      totalRecords,
    },
    dsa,
    aptitude,
    interviews,
    projects,
    goals,
    topicBreakdown,
    streakHeatmap,
    interviewTrend,
    aptitudeTrend,
    weakAreas,
    recommendations,
    recentActivity,
  };
}
