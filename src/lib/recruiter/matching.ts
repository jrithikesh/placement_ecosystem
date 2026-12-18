import type {
  AptitudeTestRow,
  DsaAttemptRow,
  JobRow,
  MockInterviewRow,
  ProfileRow,
  ProjectRow,
  StudentSkillRow,
} from "../../types/database";
import { CAREER_ROLE_CATALOGUE } from "../career-dna/roles";
import { buildCareerDnaReport, matchesAlias } from "../career-dna";
import type { CareerDnaDataset, CareerDnaReport } from "../career-dna/types";
import type {
  CandidateDiscoverySummary,
  CandidatePrivacyProfile,
  EligibilityCheckItem,
  JobMatchResult,
  OverallEligibilityStatus,
  RawConsentedCandidateRow,
  RecruiterSafeAptitudeTest,
  RecruiterSafeDsaAttempt,
  RecruiterSafeMockInterview,
  RecruiterSafeProject,
  RecruiterSafeSkill,
  SkillRequirementEvaluation,
} from "./types";

export * from "./types";

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Converts a row returned by `get_consented_candidates_for_recruiter` RPC
 * into a strictly consent-sanitized TypeScript structure.
 */
export function mapRpcRowToCandidatePrivacyProfile(
  row: RawConsentedCandidateRow
): CandidatePrivacyProfile {
  return {
    studentId: row.student_id,
    displayName: row.display_name,
    isAnonymized: row.is_anonymized,
    department: row.share_education ? row.department : null,
    graduationYear: row.share_education ? row.graduation_year : null,
    cgpa: row.share_education && row.cgpa !== null ? Number(row.cgpa) : null,
    targetRole: row.target_role,
    githubUrl: row.share_profile_links ? row.github_url : null,
    linkedinUrl: row.share_profile_links ? row.linkedin_url : null,
    leetcodeUrl: row.share_profile_links ? row.leetcode_url : null,
    consent: {
      shareEducation: row.share_education,
      shareAptitudeSummary: row.share_aptitude_summary,
      shareInterviewSummary: row.share_interview_summary,
      shareProfileLinks: row.share_profile_links,
    },
    skills: asArray<RecruiterSafeSkill>(row.skills),
    projects: asArray<RecruiterSafeProject>(row.projects).map((p) => ({
      ...p,
      tech_stack: asArray<string>(p.tech_stack),
      repo_url: row.share_profile_links ? p.repo_url : null,
      live_url: row.share_profile_links ? p.live_url : null,
    })),
    dsaAttempts: asArray<RecruiterSafeDsaAttempt>(row.dsa_attempts),
    aptitudeTests: row.share_aptitude_summary
      ? asArray<RecruiterSafeAptitudeTest>(row.aptitude_tests)
      : [],
    mockInterviews: row.share_interview_summary
      ? asArray<RecruiterSafeMockInterview>(row.mock_interviews)
      : [],
    preferredRoles: asArray<string>(row.preferred_roles),
    preferredTechnologies: asArray<string>(row.preferred_technologies),
  };
}

/**
 * Adapts a recruiter-visible candidate profile to `CareerDnaDataset` using ONLY
 * non-sensitive, consent-permitted fields. Private goals, notes, and email are omitted.
 */
export function buildConsentSafeCareerDna(
  candidate: CandidatePrivacyProfile,
  todayIso?: string
): CareerDnaReport {
  const safeProfile: ProfileRow = {
    id: candidate.studentId,
    full_name: candidate.displayName,
    email: "",
    department: candidate.department,
    graduation_year: candidate.graduationYear,
    cgpa: candidate.cgpa,
    target_role: candidate.targetRole,
    target_companies: null,
    github_url: candidate.githubUrl,
    linkedin_url: candidate.linkedinUrl,
    leetcode_url: candidate.leetcodeUrl,
    resume_url: null,
    updated_at: new Date().toISOString(),
  };

  const safeSkills: StudentSkillRow[] = candidate.skills.map((s) => ({
    id: s.id,
    student_id: candidate.studentId,
    skill_name: s.skill_name,
    category: s.category,
    proficiency: s.proficiency,
    evidence_note: s.evidence_note,
    created_at: new Date().toISOString(),
  }));

  const safeProjects: ProjectRow[] = candidate.projects.map((p) => ({
    id: p.id,
    student_id: candidate.studentId,
    title: p.title,
    description: p.description,
    tech_stack: p.tech_stack,
    status: p.status,
    repo_url: p.repo_url,
    live_url: p.live_url,
    created_at: p.created_at,
  }));

  const safeDsa: DsaAttemptRow[] = candidate.dsaAttempts.map((d) => ({
    id: d.id,
    student_id: candidate.studentId,
    title: d.title,
    platform: d.platform,
    problem_url: null,
    topic: d.topic,
    difficulty: d.difficulty,
    status: d.status,
    notes: null,
    ai_interview_notes: null,
    solved_at: d.solved_at,
    created_at: d.created_at,
  }));

  const safeAptitude: AptitudeTestRow[] = candidate.aptitudeTests.map((a) => ({
    id: a.id,
    student_id: candidate.studentId,
    section: a.section,
    total_questions: a.total_questions,
    correct_answers: a.correct_answers,
    time_taken_minutes: a.time_taken_minutes,
    test_date: a.test_date,
  }));

  const safeInterviews: MockInterviewRow[] = candidate.mockInterviews.map(
    (m) => ({
      id: m.id,
      student_id: candidate.studentId,
      interview_type: m.interview_type,
      interviewer: null,
      problem_solving_score: m.problem_solving_score,
      code_quality_score: m.code_quality_score,
      communication_score: m.communication_score,
      confidence_score: m.confidence_score,
      feedback: null,
      interview_date: m.interview_date,
    })
  );

  const dataset: CareerDnaDataset = {
    profile: safeProfile,
    skills: safeSkills,
    dsaAttempts: safeDsa,
    projects: safeProjects,
    mockInterviews: safeInterviews,
    aptitudeTests: safeAptitude,
    goals: [],
    preferences: {
      student_id: candidate.studentId,
      preferred_roles: candidate.preferredRoles,
      areas_of_interest: [],
      preferred_technologies: candidate.preferredTechnologies,
      career_direction: null,
      updated_at: new Date().toISOString(),
    },
    todayIso,
  };

  return buildCareerDnaReport(dataset);
}

/**
 * Evaluates a candidate's demonstrated vs self-reported match against a single skill string.
 */
function evaluateSingleSkillString(
  requiredSkill: string,
  projects: RecruiterSafeProject[],
  skills: RecruiterSafeSkill[]
): SkillRequirementEvaluation {
  const target = requiredSkill.trim();
  let bestDemonstrated = 0;

  for (const project of projects) {
    const strength = project.status === "Completed" ? 1.0 : 0.75;
    for (const tech of project.tech_stack) {
      if (
        matchesAlias(tech, target) ||
        matchesAlias(target, tech)
      ) {
        bestDemonstrated = Math.max(bestDemonstrated, strength);
      }
    }
  }

  if (bestDemonstrated > 0) {
    return {
      skill: target,
      state: "Demonstrated",
      credit: bestDemonstrated,
    };
  }

  const matchedSelfReported = skills.some(
    (s) =>
      matchesAlias(s.skill_name, target) ||
      matchesAlias(target, s.skill_name)
  );

  if (matchedSelfReported) {
    return {
      skill: target,
      state: "Self-Reported",
      credit: 0.35,
    };
  }

  return {
    skill: target,
    state: "Missing",
    credit: 0,
  };
}

/**
 * Selects the Career DNA role most aligned with the job title and required skills.
 */
function findRelevantCareerDnaRole(
  job: Pick<JobRow, "title" | "description" | "required_skills" | "preferred_skills">,
  careerDna: CareerDnaReport
) {
  const jobText = `${job.title} ${job.description} ${job.required_skills.join(" ")}`.toLowerCase();
  let bestRoleId: string | null = null;
  let bestAffinity = -1;

  for (const roleDef of CAREER_ROLE_CATALOGUE) {
    let affinity = 0;
    const roleKeywords = [roleDef.name, roleDef.shortTitle];
    for (const kw of roleKeywords) {
      if (jobText.includes(kw.toLowerCase())) {
        affinity += 4;
      }
    }
    for (const req of roleDef.requiredSkills) {
      if (
        job.required_skills.some((js) =>
          req.aliases.some(
            (alias) => matchesAlias(js, alias) || matchesAlias(alias, js)
          )
        )
      ) {
        affinity += 2;
      }
    }
    if (affinity > bestAffinity) {
      bestAffinity = affinity;
      bestRoleId = roleDef.id;
    }
  }

  const matchedRole =
    (bestAffinity > 0 && bestRoleId
      ? careerDna.allRoles.find((r) => r.roleId === bestRoleId)
      : null) ?? careerDna.topMatches[0] ?? null;

  if (!matchedRole) {
    return null;
  }

  return {
    roleId: matchedRole.roleId,
    roleName: matchedRole.roleName,
    compatibilityScore: matchedRole.compatibilityScore,
    confidenceScore: matchedRole.evidenceConfidence,
    confidenceLabel: matchedRole.confidenceLabel,
  };
}

/**
 * Deterministic, explainable Job Matching Engine.
 * - Compares required skills, preferred skills, eligibility criteria, project/DSA evidence,
 *   and Career DNA alignment against consent-filtered student records.
 * - Represents missing or unshared student evidence as "Unknown", never automatically as failure.
 * - Never accesses or uses Placement Risk & Recovery scores.
 */
export function evaluateJobMatch(
  job: Pick<
    JobRow,
    | "id"
    | "title"
    | "description"
    | "required_skills"
    | "preferred_skills"
    | "min_cgpa"
    | "min_aptitude_score"
    | "min_dsa_solved"
  >,
  candidate: CandidatePrivacyProfile,
  careerDna: CareerDnaReport
): JobMatchResult {
  const skillEvaluations: SkillRequirementEvaluation[] = [];
  const matchedRequiredSkills: string[] = [];
  const selfReportedRequiredSkills: string[] = [];
  const missingRequiredSkills: string[] = [];
  const matchedPreferredSkills: string[] = [];
  const selfReportedPreferredSkills: string[] = [];
  const missingPreferredSkills: string[] = [];

  let requiredCreditSum = 0;
  for (const reqSkill of job.required_skills) {
    const evalItem = evaluateSingleSkillString(
      reqSkill,
      candidate.projects,
      candidate.skills
    );
    skillEvaluations.push(evalItem);
    requiredCreditSum += evalItem.credit;
    if (evalItem.state === "Demonstrated") {
      matchedRequiredSkills.push(evalItem.skill);
    } else if (evalItem.state === "Self-Reported") {
      selfReportedRequiredSkills.push(evalItem.skill);
    } else {
      missingRequiredSkills.push(evalItem.skill);
    }
  }

  let preferredCreditSum = 0;
  for (const prefSkill of job.preferred_skills) {
    const evalItem = evaluateSingleSkillString(
      prefSkill,
      candidate.projects,
      candidate.skills
    );
    preferredCreditSum += evalItem.credit;
    if (evalItem.state === "Demonstrated") {
      matchedPreferredSkills.push(evalItem.skill);
    } else if (evalItem.state === "Self-Reported") {
      selfReportedPreferredSkills.push(evalItem.skill);
    } else {
      missingPreferredSkills.push(evalItem.skill);
    }
  }

  // Quantitative evidence from Career DNA dimensions & counts
  const solvedDsaCount = candidate.dsaAttempts.filter(
    (d) => d.status === "Solved"
  ).length;
  const totalDsaCount = candidate.dsaAttempts.length;

  let aptitudeAccuracy: number | null = null;
  if (candidate.consent.shareAptitudeSummary && candidate.aptitudeTests.length > 0) {
    const sumAcc = candidate.aptitudeTests.reduce((acc, test) => {
      return acc + (test.total_questions > 0 ? (test.correct_answers / test.total_questions) * 100 : 0);
    }, 0);
    aptitudeAccuracy = Math.round(sumAcc / candidate.aptitudeTests.length);
  }

  // Eligibility checks (strictly separating Unknown from Not Met)
  const eligibilityChecks: EligibilityCheckItem[] = [];
  const unknownCriteria: string[] = [];
  const eligibilityCredits: number[] = [];

  if (job.min_cgpa !== null) {
    if (!candidate.consent.shareEducation || candidate.cgpa === null) {
      eligibilityChecks.push({
        criterion: "Minimum CGPA",
        requiredLabel: `${Number(job.min_cgpa).toFixed(2)}`,
        observedLabel: "Unknown (not shared or unavailable)",
        status: "Unknown",
      });
      unknownCriteria.push(
        "CGPA threshold could not be checked because academic details are unknown or not shared."
      );
    } else if (candidate.cgpa >= Number(job.min_cgpa)) {
      eligibilityChecks.push({
        criterion: "Minimum CGPA",
        requiredLabel: `${Number(job.min_cgpa).toFixed(2)}`,
        observedLabel: `${candidate.cgpa.toFixed(2)}`,
        status: "Met",
      });
      eligibilityCredits.push(100);
    } else {
      eligibilityChecks.push({
        criterion: "Minimum CGPA",
        requiredLabel: `${Number(job.min_cgpa).toFixed(2)}`,
        observedLabel: `${candidate.cgpa.toFixed(2)}`,
        status: "Not Met",
      });
      eligibilityCredits.push(
        clampScore((candidate.cgpa / Number(job.min_cgpa)) * 70)
      );
    }
  } else {
    eligibilityChecks.push({
      criterion: "Minimum CGPA",
      requiredLabel: "Not specified",
      observedLabel:
        candidate.consent.shareEducation && candidate.cgpa !== null
          ? `${candidate.cgpa.toFixed(2)}`
          : "Not shared",
      status: "Not Required",
    });
  }

  if (job.min_dsa_solved !== null) {
    if (totalDsaCount === 0) {
      eligibilityChecks.push({
        criterion: "DSA Problems Solved",
        requiredLabel: `${job.min_dsa_solved}+ solved`,
        observedLabel: "Unknown (no DSA logs recorded)",
        status: "Unknown",
      });
      unknownCriteria.push(
        "Minimum solved DSA threshold is unknown because no DSA attempts have been recorded."
      );
    } else if (solvedDsaCount >= job.min_dsa_solved) {
      eligibilityChecks.push({
        criterion: "DSA Problems Solved",
        requiredLabel: `${job.min_dsa_solved}+ solved`,
        observedLabel: `${solvedDsaCount} solved`,
        status: "Met",
      });
      eligibilityCredits.push(100);
    } else {
      eligibilityChecks.push({
        criterion: "DSA Problems Solved",
        requiredLabel: `${job.min_dsa_solved}+ solved`,
        observedLabel: `${solvedDsaCount} solved`,
        status: "Not Met",
      });
      eligibilityCredits.push(
        clampScore((solvedDsaCount / Math.max(1, job.min_dsa_solved)) * 80)
      );
    }
  }

  if (job.min_aptitude_score !== null) {
    if (!candidate.consent.shareAptitudeSummary || aptitudeAccuracy === null) {
      eligibilityChecks.push({
        criterion: "Minimum Aptitude Score",
        requiredLabel: `${job.min_aptitude_score}%`,
        observedLabel: candidate.consent.shareAptitudeSummary
          ? "Unknown (no aptitude tests recorded)"
          : "Unknown (not shared by student)",
        status: "Unknown",
      });
      unknownCriteria.push(
        "Aptitude eligibility could not be verified because aptitude data is unrecorded or unshared."
      );
    } else if (aptitudeAccuracy >= job.min_aptitude_score) {
      eligibilityChecks.push({
        criterion: "Minimum Aptitude Score",
        requiredLabel: `${job.min_aptitude_score}%`,
        observedLabel: `${aptitudeAccuracy}% avg accuracy`,
        status: "Met",
      });
      eligibilityCredits.push(100);
    } else {
      eligibilityChecks.push({
        criterion: "Minimum Aptitude Score",
        requiredLabel: `${job.min_aptitude_score}%`,
        observedLabel: `${aptitudeAccuracy}% avg accuracy`,
        status: "Not Met",
      });
      eligibilityCredits.push(
        clampScore((aptitudeAccuracy / Math.max(1, job.min_aptitude_score)) * 80)
      );
    }
  }

  const relevantCriteria = eligibilityChecks.filter(
    (c) => c.status !== "Not Required"
  );
  const hasUnmet = relevantCriteria.some((c) => c.status === "Not Met");
  const hasUnknown = relevantCriteria.some((c) => c.status === "Unknown");
  const hasMet = relevantCriteria.some((c) => c.status === "Met");

  let eligibilityStatus: OverallEligibilityStatus = "Met";
  if (relevantCriteria.length === 0) {
    eligibilityStatus = "Met";
  } else if (hasUnmet && !hasMet && !hasUnknown) {
    eligibilityStatus = "Unmet";
  } else if (hasUnmet) {
    eligibilityStatus = "Partial";
  } else if (hasUnknown && !hasMet) {
    eligibilityStatus = "Unknown";
  } else if (hasUnknown) {
    eligibilityStatus = "Partial";
  }

  // Weighted observed-factor scoring (missing/unknown dimensions are omitted from denominator)
  let weightedScoreSum = 0;
  let observedWeightSum = 0;
  let totalPossibleWeight = 0;

  if (job.required_skills.length > 0) {
    totalPossibleWeight += 0.4;
    if (candidate.projects.length > 0 || candidate.skills.length > 0) {
      const reqPct = clampScore(
        (requiredCreditSum / job.required_skills.length) * 100
      );
      weightedScoreSum += reqPct * 0.4;
      observedWeightSum += 0.4;
    }
  }

  if (job.preferred_skills.length > 0) {
    totalPossibleWeight += 0.1;
    if (candidate.projects.length > 0 || candidate.skills.length > 0) {
      const prefPct = clampScore(
        (preferredCreditSum / job.preferred_skills.length) * 100
      );
      weightedScoreSum += prefPct * 0.1;
      observedWeightSum += 0.1;
    }
  }

  // Technical & DSA evidence
  totalPossibleWeight += 0.25;
  const projectDim = careerDna.dimensions.find(
    (d) => d.key === "projectExperience"
  );
  const problemDim = careerDna.dimensions.find(
    (d) => d.key === "problemSolving"
  );
  const techEvidenceSamples = [projectDim?.score, problemDim?.score].filter(
    (v): v is number => v !== null && v !== undefined
  );
  if (techEvidenceSamples.length > 0) {
    const techAvg =
      techEvidenceSamples.reduce((a, b) => a + b, 0) /
      techEvidenceSamples.length;
    weightedScoreSum += techAvg * 0.25;
    observedWeightSum += 0.25;
  }

  // Career DNA alignment (only count into observed weight when Career DNA has >0 evidence confidence)
  const relevantRole = findRelevantCareerDnaRole(job, careerDna);
  totalPossibleWeight += 0.15;
  if (
    relevantRole &&
    relevantRole.confidenceScore > 0 &&
    relevantRole.compatibilityScore !== null &&
    relevantRole.compatibilityScore !== undefined
  ) {
    weightedScoreSum += relevantRole.compatibilityScore * 0.15;
    observedWeightSum += 0.15;
  }

  // Eligibility criteria component (only counted if at least one criterion was verifiable)
  if (relevantCriteria.length > 0) {
    totalPossibleWeight += 0.1;
    if (eligibilityCredits.length > 0) {
      const eligAvg =
        eligibilityCredits.reduce((a, b) => a + b, 0) /
        eligibilityCredits.length;
      weightedScoreSum += eligAvg * 0.1;
      observedWeightSum += 0.1;
    }
  }

  const matchScore =
    observedWeightSum > 0
      ? clampScore(weightedScoreSum / observedWeightSum)
      : null;

  const evidenceCompleteness =
    totalPossibleWeight > 0
      ? clampScore((observedWeightSum / totalPossibleWeight) * 100)
      : 0;

  // Explainable factors
  const matchReasons: string[] = [];
  if (matchedRequiredSkills.length > 0) {
    matchReasons.push(
      `Demonstrated required skills in projects: ${matchedRequiredSkills.join(", ")}.`
    );
  }
  if (selfReportedRequiredSkills.length > 0) {
    matchReasons.push(
      `Self-reported skills pending project verification: ${selfReportedRequiredSkills.join(", ")}.`
    );
  }
  if (matchedPreferredSkills.length > 0) {
    matchReasons.push(
      `Preferred technologies demonstrated: ${matchedPreferredSkills.join(", ")}.`
    );
  }
  if (candidate.projects.length > 0) {
    const completedProjects = candidate.projects.filter(
      (p) => p.status === "Completed"
    ).length;
    matchReasons.push(
      `Portfolio includes ${candidate.projects.length} tracked project${candidate.projects.length === 1 ? "" : "s"} (${completedProjects} completed).`
    );
  }
  if (
    relevantRole &&
    relevantRole.confidenceScore > 0 &&
    relevantRole.compatibilityScore !== null
  ) {
    matchReasons.push(
      `Career DNA shows ${relevantRole.compatibilityScore}% compatibility with ${relevantRole.roleName}.`
    );
  }
  if (matchReasons.length === 0) {
    matchReasons.push(
      "Insufficient recorded project or skill evidence to explain role fit."
    );
  }

  const missingRequirements: string[] = [];
  if (missingRequiredSkills.length > 0) {
    missingRequirements.push(
      `Missing required skills: ${missingRequiredSkills.join(", ")}.`
    );
  }
  for (const check of eligibilityChecks) {
    if (check.status === "Not Met") {
      missingRequirements.push(
        `${check.criterion} below target (${check.observedLabel} vs required ${check.requiredLabel}).`
      );
    }
  }

  return {
    jobId: job.id,
    jobTitle: job.title,
    matchScore,
    evidenceCompleteness,
    eligibilityStatus,
    matchedRequiredSkills,
    selfReportedRequiredSkills,
    missingRequiredSkills,
    matchedPreferredSkills,
    selfReportedPreferredSkills,
    missingPreferredSkills,
    skillEvaluations,
    eligibilityChecks,
    relevantCareerDnaRole: relevantRole,
    matchReasons,
    missingRequirements,
    unknownCriteria,
  };
}

/**
 * Builds the full recruiter-facing summary for a consented candidate, optionally
 * paired with a specific job match calculation.
 */
export function buildCandidateDiscoverySummary(
  candidate: CandidatePrivacyProfile,
  targetJob?: JobRow | null,
  todayIso?: string
): CandidateDiscoverySummary {
  const careerDna = buildConsentSafeCareerDna(candidate, todayIso);
  const solvedAttempts = candidate.dsaAttempts.filter(
    (d) => d.status === "Solved"
  );
  const topicCounts = new Map<string, number>();
  for (const d of solvedAttempts) {
    topicCounts.set(d.topic, (topicCounts.get(d.topic) ?? 0) + 1);
  }
  const topTopics = Array.from(topicCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([topic]) => topic);

  let averageAccuracy: number | null = null;
  if (candidate.consent.shareAptitudeSummary && candidate.aptitudeTests.length > 0) {
    const sum = candidate.aptitudeTests.reduce((acc, t) => {
      return acc + (t.total_questions > 0 ? (t.correct_answers / t.total_questions) * 100 : 0);
    }, 0);
    averageAccuracy = Math.round(sum / candidate.aptitudeTests.length);
  }

  let averageInterviewScore: number | null = null;
  if (candidate.consent.shareInterviewSummary && candidate.mockInterviews.length > 0) {
    const interviewScores = candidate.mockInterviews
      .map((m) => {
        const dims = [
          m.problem_solving_score,
          m.code_quality_score,
          m.communication_score,
          m.confidence_score,
        ].filter((v): v is number => v !== null);
        if (dims.length === 0) return null;
        return dims.reduce((a, b) => a + b, 0) / dims.length;
      })
      .filter((v): v is number => v !== null);

    if (interviewScores.length > 0) {
      averageInterviewScore = Math.round(
        interviewScores.reduce((a, b) => a + b, 0) / interviewScores.length
      );
    }
  }

  const topRole = careerDna.topMatches[0] ?? null;

  return {
    candidate,
    demonstratedSkills: careerDna.evidenceClassification.demonstratedSkills,
    selfReportedSkills: careerDna.evidenceClassification.selfReportedSkills.map(
      (s) => ({
        skillName: s.skillName,
        category: s.category,
        proficiency: s.proficiency,
      })
    ),
    dsaSummary: {
      totalAttempted: candidate.dsaAttempts.length,
      totalSolved: solvedAttempts.length,
      needsRevision: candidate.dsaAttempts.filter(
        (d) => d.status === "Needs Revision"
      ).length,
      topTopics,
    },
    projectSummary: {
      total: candidate.projects.length,
      completed: candidate.projects.filter((p) => p.status === "Completed")
        .length,
      inProgress: candidate.projects.filter((p) => p.status === "In Progress")
        .length,
      technologies: careerDna.evidenceClassification.demonstratedSkills,
    },
    aptitudeSummary: {
      shared: candidate.consent.shareAptitudeSummary,
      totalTests: candidate.aptitudeTests.length,
      averageAccuracy,
    },
    interviewSummary: {
      shared: candidate.consent.shareInterviewSummary,
      totalInterviews: candidate.mockInterviews.length,
      averageScore: averageInterviewScore,
    },
    topCareerDnaRole: topRole
      ? {
          roleId: topRole.roleId,
          roleName: topRole.roleName,
          compatibilityScore: topRole.compatibilityScore,
          confidenceScore: topRole.evidenceConfidence,
          confidenceLabel: topRole.confidenceLabel,
        }
      : null,
    careerDna,
    jobMatch: targetJob ? evaluateJobMatch(targetJob, candidate, careerDna) : null,
  };
}
