import {
  computeAptitudeAnalytics,
  computeDsaAnalytics,
  computeGoalAnalytics,
  computeInterviewAnalytics,
  computeProjectAnalytics,
  extractDateKey,
  getTodayIsoDate,
} from "../analytics";
import { buildCareerDnaReport } from "../career-dna";
import type {
  InterventionPriority,
  PriorityIntervention,
  RecoveryActionItem,
  RiskCategory,
  RiskDimensionAssessment,
  RiskDimensionCategory,
  RiskRecoveryDataset,
  RiskRecoveryReport,
} from "./types";

export * from "./types";

const MS_PER_DAY = 86_400_000;

export function classifyRiskScore(score: number): RiskCategory {
  if (score >= 75) return "Critical";
  if (score >= 50) return "High";
  if (score >= 25) return "Moderate";
  return "Low";
}

function classifyDimensionRisk(score: number | null): RiskDimensionCategory {
  if (score === null) return "Insufficient Data";
  return classifyRiskScore(score);
}

function clampRisk(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function daysBetween(olderDateKey: string | null, newerDateKey: string): number | null {
  if (!olderDateKey) return null;
  const olderMs = Date.parse(`${olderDateKey}T00:00:00Z`);
  const newerMs = Date.parse(`${newerDateKey}T00:00:00Z`);
  if (Number.isNaN(olderMs) || Number.isNaN(newerMs)) return null;
  return Math.max(0, Math.floor((newerMs - olderMs) / MS_PER_DAY));
}

function findLatestDate(dates: Array<string | null | undefined>): string | null {
  let latest: string | null = null;
  for (const raw of dates) {
    const key = extractDateKey(raw);
    if (!key) continue;
    if (!latest || key > latest) {
      latest = key;
    }
  }
  return latest;
}

function computeFreshnessPenalty(days: number | null, maxPenalty: number): number {
  if (days === null) return Math.round(maxPenalty * 0.5);
  if (days <= 3) return 0;
  if (days <= 7) return Math.round(maxPenalty * 0.35);
  if (days <= 14) return Math.round(maxPenalty * 0.7);
  return maxPenalty;
}

export function buildRiskRecoveryReport(
  dataset: RiskRecoveryDataset
): RiskRecoveryReport {
  const todayIso = extractDateKey(dataset.todayIso) ?? getTodayIsoDate();

  const dsaAnalytics = computeDsaAnalytics(dataset.dsaAttempts, todayIso);
  const aptitudeAnalytics = computeAptitudeAnalytics(dataset.aptitudeTests);
  const interviewAnalytics = computeInterviewAnalytics(
    dataset.mockInterviews,
    dataset.arenaSessions ?? []
  );
  const projectAnalytics = computeProjectAnalytics(
    dataset.projects,
    dataset.skills
  );
  const goalAnalytics = computeGoalAnalytics(dataset.goals, todayIso);
  const careerDna = buildCareerDnaReport({ ...dataset, todayIso });

  // Identify the student's target role (explicit preference -> profile target_role -> top Career DNA role)
  const preferredRoleNames = [
    ...(dataset.preferences?.preferred_roles ?? []),
    ...(dataset.profile?.target_role ? [dataset.profile.target_role] : []),
  ].map((r) => r.toLowerCase().trim());

  const targetRole =
    careerDna.allRoles.find((r) =>
      preferredRoleNames.some(
        (pref) =>
          pref === r.roleId.toLowerCase() ||
          pref === r.roleName.toLowerCase() ||
          pref === r.shortTitle.toLowerCase()
      )
    ) ?? careerDna.topMatches[0];

  // --------------------------------------------------------------------------
  // Dimension A: DSA Preparation Risk (weight 0.24)
  // --------------------------------------------------------------------------
  const lastDsaDate = findLatestDate(
    dataset.dsaAttempts.map((a) => extractDateKey(a.solved_at) ?? extractDateKey(a.created_at))
  );
  const daysSinceDsa = daysBetween(lastDsaDate, todayIso);
  let dsaRisk: number | null = null;
  const dsaEvidence: string[] = [];
  let dsaExplanation =
    "No DSA attempts logged yet. Log initial problems to establish a problem-solving risk baseline.";

  if (dsaAnalytics.dsa.totalAttempted > 0) {
    const solvedDeficit =
      Math.max(0, 1 - dsaAnalytics.dsa.totalSolved / 20) * 40;
    const topicsWith2Solved = dsaAnalytics.topicBreakdown.filter(
      (t) => t.solvedCount >= 2
    ).length;
    const breadthRisk = Math.max(0, 1 - topicsWith2Solved / 4) * 25;
    const revisionRatio =
      dsaAnalytics.dsa.needsRevisionCount / dsaAnalytics.dsa.totalAttempted;
    const revisionRisk = Math.min(20, (revisionRatio / 0.45) * 20);
    const freshnessRisk = computeFreshnessPenalty(daysSinceDsa, 15);

    dsaRisk = clampRisk(
      solvedDeficit + breadthRisk + revisionRisk + freshnessRisk
    );
    dsaEvidence.push(
      `${dsaAnalytics.dsa.totalSolved} solved / ${dsaAnalytics.dsa.totalAttempted} attempted`,
      `${topicsWith2Solved} topics with >= 2 solved`,
      `${dsaAnalytics.dsa.needsRevisionCount} marked Needs Revision`,
      daysSinceDsa !== null
        ? `Last DSA activity ${daysSinceDsa} day(s) ago`
        : "No dated activity"
    );
    dsaExplanation = `DSA risk is ${dsaRisk}/100 based on ${dsaAnalytics.dsa.totalSolved} solved problems, ${topicsWith2Solved} core topics with >=2 solutions, ${Math.round(
      revisionRatio * 100
    )}% revision load, and ${
      daysSinceDsa !== null ? `${daysSinceDsa}d since last activity` : "undated logs"
    }.`;
  }

  // --------------------------------------------------------------------------
  // Dimension B: Technical Skill Risk (weight 0.18)
  // Evaluates student_skills + projects ONLY (no double-counting DSA/Aptitude).
  // --------------------------------------------------------------------------
  const lastProjectDate = findLatestDate(
    dataset.projects.map((p) => p.created_at)
  );
  const lastSkillDate = findLatestDate(
    dataset.skills.map((s) => s.created_at)
  );
  const lastTechDate = findLatestDate([lastProjectDate, lastSkillDate]);
  const daysSinceTech = daysBetween(lastTechDate, todayIso);
  let techRisk: number | null = null;
  const techEvidence: string[] = [];
  let techExplanation =
    "No technical skills or projects recorded yet. Add skills and projects to evaluate technical readiness.";

  if (dataset.projects.length > 0 || dataset.skills.length > 0) {
    const reqTotal = Math.max(
      1,
      (targetRole?.demonstratedMatches.length ?? 0) +
        (targetRole?.selfReportedMatches.length ?? 0) +
        (targetRole?.missingRequiredSkills.length ?? 0)
    );
    const missingReqCount = targetRole?.missingRequiredSkills.length ?? 0;
    const missingSkillRisk = (missingReqCount / reqTotal) * 45;

    const demonstratedCount =
      careerDna.evidenceClassification.demonstratedSkills.length;
    const selfOnlyCount =
      careerDna.evidenceClassification.selfReportedSkills.length;
    const totalSkillSurface = demonstratedCount + selfOnlyCount;
    const unverifiedRatio =
      totalSkillSurface > 0 ? selfOnlyCount / totalSkillSurface : 0;
    const unverifiedRisk = unverifiedRatio * 25;

    const weightedProjects =
      projectAnalytics.completedProjects +
      projectAnalytics.inProgressProjects * 0.5;
    const projectExperienceRisk = Math.max(0, 1 - weightedProjects / 2) * 30;

    techRisk = clampRisk(missingSkillRisk + unverifiedRisk + projectExperienceRisk);
    techEvidence.push(
      `${demonstratedCount} project-demonstrated skills`,
      `${selfOnlyCount} self-reported skills awaiting project proof`,
      `${projectAnalytics.completedProjects} completed, ${projectAnalytics.inProgressProjects} in-progress projects`,
      `${missingReqCount} missing required skills for ${targetRole?.shortTitle ?? "target role"}`
    );
    techExplanation = `Technical risk is ${techRisk}/100 reflecting ${missingReqCount} missing required ${
      targetRole?.shortTitle ?? "role"
    } skills, ${selfOnlyCount} unverified profile skills, and ${projectAnalytics.completedProjects} completed project(s).`;
  }

  // --------------------------------------------------------------------------
  // Dimension C: Aptitude Risk (weight 0.14)
  // --------------------------------------------------------------------------
  const lastAptitudeDate = findLatestDate(
    dataset.aptitudeTests.map((t) => t.test_date)
  );
  const daysSinceAptitude = daysBetween(lastAptitudeDate, todayIso);
  let aptitudeRisk: number | null = null;
  const aptitudeEvidence: string[] = [];
  let aptitudeExplanation =
    "No aptitude tests recorded yet. Complete timed Quantitative, Logical, or Verbal drills to measure screening readiness.";

  if (aptitudeAnalytics.aptitude.averageAccuracy !== null) {
    const avg = aptitudeAnalytics.aptitude.averageAccuracy;
    const accuracyDeficit =
      avg >= 75 ? 0 : Math.min(50, ((75 - avg) / 45) * 50);

    const sectionList = [
      aptitudeAnalytics.aptitude.sections.quantitative,
      aptitudeAnalytics.aptitude.sections.logical,
      aptitudeAnalytics.aptitude.sections.verbal,
      aptitudeAnalytics.aptitude.sections.mixed,
    ];
    const weakSections = sectionList
      .filter((s) => s.latestAccuracy !== null && s.latestAccuracy < 60)
      .map((s) => s.section);
    const weakSectionRisk = Math.min(25, weakSections.length * 12);

    let declineRisk = 0;
    const trend = aptitudeAnalytics.aptitudeTrend;
    if (trend.length >= 2) {
      const latestAcc = trend[trend.length - 1].accuracy;
      const precedingAvg =
        trend.slice(0, -1).reduce((a, b) => a + b.accuracy, 0) /
        (trend.length - 1);
      if (precedingAvg - latestAcc >= 10) declineRisk = 15;
      else if (precedingAvg - latestAcc >= 5) declineRisk = 8;
    }

    const volumeAndFreshness =
      (aptitudeAnalytics.aptitude.totalTests < 3 ? 6 : 0) +
      (daysSinceAptitude !== null && daysSinceAptitude > 21 ? 4 : 0);

    aptitudeRisk = clampRisk(
      accuracyDeficit + weakSectionRisk + declineRisk + volumeAndFreshness
    );
    aptitudeEvidence.push(
      `Average accuracy: ${avg}% across ${aptitudeAnalytics.aptitude.totalTests} tests`,
      weakSections.length > 0
        ? `Weak sections (<60%): ${weakSections.join(", ")}`
        : "No sections below 60%",
      lastAptitudeDate ? `Last test: ${lastAptitudeDate}` : "Undated tests"
    );
    aptitudeExplanation = `Aptitude risk is ${aptitudeRisk}/100 based on ${avg}% average accuracy${
      weakSections.length > 0
        ? ` and low latest accuracy in ${weakSections.join(", ")}`
        : ""
    }.`;
  }

  // --------------------------------------------------------------------------
  // Dimension D: Interview Readiness Risk (weight 0.16)
  // --------------------------------------------------------------------------
  const lastInterviewDate = findLatestDate(
    dataset.mockInterviews.map((m) => m.interview_date)
  );
  const daysSinceInterview = daysBetween(lastInterviewDate, todayIso);
  let interviewRisk: number | null = null;
  const interviewEvidence: string[] = [];
  let interviewExplanation =
    "No mock interviews recorded yet. Log peer or mentor mock sessions to assess technical & communication readiness.";

  if (interviewAnalytics.interviews.averageOverallScore !== null) {
    const avg = interviewAnalytics.interviews.averageOverallScore;
    const scoreDeficit =
      avg >= 75 ? 0 : Math.min(50, ((75 - avg) / 45) * 50);

    const delta = interviewAnalytics.interviews.scoreDelta;
    const declineRisk =
      delta !== null && delta <= -10
        ? 25
        : delta !== null && delta <= -5
        ? 12
        : 0;

    const comm = interviewAnalytics.interviews.averageCommunication;
    const ps = interviewAnalytics.interviews.averageProblemSolving;
    const dimGapRisk =
      (comm !== null && comm < 65) || (ps !== null && ps < 65) ? 15 : 0;

    const volumeAndFreshness =
      (interviewAnalytics.interviews.totalInterviews < 2 ? 6 : 0) +
      (daysSinceInterview !== null && daysSinceInterview > 21 ? 4 : 0);

    interviewRisk = clampRisk(
      scoreDeficit + declineRisk + dimGapRisk + volumeAndFreshness
    );
    interviewEvidence.push(
      `Overall avg: ${avg}/100 across ${interviewAnalytics.interviews.totalInterviews} sessions`,
      comm !== null ? `Communication avg: ${comm}/100` : "Communication unrated",
      ps !== null ? `Problem Solving avg: ${ps}/100` : "Problem Solving unrated",
      lastInterviewDate ? `Last session: ${lastInterviewDate}` : "Undated session"
    );
    interviewExplanation = `Interview risk is ${interviewRisk}/100 with ${avg}/100 overall average${
      delta !== null && delta < 0 ? ` (${delta} trend delta)` : ""
    }${dimGapRisk > 0 ? " and sub-65 dimension average" : ""}.`;
  }

  // --------------------------------------------------------------------------
  // Dimension E: Goal & Consistency Risk (weight 0.16)
  // --------------------------------------------------------------------------
  const latestAnyActivity = findLatestDate([
    lastDsaDate,
    lastProjectDate,
    lastAptitudeDate,
    lastInterviewDate,
  ]);
  const daysSinceAnyActivity = daysBetween(latestAnyActivity, todayIso);
  let goalConsistencyRisk: number | null = null;
  const goalEvidence: string[] = [];
  let goalExplanation =
    "No preparation goals or recent activity logged yet. Set measurable goals to track semester consistency.";

  const totalActivityRecords =
    dataset.dsaAttempts.length +
    dataset.projects.length +
    dataset.mockInterviews.length +
    dataset.aptitudeTests.length;

  if (dataset.goals.length > 0 || totalActivityRecords > 0) {
    const overdueRisk =
      goalAnalytics.totalGoals > 0
        ? Math.min(40, (goalAnalytics.overdueGoals / goalAnalytics.totalGoals) * 40 + (goalAnalytics.overdueGoals >= 1 ? 15 : 0))
        : 0;
    const progressMismatchRisk =
      goalAnalytics.totalGoals > 0
        ? Math.max(0, (70 - goalAnalytics.overallProgressPercentage) / 70) * 30
        : 15; // no active goals set despite having activity
    const inactivityRisk = computeFreshnessPenalty(daysSinceAnyActivity, 30);

    goalConsistencyRisk = clampRisk(
      overdueRisk + progressMismatchRisk + inactivityRisk
    );
    goalEvidence.push(
      `${goalAnalytics.activeGoals} active, ${goalAnalytics.completedGoals} completed, ${goalAnalytics.overdueGoals} overdue`,
      `Overall goal progress: ${goalAnalytics.overallProgressPercentage}%`,
      daysSinceAnyActivity !== null
        ? `Most recent platform activity: ${daysSinceAnyActivity} day(s) ago`
        : "No dated platform activity"
    );
    goalExplanation = `Goal & consistency risk is ${goalConsistencyRisk}/100 (${goalAnalytics.overdueGoals} overdue goal(s), ${goalAnalytics.overallProgressPercentage}% average progress, ${
      daysSinceAnyActivity !== null
        ? `${daysSinceAnyActivity}d since latest activity`
        : "no recent dated activity"
    }).`;
  }

  // --------------------------------------------------------------------------
  // Dimension F: Career Alignment Risk (weight 0.12)
  // --------------------------------------------------------------------------
  let alignmentRisk: number | null = null;
  const alignmentEvidence: string[] = [];
  let alignmentExplanation =
    "Insufficient preparation evidence to evaluate alignment against target career roles.";

  const hasAnyCareerEvidence = careerDna.dimensions.some(
    (d) => d.score !== null
  );
  if (hasAnyCareerEvidence && targetRole) {
    const compatGapRisk =
      Math.max(0, (75 - targetRole.compatibilityScore) / 75) * 55;
    const reqCount = Math.max(
      1,
      targetRole.demonstratedMatches.length +
        targetRole.selfReportedMatches.length +
        targetRole.missingRequiredSkills.length
    );
    const missingSkillRisk =
      (targetRole.missingRequiredSkills.length / reqCount) * 30;
    const prefMismatchPenalty =
      preferredRoleNames.length > 0 && targetRole.compatibilityScore < 55
        ? 15
        : 0;

    alignmentRisk = clampRisk(
      compatGapRisk + missingSkillRisk + prefMismatchPenalty
    );
    alignmentEvidence.push(
      `Target / Lead role: ${targetRole.roleName} (${targetRole.compatibilityScore}% compatibility)`,
      `Role evidence confidence: ${targetRole.confidenceLabel} (${targetRole.evidenceConfidence}%)`,
      `${targetRole.missingRequiredSkills.length} missing required skills`
    );
    alignmentExplanation = `Career alignment risk for ${targetRole.roleName} is ${alignmentRisk}/100 (${targetRole.compatibilityScore}% compatibility, ${targetRole.missingRequiredSkills.length} missing required skill(s)).`;
  }

  const dimensions: RiskDimensionAssessment[] = [
    {
      key: "dsa",
      label: "DSA Preparation",
      riskScore: dsaRisk,
      riskCategory: classifyDimensionRisk(dsaRisk),
      weight: 0.24,
      lastActivityDate: lastDsaDate,
      daysSinceLastActivity: daysSinceDsa,
      supportingEvidence: dsaEvidence,
      explanation: dsaExplanation,
    },
    {
      key: "technicalSkills",
      label: "Technical Skills & Projects",
      riskScore: techRisk,
      riskCategory: classifyDimensionRisk(techRisk),
      weight: 0.18,
      lastActivityDate: lastTechDate,
      daysSinceLastActivity: daysSinceTech,
      supportingEvidence: techEvidence,
      explanation: techExplanation,
    },
    {
      key: "aptitude",
      label: "Aptitude Readiness",
      riskScore: aptitudeRisk,
      riskCategory: classifyDimensionRisk(aptitudeRisk),
      weight: 0.14,
      lastActivityDate: lastAptitudeDate,
      daysSinceLastActivity: daysSinceAptitude,
      supportingEvidence: aptitudeEvidence,
      explanation: aptitudeExplanation,
    },
    {
      key: "interviews",
      label: "Interview Readiness",
      riskScore: interviewRisk,
      riskCategory: classifyDimensionRisk(interviewRisk),
      weight: 0.16,
      lastActivityDate: lastInterviewDate,
      daysSinceLastActivity: daysSinceInterview,
      supportingEvidence: interviewEvidence,
      explanation: interviewExplanation,
    },
    {
      key: "goalsAndConsistency",
      label: "Goals & Consistency",
      riskScore: goalConsistencyRisk,
      riskCategory: classifyDimensionRisk(goalConsistencyRisk),
      weight: 0.16,
      lastActivityDate: latestAnyActivity,
      daysSinceLastActivity: daysSinceAnyActivity,
      supportingEvidence: goalEvidence,
      explanation: goalExplanation,
    },
    {
      key: "careerAlignment",
      label: "Career Alignment",
      riskScore: alignmentRisk,
      riskCategory: classifyDimensionRisk(alignmentRisk),
      weight: 0.12,
      lastActivityDate: latestAnyActivity,
      daysSinceLastActivity: daysSinceAnyActivity,
      supportingEvidence: alignmentEvidence,
      explanation: alignmentExplanation,
    },
  ];

  // Overall Risk normalized strictly across observed dimensions
  let observedWeightSum = 0;
  let weightedRiskSum = 0;
  for (const dim of dimensions) {
    if (dim.riskScore !== null) {
      observedWeightSum += dim.weight;
      weightedRiskSum += dim.riskScore * dim.weight;
    }
  }

  const overallRiskScore =
    observedWeightSum > 0 ? clampRisk(weightedRiskSum / observedWeightSum) : 0;
  const overallRiskCategory = classifyRiskScore(overallRiskScore);

  // Separate Data Confidence calculation (dimension coverage + sample depth)
  const depthFactors: Record<RiskDimensionAssessment["key"], number> = {
    dsa: Math.min(1, dsaAnalytics.dsa.totalAttempted / 6),
    technicalSkills: Math.min(
      1,
      (dataset.projects.length * 2 + dataset.skills.length) / 5
    ),
    aptitude: Math.min(1, aptitudeAnalytics.aptitude.totalTests / 2),
    interviews: Math.min(1, interviewAnalytics.interviews.totalInterviews / 2),
    goalsAndConsistency:
      dataset.goals.length > 0 ? 1 : totalActivityRecords > 0 ? 0.5 : 0,
    careerAlignment: hasAnyCareerEvidence ? 1 : 0,
  };

  let confidenceAccum = 0;
  for (const dim of dimensions) {
    if (dim.riskScore !== null) {
      confidenceAccum += dim.weight * depthFactors[dim.key];
    }
  }
  const dataConfidenceScore = clampRisk(confidenceAccum * 100);
  const dataConfidenceLabel =
    dataConfidenceScore >= 70
      ? "High"
      : dataConfidenceScore >= 35
      ? "Moderate"
      : "Low";
  const hasSufficientEvidence = dataConfidenceScore >= 25;

  const observedDimensions = dimensions.filter((d) => d.riskScore !== null);
  const strongestAreas = [...observedDimensions]
    .filter((d) => (d.riskScore ?? 100) < 35)
    .sort((a, b) => (a.riskScore ?? 0) - (b.riskScore ?? 0));
  const urgentAreas = [...observedDimensions]
    .filter((d) => (d.riskScore ?? 0) >= 40)
    .sort((a, b) => (b.riskScore ?? 0) - (a.riskScore ?? 0));

  let healthSummary =
    "Insufficient preparation evidence is recorded to classify preparation risk. Log DSA problems, projects, aptitude drills, mock interviews, or goals to begin proactive tracking.";
  if (hasSufficientEvidence) {
    healthSummary = `Overall preparation risk is ${overallRiskCategory} (${overallRiskScore}/100) with ${dataConfidenceLabel} data confidence (${dataConfidenceScore}%). ${
      urgentAreas.length > 0
        ? `Highest attention needed in ${urgentAreas
            .slice(0, 2)
            .map((a) => a.label)
            .join(" and ")}.`
        : "Core preparation pillars are currently tracking within healthy ranges."
    }`;
  } else if (observedDimensions.length > 0) {
    healthSummary = `Early baseline shows ${overallRiskCategory} risk (${overallRiskScore}/100) on limited data (${dataConfidenceScore}% confidence). Record additional assessments across missing modules for a full risk picture.`;
  }

  // --------------------------------------------------------------------------
  // Priority Interventions & Recovery Roadmap (Immediate / This Week / 30d)
  // --------------------------------------------------------------------------
  const interventions: PriorityIntervention[] = [];
  const allRoadmapItems: RecoveryActionItem[] = [];
  const seenActionIds = new Set<string>();

  const existingGoalTitles = dataset.goals.map((g) => g.title);
  const resolveGoalCompletionStatus = (
    goalTitle: string
  ): RecoveryActionItem["completionStatus"] => {
    const lower = goalTitle.toLowerCase().trim();
    const matched = dataset.goals.find(
      (g) => g.title.toLowerCase().trim() === lower
    );
    if (!matched) return "Not Started";
    return matched.status === "Completed" ? "Completed" : "In Goals";
  };

  const addInterventionAndAction = (
    intervention: PriorityIntervention,
    action: Omit<RecoveryActionItem, "completionStatus">
  ) => {
    if (seenActionIds.has(action.id)) return;
    seenActionIds.add(action.id);
    interventions.push(intervention);
    allRoadmapItems.push({
      ...action,
      completionStatus: resolveGoalCompletionStatus(action.suggestedGoal.title),
    });
  };

  // 1. Overdue Goals -> Immediate
  if (goalAnalytics.overdueGoals > 0) {
    const firstOverdue = goalAnalytics.items.find(
      (g) => g.effectiveStatus === "Overdue"
    );
    const goalTitle = "Clear overdue preparation goal milestones";
    addInterventionAndAction(
      {
        id: "int-overdue-goals",
        dimensionKey: "goalsAndConsistency",
        priority: "High",
        title: "Resolve overdue preparation goals",
        whyRecommended: `${goalAnalytics.overdueGoals} goal(s) passed their deadline${
          firstOverdue ? ` (e.g., "${firstOverdue.title}")` : ""
        }.`,
        expectedImprovement:
          "Eliminates overdue penalty in Goal & Consistency risk and restores weekly pacing.",
        moduleLabel: "Goals",
        moduleHref: "/student/goals",
      },
      {
        id: "rec-overdue-goals",
        horizon: "immediate",
        priority: "High",
        title: "Update or complete overdue goal milestones",
        target: `Bring ${goalAnalytics.overdueGoals} overdue goal(s) back on track`,
        reason: `${goalAnalytics.overdueGoals} goal(s) remain incomplete past deadline.`,
        expectedImprovement:
          "Reduces Goal & Consistency risk by up to 40 points once completed or re-baselined.",
        moduleLabel: "Goals",
        moduleHref: "/student/goals",
        suggestedGoal: {
          title: goalTitle,
          category: "Other",
          targetValue: goalAnalytics.overdueGoals,
          deadlineDays: 7,
        },
      }
    );
  }

  // 2. DSA Revision Queue -> Immediate
  if (dsaAnalytics.dsa.needsRevisionCount >= 2) {
    const goalTitle = `Revise ${dsaAnalytics.dsa.needsRevisionCount} flagged DSA problems`;
    addInterventionAndAction(
      {
        id: "int-dsa-revision",
        dimensionKey: "dsa",
        priority: "High",
        title: "Clear DSA revision backlog",
        whyRecommended: `${dsaAnalytics.dsa.needsRevisionCount} DSA attempts are marked Needs Revision.`,
        expectedImprovement:
          "Improves pattern retention and lowers DSA revision risk.",
        moduleLabel: "DSA Tracker",
        moduleHref: "/student/dsa",
      },
      {
        id: "rec-dsa-revision",
        horizon: "immediate",
        priority: "High",
        title: "Re-solve Needs Revision DSA problems without hints",
        target: `${dsaAnalytics.dsa.needsRevisionCount} revision problems verified Solved`,
        reason: "Unresolved revision items indicate fragile recall on solved patterns.",
        expectedImprovement:
          "Cuts DSA revision penalty and boosts interview problem confidence.",
        moduleLabel: "DSA Tracker",
        moduleHref: "/student/dsa",
        suggestedGoal: {
          title: goalTitle,
          category: "DSA",
          targetValue: dsaAnalytics.dsa.needsRevisionCount,
          deadlineDays: 5,
        },
      }
    );
  }

  // 3. Stale or Missing DSA Volume -> This Week
  if (dsaRisk === null || dsaRisk >= 35) {
    const weakTopics = dsaAnalytics.topicBreakdown
      .filter((t) => t.solvedCount < 2)
      .slice(0, 2)
      .map((t) => t.topic);
    const topicText =
      weakTopics.length > 0 ? weakTopics.join(" & ") : "core DSA topics";
    const targetProblems = 5;
    addInterventionAndAction(
      {
        id: "int-dsa-volume",
        dimensionKey: "dsa",
        priority: dsaRisk !== null && dsaRisk >= 50 ? "High" : "Medium",
        title: `Strengthen ${topicText}`,
        whyRecommended:
          dsaRisk === null
            ? "No DSA attempts are recorded yet."
            : `DSA risk is ${dsaRisk}/100 with low coverage in ${topicText}.`,
        expectedImprovement:
          "Raises topic breadth and solved count while restoring active solving freshness.",
        moduleLabel: "DSA Tracker",
        moduleHref: "/student/dsa",
      },
      {
        id: "rec-dsa-weekly",
        horizon: dsaRisk === null || (daysSinceDsa ?? 0) > 7 ? "immediate" : "this_week",
        priority: dsaRisk !== null && dsaRisk >= 50 ? "High" : "Medium",
        title: `Solve ${targetProblems} problems in ${topicText}`,
        target: `${targetProblems} solved problems this week`,
        reason:
          dsaRisk === null
            ? "Establishing baseline DSA evidence reduces uncertainty."
            : `Low solved depth in ${topicText} increases screening risk.`,
        expectedImprovement:
          "Improves DSA risk score and Career DNA problem-solving fit.",
        moduleLabel: "DSA Tracker",
        moduleHref: "/student/dsa",
        suggestedGoal: {
          title: `Solve ${targetProblems} ${weakTopics[0] ?? "DSA"} problems`,
          category: "DSA",
          targetValue: targetProblems,
          deadlineDays: 7,
        },
      }
    );
  }

  // 4. Aptitude Risk -> This Week
  if (aptitudeRisk === null || aptitudeRisk >= 30) {
    const weakSection =
      [
        aptitudeAnalytics.aptitude.sections.quantitative,
        aptitudeAnalytics.aptitude.sections.logical,
        aptitudeAnalytics.aptitude.sections.verbal,
        aptitudeAnalytics.aptitude.sections.mixed,
      ].find((s) => s.latestAccuracy !== null && s.latestAccuracy < 60)?.section ??
      "Mixed";
    addInterventionAndAction(
      {
        id: "int-aptitude",
        dimensionKey: "aptitude",
        priority: aptitudeRisk !== null && aptitudeRisk >= 50 ? "High" : "Medium",
        title:
          aptitudeRisk === null
            ? "Record baseline timed aptitude drills"
            : `Improve ${weakSection} aptitude accuracy`,
        whyRecommended:
          aptitudeRisk === null
            ? "No aptitude test data is available yet."
            : `Aptitude risk is ${aptitudeRisk}/100 (avg ${aptitudeAnalytics.aptitude.averageAccuracy}%).`,
        expectedImprovement:
          "Reduces online assessment screening risk through timed pacing.",
        moduleLabel: "Aptitude",
        moduleHref: "/student/aptitude",
      },
      {
        id: "rec-aptitude-drill",
        horizon: "this_week",
        priority: aptitudeRisk !== null && aptitudeRisk >= 50 ? "High" : "Medium",
        title: `Complete 3 timed ${weakSection} aptitude drills`,
        target: "3 timed drills with >= 75% accuracy",
        reason:
          aptitudeRisk === null
            ? "Missing aptitude metrics reduce preparation confidence."
            : `Accuracy in ${weakSection} needs stabilization above 75%.`,
        expectedImprovement:
          "Lowers Aptitude Risk and boosts Data Confidence.",
        moduleLabel: "Aptitude",
        moduleHref: "/student/aptitude",
        suggestedGoal: {
          title: `Complete 3 timed ${weakSection} aptitude drills`,
          category: "Aptitude",
          targetValue: 3,
          deadlineDays: 7,
        },
      }
    );
  }

  // 5. Mock Interview Risk -> This Week / Next 30 Days
  if (interviewRisk === null || interviewRisk >= 30) {
    addInterventionAndAction(
      {
        id: "int-interviews",
        dimensionKey: "interviews",
        priority: interviewRisk !== null && interviewRisk >= 50 ? "High" : "Medium",
        title: "Schedule structured mock interview practice",
        whyRecommended:
          interviewRisk === null
            ? "No mock interview sessions are logged yet."
            : `Interview readiness risk is ${interviewRisk}/100 across ${interviewAnalytics.interviews.totalInterviews} session(s).`,
        expectedImprovement:
          "Sharpens verbal explanation, edge-case framing, and code quality under time pressure.",
        moduleLabel: "Mock Interviews",
        moduleHref: "/student/interviews",
      },
      {
        id: "rec-mock-interviews",
        horizon: "this_week",
        priority: interviewRisk !== null && interviewRisk >= 50 ? "High" : "Medium",
        title: "Complete 2 Technical or System Design mock interviews",
        target: "2 mock sessions scoring >= 75/100",
        reason:
          interviewRisk === null
            ? "Interview evaluation evidence is needed for complete readiness coverage."
            : "Additional evaluated rounds raise average rubric performance.",
        expectedImprovement:
          "Lowers Interview Readiness risk and validates communication clarity.",
        moduleLabel: "Mock Interviews",
        moduleHref: "/student/interviews",
        suggestedGoal: {
          title: "Complete 2 mock interviews above 75/100",
          category: "Mock Interview",
          targetValue: 2,
          deadlineDays: 14,
        },
      }
    );
  }

  // 6. Technical Skills / Missing Role Skill Project -> Next 30 Days
  if (techRisk === null || techRisk >= 30 || (alignmentRisk !== null && alignmentRisk >= 35)) {
    const missingSkill = targetRole?.missingRequiredSkills[0];
    const unverifiedSkill = targetRole?.selfReportedMatches[0];
    const focusSkill = missingSkill ?? unverifiedSkill ?? "Full-Stack TypeScript";
    addInterventionAndAction(
      {
        id: "int-technical-project",
        dimensionKey: "technicalSkills",
        priority: techRisk !== null && techRisk >= 50 ? "High" : "Medium",
        title: `Build project proof using ${focusSkill}`,
        whyRecommended:
          techRisk === null
            ? "No project implementation evidence is logged yet."
            : `Technical skill & alignment evidence shows gaps in ${focusSkill} for ${
                targetRole?.shortTitle ?? "target roles"
              }.`,
        expectedImprovement:
          "Converts unverified or missing skills into concrete portfolio proof.",
        moduleLabel: "Projects",
        moduleHref: "/student/projects",
      },
      {
        id: "rec-project-build",
        horizon: "next_30_days",
        priority: techRisk !== null && techRisk >= 50 ? "High" : "Medium",
        title: `Ship a deployed project demonstrating ${focusSkill}`,
        target: "1 completed project with repo & live link",
        reason: `Demonstrated project evidence carries the strongest technical weight for ${
          targetRole?.roleName ?? "engineering roles"
        }.`,
        expectedImprovement:
          "Reduces both Technical Skill risk and Career Alignment risk.",
        moduleLabel: "Projects",
        moduleHref: "/student/projects",
        suggestedGoal: {
          title: `Ship a project using ${focusSkill}`,
          category: "Project",
          targetValue: 1,
          deadlineDays: 30,
        },
      }
    );
  }

  // Ensure Next 30 Days always has a realistic long-term consolidation milestone if total roadmap < 4
  if (
    allRoadmapItems.filter((i) => i.horizon === "next_30_days").length === 0
  ) {
    addInterventionAndAction(
      {
        id: "int-30d-consistency",
        dimensionKey: "goalsAndConsistency",
        priority: "Low",
        title: "Maintain steady 30-day DSA & mock cadence",
        whyRecommended:
          "Consistent weekly checkpoints prevent late-semester readiness drops.",
        expectedImprovement:
          "Preserves low risk across DSA freshness and goal progress.",
        moduleLabel: "Goals",
        moduleHref: "/student/goals",
      },
      {
        id: "rec-30d-consolidation",
        horizon: "next_30_days",
        priority: "Low",
        title: "Solve 20 Medium/Hard DSA problems over 30 days",
        target: "20 Medium/Hard problems solved",
        reason: "Sustained algorithmic momentum protects technical screening readiness.",
        expectedImprovement: "Deepens topic mastery and keeps streak active.",
        moduleLabel: "DSA Tracker",
        moduleHref: "/student/dsa",
        suggestedGoal: {
          title: "Solve 20 Medium or Hard DSA problems in 30 days",
          category: "DSA",
          targetValue: 20,
          deadlineDays: 30,
        },
      }
    );
  }

  const priorityRank: Record<InterventionPriority, number> = {
    High: 0,
    Medium: 1,
    Low: 2,
  };
  interventions.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);

  // Cap each horizon to 3 realistic actions so students aren't overwhelmed
  const immediate = allRoadmapItems
    .filter((i) => i.horizon === "immediate")
    .slice(0, 3);
  const thisWeek = allRoadmapItems
    .filter((i) => i.horizon === "this_week")
    .slice(0, 3);
  const next30Days = allRoadmapItems
    .filter((i) => i.horizon === "next_30_days")
    .slice(0, 3);

  const studentName =
    dataset.profile?.full_name ??
    dataset.profile?.email?.split("@")[0] ??
    "Student";

  return {
    generatedAtDate: todayIso,
    studentName,
    overallRiskScore,
    overallRiskCategory,
    hasSufficientEvidence,
    dataConfidenceScore,
    dataConfidenceLabel,
    healthSummary,
    strongestAreas,
    urgentAreas,
    dimensions,
    interventions: interventions.slice(0, 5),
    roadmap: {
      immediate,
      thisWeek,
      next30Days,
    },
    targetRoleName: targetRole?.roleName ?? null,
    existingGoalTitles,
  };
}
