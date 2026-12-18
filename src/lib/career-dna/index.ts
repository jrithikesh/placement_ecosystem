import {
  computeAptitudeAnalytics,
  computeDsaAnalytics,
  computeInterviewAnalytics,
  computeProjectAnalytics,
  getTodayIsoDate,
} from "../analytics";
import { CAREER_ROLE_CATALOGUE } from "./roles";
import type {
  CareerDnaDataset,
  CareerDnaDimension,
  CareerDnaReport,
  CareerRoadmapAction,
  CareerRoleDefinition,
  ConfidenceLabel,
  DimensionStatus,
  EvidenceClassification,
  GapSeverity,
  RoleDimensionContribution,
  RoleMatchResult,
  RoleWeakDimension,
  SelfReportedSkillItem,
  SkillRequirement,
} from "./types";

export * from "./types";
export * from "./roles";

/**
 * Matches a candidate skill/technology string against a canonical alias with
 * safe token boundaries so "Java" never falsely matches "JavaScript".
 */
export function matchesAlias(rawText: string, alias: string): boolean {
  const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `(?:^|[^a-z0-9+#.])${escaped}(?:$|[^a-z0-9+#])`,
    "i"
  );
  return pattern.test(rawText);
}

function classifyDimensionStatus(score: number | null): DimensionStatus {
  if (score === null) return "Insufficient Data";
  if (score >= 75) return "Strong";
  if (score >= 50) return "Developing";
  return "Needs Work";
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

interface InternalEvidence {
  demonstratedTechTokens: Map<string, number>; // normalized token -> strength (1.0 completed project, 0.75 in-progress)
  demonstratedSkillNames: string[];
  selfReportedSkills: SelfReportedSkillItem[];
  allSkillNamesForLookup: string[];
}

function extractTechnicalEvidence(dataset: CareerDnaDataset): InternalEvidence {
  const demonstratedTechTokens = new Map<string, number>();
  const demonstratedSet = new Set<string>();

  for (const project of dataset.projects) {
    const strength = project.status === "Completed" ? 1.0 : 0.75;
    for (const tech of project.tech_stack ?? []) {
      const cleaned = tech.trim();
      if (!cleaned) continue;
      demonstratedSet.add(cleaned);
      const lower = cleaned.toLowerCase();
      demonstratedTechTokens.set(
        lower,
        Math.max(demonstratedTechTokens.get(lower) ?? 0, strength)
      );
    }
  }

  const selfReportedSkills: SelfReportedSkillItem[] = [];
  for (const skill of dataset.skills) {
    const name = skill.skill_name.trim();
    if (!name) continue;
    const isBackedByProject = Array.from(demonstratedSet).some(
      (projTech) =>
        matchesAlias(name, projTech) || matchesAlias(projTech, name)
    );
    if (!isBackedByProject) {
      selfReportedSkills.push({
        skillName: name,
        category: skill.category,
        proficiency: skill.proficiency,
        evidenceNote: skill.evidence_note,
      });
    }
  }

  return {
    demonstratedTechTokens,
    demonstratedSkillNames: Array.from(demonstratedSet),
    selfReportedSkills,
    allSkillNamesForLookup: [
      ...Array.from(demonstratedSet),
      ...dataset.skills.map((s) => s.skill_name),
    ],
  };
}

function evaluateSkillRequirement(
  req: SkillRequirement,
  evidence: InternalEvidence
): { state: "demonstrated" | "self_reported" | "missing"; credit: number } {
  let bestDemonstrated = 0;
  for (const [token, strength] of evidence.demonstratedTechTokens.entries()) {
    if (req.aliases.some((alias) => matchesAlias(token, alias))) {
      bestDemonstrated = Math.max(bestDemonstrated, strength);
    }
  }

  if (bestDemonstrated > 0) {
    return { state: "demonstrated", credit: bestDemonstrated };
  }

  const matchedSelfReported = evidence.selfReportedSkills.some((s) =>
    req.aliases.some((alias) => matchesAlias(s.skillName, alias))
  );

  if (matchedSelfReported) {
    // Self-reported skills without project proof receive partial credit (0.35), never full proficiency.
    return { state: "self_reported", credit: 0.35 };
  }

  return { state: "missing", credit: 0 };
}

function buildCareerDimensions(
  dataset: CareerDnaDataset,
  evidence: InternalEvidence,
  todayIso: string
): {
  dimensions: CareerDnaDimension[];
  evidenceClassification: EvidenceClassification;
  dsaAnalytics: ReturnType<typeof computeDsaAnalytics>;
  aptitudeAnalytics: ReturnType<typeof computeAptitudeAnalytics>;
  interviewAnalytics: ReturnType<typeof computeInterviewAnalytics>;
  projectAnalytics: ReturnType<typeof computeProjectAnalytics>;
} {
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

  // A. Technical Proficiency
  let techScore: number | null = null;
  const techPoints: string[] = [];
  if (dataset.projects.length > 0 || dataset.skills.length > 0) {
    const demonstratedCount = evidence.demonstratedSkillNames.length;
    const selfOnlyCount = evidence.selfReportedSkills.length;
    // Demonstrated technologies carry primary weight; self-reported skills contribute capped partial evidence.
    const raw =
      Math.min(75, demonstratedCount * 15) + Math.min(25, selfOnlyCount * 8);
    techScore = clampScore(raw);
    techPoints.push(
      `${demonstratedCount} project-demonstrated ${
        demonstratedCount === 1 ? "technology" : "technologies"
      }`
    );
    techPoints.push(
      `${selfOnlyCount} self-reported profile ${
        selfOnlyCount === 1 ? "skill" : "skills"
      } awaiting project proof`
    );
  }

  // B. Problem-Solving Ability
  let problemSolvingScore: number | null = null;
  const dsaPoints: string[] = [];
  if (dsaAnalytics.dsa.totalAttempted > 0) {
    const solved = dsaAnalytics.dsa.totalSolved;
    const hardOrMedSolved =
      dsaAnalytics.dsa.difficultyDistribution.medium.solved +
      dsaAnalytics.dsa.difficultyDistribution.hard.solved;
    const topicsCovered = dsaAnalytics.topicBreakdown.filter(
      (t) => t.solvedCount > 0
    ).length;
    const revisionRatio =
      dsaAnalytics.dsa.needsRevisionCount / dsaAnalytics.dsa.totalAttempted;

    const volumePart = Math.min(55, (solved / 25) * 55);
    const depthPart = Math.min(25, (hardOrMedSolved / 12) * 25);
    const breadthPart = Math.min(20, (topicsCovered / 6) * 20);
    const revisionPenalty = revisionRatio >= 0.35 ? 10 : 0;

    problemSolvingScore = clampScore(
      volumePart + depthPart + breadthPart - revisionPenalty
    );
    dsaPoints.push(
      `${solved} solved / ${dsaAnalytics.dsa.totalAttempted} logged`
    );
    dsaPoints.push(
      `${hardOrMedSolved} Medium/Hard solved across ${topicsCovered} topics`
    );
    dsaPoints.push(`Current streak: ${dsaAnalytics.dsa.currentStreak}d`);
  }

  // C. Analytical Aptitude
  let aptitudeScore: number | null = null;
  const aptitudePoints: string[] = [];
  if (aptitudeAnalytics.aptitude.averageAccuracy !== null) {
    aptitudeScore = clampScore(aptitudeAnalytics.aptitude.averageAccuracy);
    aptitudePoints.push(
      `${aptitudeAnalytics.aptitude.averageAccuracy}% average accuracy across ${aptitudeAnalytics.aptitude.totalTests} tests`
    );
    if (aptitudeAnalytics.aptitude.averageTimePerQuestionMinutes !== null) {
      aptitudePoints.push(
        `Average pace: ${aptitudeAnalytics.aptitude.averageTimePerQuestionMinutes} min/question`
      );
    }
  }

  // D. Interview Readiness
  let interviewScore: number | null = null;
  const interviewPoints: string[] = [];
  if (interviewAnalytics.interviews.averageOverallScore !== null) {
    interviewScore = clampScore(
      interviewAnalytics.interviews.averageOverallScore
    );
    interviewPoints.push(
      `${interviewAnalytics.interviews.averageOverallScore}/100 overall average (${interviewAnalytics.interviews.totalInterviews} sessions)`
    );
    if (interviewAnalytics.interviews.averageCommunication !== null) {
      interviewPoints.push(
        `Communication: ${interviewAnalytics.interviews.averageCommunication}/100`
      );
    }
    if (interviewAnalytics.interviews.averageProblemSolving !== null) {
      interviewPoints.push(
        `Problem Solving: ${interviewAnalytics.interviews.averageProblemSolving}/100`
      );
    }
    if (interviewAnalytics.interviews.averageConfidence !== null) {
      interviewPoints.push(
        `Assessed Confidence: ${interviewAnalytics.interviews.averageConfidence}/100`
      );
    }
  }

  // E. Project Experience
  let projectScore: number | null = null;
  const projectPoints: string[] = [];
  if (projectAnalytics.totalProjects > 0) {
    const completedScore = Math.min(60, projectAnalytics.completedProjects * 30);
    const activeScore = Math.min(20, projectAnalytics.inProgressProjects * 15);
    const linkCount = dataset.projects.filter(
      (p) => Boolean(p.repo_url) || Boolean(p.live_url)
    ).length;
    const linkScore =
      projectAnalytics.totalProjects > 0
        ? Math.round((linkCount / projectAnalytics.totalProjects) * 20)
        : 0;
    projectScore = clampScore(completedScore + activeScore + linkScore);
    projectPoints.push(
      `${projectAnalytics.completedProjects} completed, ${projectAnalytics.inProgressProjects} in progress`
    );
    projectPoints.push(
      `${linkCount}/${projectAnalytics.totalProjects} include repository or live links`
    );
  }

  const dimensions: CareerDnaDimension[] = [
    {
      key: "technicalProficiency",
      label: "Technical Proficiency",
      score: techScore,
      status: classifyDimensionStatus(techScore),
      summary:
        techScore === null
          ? "Insufficient data. Add projects or profile skills to establish technical proficiency."
          : `${evidence.demonstratedSkillNames.length} demonstrated stack technologies and ${evidence.selfReportedSkills.length} self-reported skills.`,
      evidencePoints: techPoints,
    },
    {
      key: "problemSolving",
      label: "Problem-Solving Ability",
      score: problemSolvingScore,
      status: classifyDimensionStatus(problemSolvingScore),
      summary:
        problemSolvingScore === null
          ? "Insufficient data. Log solved DSA problems to assess algorithmic depth."
          : `${dsaAnalytics.dsa.totalSolved} solved DSA problems (${dsaAnalytics.dsa.needsRevisionCount} needing revision).`,
      evidencePoints: dsaPoints,
    },
    {
      key: "analyticalAptitude",
      label: "Analytical Aptitude",
      score: aptitudeScore,
      status: classifyDimensionStatus(aptitudeScore),
      summary:
        aptitudeScore === null
          ? "Insufficient data. Record timed aptitude drills to measure quantitative & logical readiness."
          : `${aptitudeAnalytics.aptitude.averageAccuracy}% average accuracy across ${aptitudeAnalytics.aptitude.totalTests} tests.`,
      evidencePoints: aptitudePoints,
    },
    {
      key: "interviewReadiness",
      label: "Interview Readiness",
      score: interviewScore,
      status: classifyDimensionStatus(interviewScore),
      summary:
        interviewScore === null
          ? "Insufficient data. Complete mock interviews to evaluate communication and technical articulation."
          : `${interviewAnalytics.interviews.averageOverallScore}/100 across ${interviewAnalytics.interviews.totalInterviews} mock interviews.`,
      evidencePoints: interviewPoints,
    },
    {
      key: "projectExperience",
      label: "Project Experience",
      score: projectScore,
      status: classifyDimensionStatus(projectScore),
      summary:
        projectScore === null
          ? "Insufficient data. Add portfolio projects to demonstrate applied engineering execution."
          : `${projectAnalytics.completedProjects}/${projectAnalytics.totalProjects} projects completed (${projectAnalytics.completionPercentage}%).`,
      evidencePoints: projectPoints,
    },
  ];

  // Assessed abilities & inferred strengths (strictly evidence-backed)
  const assessedAbilities: string[] = [];
  if (dsaAnalytics.dsa.totalSolved > 0) {
    assessedAbilities.push(
      `Algorithmic DSA (${dsaAnalytics.dsa.totalSolved} solved problems)`
    );
  }
  if (aptitudeAnalytics.aptitude.averageAccuracy !== null) {
    assessedAbilities.push(
      `Timed Aptitude (${aptitudeAnalytics.aptitude.averageAccuracy}% avg accuracy)`
    );
  }
  if (interviewAnalytics.interviews.averageOverallScore !== null) {
    assessedAbilities.push(
      `Mock Interviews (${interviewAnalytics.interviews.averageOverallScore}/100 overall avg)`
    );
  }

  const inferredStrengths: string[] = [];
  for (const dim of dimensions) {
    if (dim.score !== null && dim.score >= 70) {
      inferredStrengths.push(`${dim.label} (${dim.score}/100)`);
    }
  }
  for (const topic of dsaAnalytics.topicBreakdown) {
    if (topic.solvedCount >= 2 && topic.masteryPercentage >= 20) {
      inferredStrengths.push(
        `${topic.topic} DSA (${topic.solvedCount} solved)`
      );
    }
  }

  return {
    dimensions,
    evidenceClassification: {
      demonstratedSkills: evidence.demonstratedSkillNames,
      selfReportedSkills: evidence.selfReportedSkills,
      assessedAbilities,
      inferredStrengths: inferredStrengths.slice(0, 6),
    },
    dsaAnalytics,
    aptitudeAnalytics,
    interviewAnalytics,
    projectAnalytics,
  };
}

function evaluateRoleMatch(
  role: CareerRoleDefinition,
  dataset: CareerDnaDataset,
  evidence: InternalEvidence,
  context: ReturnType<typeof buildCareerDimensions>
): RoleMatchResult {
  const {
    dsaAnalytics,
    aptitudeAnalytics,
    interviewAnalytics,
    projectAnalytics,
  } = context;

  // 1. Technical Skills Fit (from projects.tech_stack & student_skills only; no DSA double-counting)
  const demonstratedMatches: string[] = [];
  const selfReportedMatches: string[] = [];
  const missingRequiredSkills: string[] = [];
  const missingPreferredSkills: string[] = [];

  let techSkillFit: number | null = null;
  if (dataset.projects.length > 0 || dataset.skills.length > 0) {
    let reqCreditSum = 0;
    for (const req of role.requiredSkills) {
      const outcome = evaluateSkillRequirement(req, evidence);
      reqCreditSum += outcome.credit;
      if (outcome.state === "demonstrated") {
        demonstratedMatches.push(req.label);
      } else if (outcome.state === "self_reported") {
        selfReportedMatches.push(req.label);
      } else {
        missingRequiredSkills.push(req.label);
      }
    }

    let prefCreditSum = 0;
    for (const pref of role.preferredSkills) {
      const outcome = evaluateSkillRequirement(pref, evidence);
      prefCreditSum += outcome.credit;
      if (outcome.state === "demonstrated") {
        demonstratedMatches.push(pref.label);
      } else if (outcome.state === "self_reported") {
        selfReportedMatches.push(pref.label);
      } else {
        missingPreferredSkills.push(pref.label);
      }
    }

    const reqScore =
      role.requiredSkills.length > 0
        ? (reqCreditSum / role.requiredSkills.length) * 100
        : 100;
    const prefScore =
      role.preferredSkills.length > 0
        ? (prefCreditSum / role.preferredSkills.length) * 100
        : 100;
    techSkillFit = clampScore(reqScore * 0.78 + prefScore * 0.22);
  } else {
    missingRequiredSkills.push(...role.requiredSkills.map((r) => r.label));
    missingPreferredSkills.push(...role.preferredSkills.map((p) => p.label));
  }

  // 2. Problem-Solving Fit (exclusively from dsa_attempts)
  let problemSolvingFit: number | null = null;
  if (dsaAnalytics.dsa.totalAttempted > 0) {
    const solvedRatio = Math.min(
      1,
      dsaAnalytics.dsa.totalSolved / role.expectations.minDsaSolved
    );
    const focusHits = role.dsaFocusTopics.filter((focus) =>
      dsaAnalytics.topicBreakdown.some(
        (t) =>
          (t.topic.toLowerCase().includes(focus.toLowerCase()) ||
            focus.toLowerCase().includes(t.topic.toLowerCase())) &&
          t.solvedCount > 0
      )
    ).length;
    const focusRatio =
      role.dsaFocusTopics.length > 0
        ? focusHits / role.dsaFocusTopics.length
        : 1;
    const revisionRatio =
      dsaAnalytics.dsa.needsRevisionCount / dsaAnalytics.dsa.totalAttempted;
    const revisionPenalty = revisionRatio >= 0.4 ? 10 : 0;

    problemSolvingFit = clampScore(
      solvedRatio * 65 + focusRatio * 35 - revisionPenalty
    );
  }

  // 3. Project Execution Fit (shipping, completion & repo/live proof — avoids double-counting tech_stack)
  let projectExecutionFit: number | null = null;
  if (projectAnalytics.totalProjects > 0) {
    const weightedProjects =
      projectAnalytics.completedProjects +
      projectAnalytics.inProgressProjects * 0.5;
    const volumeRatio = Math.min(
      1,
      weightedProjects / role.expectations.minProjectsCompleted
    );
    const linksCount = dataset.projects.filter(
      (p) => Boolean(p.repo_url) || Boolean(p.live_url)
    ).length;
    const linkRatio = linksCount / projectAnalytics.totalProjects;
    projectExecutionFit = clampScore(volumeRatio * 75 + linkRatio * 25);
  }

  // 4. Analytical Aptitude Fit
  let aptitudeFit: number | null = null;
  if (aptitudeAnalytics.aptitude.averageAccuracy !== null) {
    const target = role.expectations.minAptitudeAccuracy;
    const avg = aptitudeAnalytics.aptitude.averageAccuracy;
    aptitudeFit = clampScore(
      avg >= target ? 85 + Math.min(15, ((avg - target) / 15) * 15) : (avg / target) * 85
    );
  }

  // 5. Interview Readiness Fit
  let interviewFit: number | null = null;
  if (interviewAnalytics.interviews.averageOverallScore !== null) {
    const target = role.expectations.minInterviewScore;
    const avg = interviewAnalytics.interviews.averageOverallScore;
    interviewFit = clampScore(
      avg >= target ? 85 + Math.min(15, ((avg - target) / 15) * 15) : (avg / target) * 85
    );
  }

  const dimensionBreakdown: RoleDimensionContribution[] = [
    {
      dimension: "Technical Skills",
      score: techSkillFit,
      weight: role.weights.technicalSkills,
    },
    {
      dimension: "Problem Solving (DSA)",
      score: problemSolvingFit,
      weight: role.weights.problemSolving,
    },
    {
      dimension: "Project Execution",
      score: projectExecutionFit,
      weight: role.weights.projects,
    },
    {
      dimension: "Analytical Aptitude",
      score: aptitudeFit,
      weight: role.weights.aptitude,
    },
    {
      dimension: "Interview Readiness",
      score: interviewFit,
      weight: role.weights.interviewReadiness,
    },
  ];

  // Normalize Compatibility ONLY across observed dimensions (missing data is NOT treated as 0 ability).
  let observedWeightSum = 0;
  let weightedScoreSum = 0;
  for (const item of dimensionBreakdown) {
    if (item.score !== null) {
      observedWeightSum += item.weight;
      weightedScoreSum += item.score * item.weight;
    }
  }

  const compatibilityScore =
    observedWeightSum > 0 ? clampScore(weightedScoreSum / observedWeightSum) : 0;

  // Evidence Confidence reflects both dimension coverage AND sample depth per dimension.
  const depthMultipliers: Record<string, number> = {
    "Technical Skills":
      dataset.projects.length + dataset.skills.length === 0
        ? 0
        : Math.min(
            1,
            (evidence.demonstratedSkillNames.length +
              evidence.selfReportedSkills.length * 0.5) /
              4
          ),
    "Problem Solving (DSA)": Math.min(
      1,
      dsaAnalytics.dsa.totalAttempted / 6
    ),
    "Project Execution": Math.min(1, projectAnalytics.totalProjects / 2),
    "Analytical Aptitude": Math.min(
      1,
      aptitudeAnalytics.aptitude.totalTests / 2
    ),
    "Interview Readiness": Math.min(
      1,
      interviewAnalytics.interviews.totalInterviews / 2
    ),
  };

  let confidenceSum = 0;
  for (const item of dimensionBreakdown) {
    if (item.score !== null) {
      confidenceSum += item.weight * (depthMultipliers[item.dimension] ?? 1);
    }
  }
  const evidenceConfidence = clampScore(confidenceSum * 100);
  const confidenceLabel: ConfidenceLabel =
    evidenceConfidence >= 70
      ? "High"
      : evidenceConfidence >= 35
      ? "Moderate"
      : "Low";

  // Skill Gap Severity (separate from compatibility & confidence)
  const reqTotal = Math.max(1, role.requiredSkills.length);
  const missingReqRatio = missingRequiredSkills.length / reqTotal;
  const unverifiedReqRatio = selfReportedMatches.length / reqTotal;
  const weakDimensions: RoleWeakDimension[] = [];

  for (const item of dimensionBreakdown) {
    if (item.score === null) {
      weakDimensions.push({
        dimension: item.dimension,
        score: null,
        reason: `No ${item.dimension.toLowerCase()} evidence recorded yet.`,
      });
    } else if (item.score < 60) {
      weakDimensions.push({
        dimension: item.dimension,
        score: item.score,
        reason: `${item.dimension} scored ${item.score}/100 against ${role.shortTitle} expectations.`,
      });
    }
  }

  const projectGaps: string[] = [];
  if (projectAnalytics.totalProjects === 0) {
    projectGaps.push(
      `No portfolio projects logged yet (recommended: ${role.expectations.minProjectsCompleted} completed projects).`
    );
  } else {
    if (projectAnalytics.completedProjects < role.expectations.minProjectsCompleted) {
      projectGaps.push(
        `Complete ${
          role.expectations.minProjectsCompleted -
          projectAnalytics.completedProjects
        } more project${
          role.expectations.minProjectsCompleted -
            projectAnalytics.completedProjects ===
          1
            ? ""
            : "s"
        } to meet ${role.shortTitle} baseline (${projectAnalytics.completedProjects}/${role.expectations.minProjectsCompleted} completed).`
      );
    }
    if (missingRequiredSkills.length > 0) {
      projectGaps.push(
        `Build project evidence using ${missingRequiredSkills.slice(0, 2).join(", ")}.`
      );
    }
  }

  const skillGapSeverity: GapSeverity =
    missingReqRatio >= 0.5 || (missingRequiredSkills.length >= 2 && evidenceConfidence < 35)
      ? "High"
      : missingRequiredSkills.length > 0 || unverifiedReqRatio >= 0.5
      ? "Moderate"
      : "Low";

  const topMatchingStrengths: string[] = [];
  if (demonstratedMatches.length > 0) {
    topMatchingStrengths.push(
      `Demonstrated: ${demonstratedMatches.slice(0, 3).join(", ")}`
    );
  }
  const strongDims = dimensionBreakdown
    .filter((d) => d.score !== null && d.score >= 70)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  for (const dim of strongDims.slice(0, 2)) {
    topMatchingStrengths.push(`${dim.dimension} (${dim.score}/100)`);
  }

  const prefRoles = (dataset.preferences?.preferred_roles ?? []).map((r) =>
    r.toLowerCase().trim()
  );
  const matchesUserPreference = prefRoles.some(
    (pref) =>
      pref === role.id.toLowerCase() ||
      pref === role.name.toLowerCase() ||
      pref === role.shortTitle.toLowerCase()
  );

  const explanation =
    observedWeightSum === 0
      ? "Insufficient recorded evidence to evaluate this role yet."
      : `Compatibility of ${compatibilityScore}% is computed across ${Math.round(
          observedWeightSum * 100
        )}% weighted observed evidence (${demonstratedMatches.length} project-demonstrated skills, ${selfReportedMatches.length} self-reported skills, ${missingRequiredSkills.length} missing required skills).`;

  return {
    roleId: role.id,
    roleName: role.name,
    shortTitle: role.shortTitle,
    description: role.description,
    compatibilityScore,
    evidenceConfidence,
    confidenceLabel,
    skillGapSeverity,
    demonstratedMatches,
    selfReportedMatches,
    missingRequiredSkills,
    missingPreferredSkills,
    weakDimensions,
    projectGaps,
    topMatchingStrengths,
    explanation,
    dimensionBreakdown,
    matchesUserPreference,
  };
}

function buildCareerRoadmap(
  topRole: RoleMatchResult | undefined,
  context: ReturnType<typeof buildCareerDimensions>
): CareerRoadmapAction[] {
  const actions: CareerRoadmapAction[] = [];
  const seenIds = new Set<string>();

  const addAction = (action: CareerRoadmapAction) => {
    if (!seenIds.has(action.id)) {
      seenIds.add(action.id);
      actions.push(action);
    }
  };

  if (!topRole) {
    return actions;
  }

  // 1. Missing required skills -> build a project
  if (topRole.missingRequiredSkills.length > 0) {
    const primaryGap = topRole.missingRequiredSkills[0];
    addAction({
      id: `roadmap-missing-skill-${primaryGap.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      priority: "High",
      title: `Build project proof with ${primaryGap}`,
      reason: `${primaryGap} is a required skill for ${topRole.roleName} and has no recorded profile or project evidence yet.`,
      expectedBenefit: `Closes a core required skill gap for ${topRole.shortTitle} and strengthens technical proficiency evidence.`,
      moduleLabel: "Projects",
      moduleHref: "/student/projects",
      suggestedTargetLabel: "1 completed project",
      suggestedGoal: {
        title: `Build a project demonstrating ${primaryGap}`,
        category: "Project",
        targetValue: 1,
        deadlineDays: 21,
      },
    });
  }

  // 2. Self-reported but not demonstrated skills -> demonstrate via project
  if (topRole.selfReportedMatches.length > 0) {
    const skillLabel = topRole.selfReportedMatches[0];
    addAction({
      id: "roadmap-verify-self-reported",
      priority: "High",
      title: `Convert self-reported ${skillLabel} into project evidence`,
      reason: `${skillLabel} is listed in your profile skills but has not appeared in a completed or active project's tech stack.`,
      expectedBenefit: `Elevates ${skillLabel} from self-reported partial credit to full demonstrated proficiency.`,
      moduleLabel: "Projects",
      moduleHref: "/student/projects",
      suggestedTargetLabel: "1 project update",
      suggestedGoal: {
        title: `Ship a project using ${skillLabel}`,
        category: "Project",
        targetValue: 1,
        deadlineDays: 14,
      },
    });
  }

  // 3. DSA focus & volume gap
  const dsa = context.dsaAnalytics.dsa;
  if (dsa.totalSolved < 15 || dsa.needsRevisionCount >= 2) {
    const targetSolved = Math.max(10, dsa.totalSolved + 10);
    addAction({
      id: "roadmap-dsa-practice",
      priority: dsa.totalSolved < 5 ? "High" : "Medium",
      title: "Expand solved DSA coverage on core interview topics",
      reason:
        dsa.totalSolved === 0
          ? "No solved DSA problems are recorded yet, leaving problem-solving confidence low."
          : `${dsa.totalSolved} solved DSA problems logged (${dsa.needsRevisionCount} awaiting revision).`,
      expectedBenefit: `Raises problem-solving readiness and evidence confidence for ${topRole.shortTitle} technical screening.`,
      moduleLabel: "DSA Tracker",
      moduleHref: "/student/dsa",
      suggestedTargetLabel: `Solve ${targetSolved} DSA problems`,
      suggestedGoal: {
        title: `Reach ${targetSolved} solved DSA problems`,
        category: "DSA",
        targetValue: targetSolved,
        deadlineDays: 30,
      },
    });
  }

  // 4. Aptitude gap
  const apt = context.aptitudeAnalytics.aptitude;
  if (apt.averageAccuracy === null || apt.averageAccuracy < 70) {
    addAction({
      id: "roadmap-aptitude-drill",
      priority: apt.averageAccuracy !== null && apt.averageAccuracy < 60 ? "High" : "Medium",
      title:
        apt.averageAccuracy === null
          ? "Establish baseline timed aptitude scores"
          : "Lift timed aptitude accuracy above 75%",
      reason:
        apt.averageAccuracy === null
          ? "No aptitude assessments are logged yet, reducing role evidence confidence."
          : `Current average accuracy is ${apt.averageAccuracy}% across ${apt.totalTests} tests.`,
      expectedBenefit:
        "Improves screening test pass reliability and strengthens Analytical Aptitude evidence.",
      moduleLabel: "Aptitude",
      moduleHref: "/student/aptitude",
      suggestedTargetLabel: "Complete 4 timed tests",
      suggestedGoal: {
        title: "Complete 4 timed aptitude practice tests",
        category: "Aptitude",
        targetValue: 4,
        deadlineDays: 14,
      },
    });
  }

  // 5. Mock Interview gap
  const interviews = context.interviewAnalytics.interviews;
  if (
    interviews.totalInterviews < 2 ||
    (interviews.averageOverallScore !== null &&
      interviews.averageOverallScore < 72)
  ) {
    addAction({
      id: "roadmap-mock-interviews",
      priority: interviews.totalInterviews === 0 ? "High" : "Medium",
      title: "Complete structured mock interview rounds",
      reason:
        interviews.totalInterviews === 0
          ? "No mock interview evaluations are recorded yet."
          : `Current overall mock score is ${interviews.averageOverallScore}/100 across ${interviews.totalInterviews} session(s).`,
      expectedBenefit:
        "Builds verified communication, code quality, and problem-solving evidence under interview conditions.",
      moduleLabel: "Mock Interviews",
      moduleHref: "/student/interviews",
      suggestedTargetLabel: "Complete 3 mock interviews",
      suggestedGoal: {
        title: "Complete 3 structured mock interviews",
        category: "Mock Interview",
        targetValue: 3,
        deadlineDays: 21,
      },
    });
  }

  const priorityOrder: Record<CareerRoadmapAction["priority"], number> = {
    High: 0,
    Medium: 1,
    Low: 2,
  };

  return actions.sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
  );
}

export function buildCareerDnaReport(
  dataset: CareerDnaDataset
): CareerDnaReport {
  const todayIso = dataset.todayIso ?? getTodayIsoDate();
  const evidence = extractTechnicalEvidence(dataset);
  const context = buildCareerDimensions(dataset, evidence, todayIso);

  const allRoles = CAREER_ROLE_CATALOGUE.map((role) =>
    evaluateRoleMatch(role, dataset, evidence, context)
  ).sort(
    (a, b) =>
      b.compatibilityScore - a.compatibilityScore ||
      b.demonstratedMatches.length - a.demonstratedMatches.length ||
      b.evidenceConfidence - a.evidenceConfidence ||
      a.roleName.localeCompare(b.roleName)
  );

  const topMatches = allRoles.slice(0, 5);
  const topRole = topMatches[0];

  const availableDims = context.dimensions.filter((d) => d.score !== null);
  const sortedStrongDims = [...availableDims].sort(
    (a, b) => (b.score ?? 0) - (a.score ?? 0)
  );

  const studentName =
    dataset.profile?.full_name ??
    dataset.profile?.email?.split("@")[0] ??
    "Student";

  let identityHeadline = "Baseline Evidence Pending";
  let identitySummary =
    "No verified preparation records are logged yet. Start adding projects, solved DSA problems, aptitude drills, or mock interviews to build your evidence-backed Career DNA.";

  if (availableDims.length > 0 && topRole) {
    const leadDim = sortedStrongDims[0];
    identityHeadline = `${topRole.roleName} Alignment (${topRole.compatibilityScore}% observed match)`;
    identitySummary = `Strongest dimension is ${leadDim.label} (${leadDim.score}/100) with ${evidence.demonstratedSkillNames.length} project-demonstrated technologies and ${evidence.selfReportedSkills.length} self-reported profile skills. Overall evidence confidence for ${topRole.shortTitle} is ${topRole.confidenceLabel} (${topRole.evidenceConfidence}%).`;
  }

  const roadmap = buildCareerRoadmap(topRole, context);

  return {
    generatedAtDate: todayIso,
    studentName,
    identityHeadline,
    identitySummary,
    dimensions: context.dimensions,
    evidenceClassification: context.evidenceClassification,
    topMatches,
    allRoles,
    roadmap,
    preferences: dataset.preferences,
    existingGoalTitles: dataset.goals.map((g) => g.title),
  };
}
