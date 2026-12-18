import type {
  AptitudeTestRow,
  CareerPreferencesRow,
  DsaAttemptRow,
  GoalCategory,
  GoalRow,
  InterviewArenaSessionRow,
  MockInterviewRow,
  ProfileRow,
  ProjectRow,
  StudentSkillRow,
} from "../../types/database";

export interface RiskRecoveryDataset {
  profile: ProfileRow | null;
  skills: StudentSkillRow[];
  dsaAttempts: DsaAttemptRow[];
  projects: ProjectRow[];
  mockInterviews: MockInterviewRow[];
  aptitudeTests: AptitudeTestRow[];
  goals: GoalRow[];
  preferences: CareerPreferencesRow | null;
  arenaSessions?: InterviewArenaSessionRow[];
  todayIso?: string;
}

export type RiskCategory = "Low" | "Moderate" | "High" | "Critical";

export type RiskDimensionCategory = RiskCategory | "Insufficient Data";

export type RiskDimensionKey =
  | "dsa"
  | "technicalSkills"
  | "aptitude"
  | "interviews"
  | "goalsAndConsistency"
  | "careerAlignment";

export interface RiskDimensionAssessment {
  key: RiskDimensionKey;
  label: string;
  riskScore: number | null;
  riskCategory: RiskDimensionCategory;
  weight: number;
  lastActivityDate: string | null;
  daysSinceLastActivity: number | null;
  supportingEvidence: string[];
  explanation: string;
}

export type RecoveryHorizon = "immediate" | "this_week" | "next_30_days";

export type InterventionPriority = "High" | "Medium" | "Low";

export interface PriorityIntervention {
  id: string;
  dimensionKey: RiskDimensionKey;
  priority: InterventionPriority;
  title: string;
  whyRecommended: string;
  expectedImprovement: string;
  moduleLabel: string;
  moduleHref: string;
}

export interface RecoveryActionItem {
  id: string;
  horizon: RecoveryHorizon;
  priority: InterventionPriority;
  title: string;
  target: string;
  reason: string;
  expectedImprovement: string;
  moduleLabel: string;
  moduleHref: string;
  completionStatus: "Completed" | "In Goals" | "Not Started";
  suggestedGoal: {
    title: string;
    category: GoalCategory;
    targetValue: number;
    deadlineDays: number;
  };
}

export interface RiskRecoveryReport {
  generatedAtDate: string;
  studentName: string;
  overallRiskScore: number;
  overallRiskCategory: RiskCategory;
  hasSufficientEvidence: boolean;
  dataConfidenceScore: number;
  dataConfidenceLabel: "Low" | "Moderate" | "High";
  healthSummary: string;
  strongestAreas: RiskDimensionAssessment[];
  urgentAreas: RiskDimensionAssessment[];
  dimensions: RiskDimensionAssessment[];
  interventions: PriorityIntervention[];
  roadmap: {
    immediate: RecoveryActionItem[];
    thisWeek: RecoveryActionItem[];
    next30Days: RecoveryActionItem[];
  };
  targetRoleName: string | null;
  existingGoalTitles: string[];
}
