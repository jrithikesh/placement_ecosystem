import type {
  CompanyRow,
  ConsentedCandidateRpcRow,
  DsaAttemptRow,
  JobApplicationRow,
  JobApplicationStatus,
  JobRow,
  MockInterviewRow,
  AptitudeTestRow,
  ProjectRow,
  RecruiterNoteRow,
  RecruiterProfileRow,
  StudentSkillRow,
} from "../../types/database";
import type { CareerDnaReport } from "../career-dna/types";

export interface RecruiterSafeSkill {
  id: string;
  skill_name: string;
  category: string | null;
  proficiency: StudentSkillRow["proficiency"];
  evidence_note: string | null;
}

export interface RecruiterSafeProject {
  id: string;
  title: string;
  description: string | null;
  tech_stack: string[];
  status: ProjectRow["status"];
  repo_url: string | null;
  live_url: string | null;
  created_at: string;
}

export interface RecruiterSafeDsaAttempt {
  id: string;
  title: string;
  platform: string;
  topic: string;
  difficulty: DsaAttemptRow["difficulty"];
  status: DsaAttemptRow["status"];
  solved_at: string | null;
  created_at: string;
}

export interface RecruiterSafeAptitudeTest {
  id: string;
  section: AptitudeTestRow["section"];
  total_questions: number;
  correct_answers: number;
  time_taken_minutes: number;
  test_date: string | null;
}

export interface RecruiterSafeMockInterview {
  id: string;
  interview_type: MockInterviewRow["interview_type"];
  problem_solving_score: number | null;
  code_quality_score: number | null;
  communication_score: number | null;
  confidence_score: number | null;
  interview_date: string | null;
}

export interface CandidatePrivacyProfile {
  studentId: string;
  displayName: string;
  isAnonymized: boolean;
  department: string | null;
  graduationYear: number | null;
  cgpa: number | null;
  targetRole: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  leetcodeUrl: string | null;
  consent: {
    shareEducation: boolean;
    shareAptitudeSummary: boolean;
    shareInterviewSummary: boolean;
    shareProfileLinks: boolean;
  };
  skills: RecruiterSafeSkill[];
  projects: RecruiterSafeProject[];
  dsaAttempts: RecruiterSafeDsaAttempt[];
  aptitudeTests: RecruiterSafeAptitudeTest[];
  mockInterviews: RecruiterSafeMockInterview[];
  preferredRoles: string[];
  preferredTechnologies: string[];
}

export type SkillEvidenceState = "Demonstrated" | "Self-Reported" | "Missing";

export interface SkillRequirementEvaluation {
  skill: string;
  state: SkillEvidenceState;
  credit: number;
}

export type EligibilityCheckStatus = "Met" | "Not Met" | "Unknown" | "Not Required";

export interface EligibilityCheckItem {
  criterion: string;
  requiredLabel: string;
  observedLabel: string;
  status: EligibilityCheckStatus;
}

export type OverallEligibilityStatus = "Met" | "Partial" | "Unknown" | "Unmet";

export interface JobMatchResult {
  jobId: string;
  jobTitle: string;
  matchScore: number | null;
  evidenceCompleteness: number;
  eligibilityStatus: OverallEligibilityStatus;
  matchedRequiredSkills: string[];
  selfReportedRequiredSkills: string[];
  missingRequiredSkills: string[];
  matchedPreferredSkills: string[];
  selfReportedPreferredSkills: string[];
  missingPreferredSkills: string[];
  skillEvaluations: SkillRequirementEvaluation[];
  eligibilityChecks: EligibilityCheckItem[];
  relevantCareerDnaRole: {
    roleId: string;
    roleName: string;
    compatibilityScore: number | null;
    confidenceScore: number;
    confidenceLabel: string;
  } | null;
  matchReasons: string[];
  missingRequirements: string[];
  unknownCriteria: string[];
}

export interface CandidateDiscoverySummary {
  candidate: CandidatePrivacyProfile;
  demonstratedSkills: string[];
  selfReportedSkills: Array<{
    skillName: string;
    category: string | null;
    proficiency: StudentSkillRow["proficiency"];
  }>;
  dsaSummary: {
    totalAttempted: number;
    totalSolved: number;
    needsRevision: number;
    topTopics: string[];
  };
  projectSummary: {
    total: number;
    completed: number;
    inProgress: number;
    technologies: string[];
  };
  aptitudeSummary: {
    shared: boolean;
    totalTests: number;
    averageAccuracy: number | null;
  };
  interviewSummary: {
    shared: boolean;
    totalInterviews: number;
    averageScore: number | null;
  };
  topCareerDnaRole: {
    roleId: string;
    roleName: string;
    compatibilityScore: number | null;
    confidenceScore: number;
    confidenceLabel: string;
  } | null;
  careerDna: CareerDnaReport;
  jobMatch: JobMatchResult | null;
}

export interface RecruiterDashboardSummary {
  company: CompanyRow;
  recruiterProfile: RecruiterProfileRow;
  kpis: {
    activeJobs: number;
    draftJobs: number;
    closedJobs: number;
    totalApplications: number;
    shortlistedCandidates: number;
    awaitingReview: number;
  };
  pipeline: Array<{
    stage: JobApplicationStatus;
    count: number;
  }>;
  recentActivity: Array<{
    id: string;
    type: "application" | "job" | "note";
    title: string;
    subtitle: string;
    timestamp: string;
    href: string;
  }>;
  jobs: Array<
    JobRow & {
      applicationCount: number;
      shortlistedCount: number;
    }
  >;
}

export interface ApplicationWithCandidateMatch {
  application: JobApplicationRow;
  candidate: CandidateDiscoverySummary;
  jobMatch: JobMatchResult;
  notes: RecruiterNoteRow[];
}

export type RawConsentedCandidateRow = ConsentedCandidateRpcRow;
