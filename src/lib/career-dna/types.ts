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

export interface CareerDnaDataset {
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

export interface SkillRequirement {
  label: string;
  aliases: string[];
}

export interface RoleWeightConfig {
  technicalSkills: number;
  problemSolving: number;
  projects: number;
  aptitude: number;
  interviewReadiness: number;
}

export interface CareerRoleDefinition {
  id: string;
  name: string;
  shortTitle: string;
  description: string;
  requiredSkills: SkillRequirement[];
  preferredSkills: SkillRequirement[];
  dsaFocusTopics: string[];
  expectations: {
    minDsaSolved: number;
    minProjectsCompleted: number;
    minAptitudeAccuracy: number;
    minInterviewScore: number;
  };
  weights: RoleWeightConfig;
}

export type DimensionStatus =
  | "Strong"
  | "Developing"
  | "Needs Work"
  | "Insufficient Data";

export type CareerDnaDimensionKey =
  | "technicalProficiency"
  | "problemSolving"
  | "analyticalAptitude"
  | "interviewReadiness"
  | "projectExperience";

export interface CareerDnaDimension {
  key: CareerDnaDimensionKey;
  label: string;
  score: number | null;
  status: DimensionStatus;
  summary: string;
  evidencePoints: string[];
}

export interface SelfReportedSkillItem {
  skillName: string;
  category: string | null;
  proficiency: StudentSkillRow["proficiency"];
  evidenceNote: string | null;
}

export interface EvidenceClassification {
  demonstratedSkills: string[];
  selfReportedSkills: SelfReportedSkillItem[];
  assessedAbilities: string[];
  inferredStrengths: string[];
}

export type ConfidenceLabel = "Low" | "Moderate" | "High";
export type GapSeverity = "Low" | "Moderate" | "High";

export interface RoleDimensionContribution {
  dimension: string;
  score: number | null;
  weight: number;
}

export interface RoleWeakDimension {
  dimension: string;
  score: number | null;
  reason: string;
}

export interface RoleMatchResult {
  roleId: string;
  roleName: string;
  shortTitle: string;
  description: string;
  compatibilityScore: number;
  evidenceConfidence: number;
  confidenceLabel: ConfidenceLabel;
  skillGapSeverity: GapSeverity;
  demonstratedMatches: string[];
  selfReportedMatches: string[];
  missingRequiredSkills: string[];
  missingPreferredSkills: string[];
  weakDimensions: RoleWeakDimension[];
  projectGaps: string[];
  topMatchingStrengths: string[];
  explanation: string;
  dimensionBreakdown: RoleDimensionContribution[];
  matchesUserPreference: boolean;
}

export interface CareerRoadmapAction {
  id: string;
  priority: "High" | "Medium" | "Low";
  title: string;
  reason: string;
  expectedBenefit: string;
  moduleLabel: string;
  moduleHref: string;
  suggestedTargetLabel: string;
  suggestedGoal: {
    title: string;
    category: GoalCategory;
    targetValue: number;
    deadlineDays: number;
  };
}

export interface CareerDnaReport {
  generatedAtDate: string;
  studentName: string;
  identityHeadline: string;
  identitySummary: string;
  dimensions: CareerDnaDimension[];
  evidenceClassification: EvidenceClassification;
  topMatches: RoleMatchResult[];
  allRoles: RoleMatchResult[];
  roadmap: CareerRoadmapAction[];
  preferences: CareerPreferencesRow | null;
  existingGoalTitles: string[];
}
