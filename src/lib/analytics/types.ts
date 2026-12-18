import type {
  AptitudeSection,
  AptitudeTestRow,
  DsaAttemptRow,
  GoalCategory,
  GoalRow,
  GoalStatus,
  InterviewArenaSessionRow,
  InterviewType,
  MockInterviewRow,
  ProfileRow,
  ProjectRow,
  StudentSkillRow,
} from "../../types/database";

export interface StudentAnalyticsDataset {
  profile: ProfileRow | null;
  skills: StudentSkillRow[];
  dsaAttempts: DsaAttemptRow[];
  projects: ProjectRow[];
  mockInterviews: MockInterviewRow[];
  aptitudeTests: AptitudeTestRow[];
  goals: GoalRow[];
  arenaSessions?: InterviewArenaSessionRow[];
  todayIso?: string;
}

export interface DifficultyCountPair {
  total: number;
  solved: number;
}

export interface DsaTopicMasteryItem {
  topic: string;
  totalAttempts: number;
  solvedCount: number;
  attemptedCount: number;
  needsRevisionCount: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  weightedSolvedPoints: number;
  targetPoints: number;
  masteryPercentage: number;
}

export interface StreakHeatmapCell {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface DsaAnalyticsSummary {
  totalAttempted: number;
  totalSolved: number;
  activeAttemptedCount: number;
  needsRevisionCount: number;
  syncedUnverifiedCount?: number;
  githubImportedCount?: number;
  manualCount?: number;
  metadataPendingCount?: number;
  uniqueProblemsCount?: number;
  languageDistribution?: Array<{ language: string; count: number }>;
  currentStreak: number;
  longestStreak: number;
  activeDaysLast30: number;
  difficultyDistribution: {
    easy: DifficultyCountPair;
    medium: DifficultyCountPair;
    hard: DifficultyCountPair;
  };
}

export interface AptitudeSectionSummary {
  section: AptitudeSection;
  totalTests: number;
  averageAccuracy: number | null;
  latestAccuracy: number | null;
  totalQuestions: number;
  totalCorrect: number;
}

export interface AptitudeTrendPoint {
  id: string;
  date: string;
  section: AptitudeSection;
  accuracy: number;
  correctAnswers: number;
  totalQuestions: number;
  timeTakenMinutes: number;
  timePerQuestionMinutes: number;
}

export interface AptitudeAnalyticsSummary {
  totalTests: number;
  averageAccuracy: number | null;
  latestTestAccuracy: number | null;
  averageTimePerQuestionMinutes: number | null;
  sections: {
    quantitative: AptitudeSectionSummary;
    logical: AptitudeSectionSummary;
    verbal: AptitudeSectionSummary;
    mixed: AptitudeSectionSummary;
  };
}

export interface InterviewTrendPoint {
  id: string;
  date: string;
  interviewType: InterviewType;
  interviewer: string | null;
  overallScore: number | null;
  problemSolving: number | null;
  codeQuality: number | null;
  communication: number | null;
  confidence: number | null;
}

export interface InterviewAnalyticsSummary {
  totalInterviews: number;
  averageOverallScore: number | null;
  averageProblemSolving: number | null;
  averageCodeQuality: number | null;
  averageCommunication: number | null;
  averageConfidence: number | null;
  latestInterviewScore: number | null;
  scoreDelta: number | null;
}

export interface TechCoverageItem {
  technology: string;
  count: number;
}

export interface ProjectAnalyticsSummary {
  totalProjects: number;
  completedProjects: number;
  inProgressProjects: number;
  completionPercentage: number;
  skillsCount: number;
  techCoverage: TechCoverageItem[];
}

export interface GoalProgressItem {
  id: string;
  title: string;
  category: GoalCategory;
  currentValue: number;
  targetValue: number;
  progressPercentage: number;
  deadline: string | null;
  effectiveStatus: GoalStatus;
}

export interface GoalAnalyticsSummary {
  totalGoals: number;
  activeGoals: number;
  completedGoals: number;
  overdueGoals: number;
  overallProgressPercentage: number;
  items: GoalProgressItem[];
}

export type WeakAreaSeverity = "Attention" | "Needs Improvement";

export interface WeakAreaFlag {
  id: string;
  area: string;
  module: "dsa" | "interviews" | "aptitude" | "goals";
  reason: string;
  supportingMetric: string;
  suggestedAction: string;
  severity: WeakAreaSeverity;
  href: string;
}

export type RecommendationPriority = "High" | "Medium" | "Low";

export interface RecommendationItem {
  id: string;
  title: string;
  explanation: string;
  supportingEvidence: string;
  priority: RecommendationPriority;
  suggestedAction: string;
  href: string;
  moduleLabel: string;
}

export interface RecentActivityItem {
  id: string;
  module: "dsa" | "projects" | "interviews" | "aptitude" | "goals" | "arena";
  moduleLabel: string;
  title: string;
  detail: string;
  date: string;
  href: string;
}

export interface DashboardKpis {
  dsaSolved: number;
  dsaTotalAttempted: number;
  dsaNeedsRevision: number;
  currentStreak: number;
  averageAptitudeAccuracy: number | null;
  aptitudeTestsCount: number;
  averageInterviewScore: number | null;
  interviewsCount: number;
  interviewScoreDelta: number | null;
  projectCompletionPercentage: number;
  completedProjects: number;
  totalProjects: number;
  activeGoals: number;
  overdueGoals: number;
  totalRecords: number;
}

export interface DashboardProfileMeta {
  fullName: string;
  department: string | null;
  graduationYear: number | null;
  cgpa: number | null;
  targetRole: string | null;
  updatedAt: string | null;
}

export interface PlacementDashboardAnalytics {
  generatedAtDate: string;
  profileMeta: DashboardProfileMeta;
  kpis: DashboardKpis;
  dsa: DsaAnalyticsSummary;
  aptitude: AptitudeAnalyticsSummary;
  interviews: InterviewAnalyticsSummary;
  projects: ProjectAnalyticsSummary;
  goals: GoalAnalyticsSummary;
  topicBreakdown: DsaTopicMasteryItem[];
  streakHeatmap: StreakHeatmapCell[];
  interviewTrend: InterviewTrendPoint[];
  aptitudeTrend: AptitudeTrendPoint[];
  weakAreas: WeakAreaFlag[];
  recommendations: RecommendationItem[];
  recentActivity: RecentActivityItem[];
}
