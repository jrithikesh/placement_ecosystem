export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type SkillProficiency = "Beginner" | "Intermediate" | "Advanced";

export type DsaDifficulty = "Easy" | "Medium" | "Hard";

export type DsaStatus =
  | "Solved"
  | "Attempted"
  | "Needs Revision"
  | "Synced from GitHub";

export type DsaSource = "manual" | "github";
export type DsaMetadataSource =
  | "manual"
  | "github_file"
  | "github_readme"
  | "external_api"
  | "pending";
export type DsaMetadataConfidence = "verified" | "inferred" | "pending";
export type DsaVerificationStatus =
  | "manual"
  | "github_solution_uploaded"
  | "leetcode_verified"
  | "attempted";
export type GitHubSyncStatus =
  | "connected"
  | "syncing"
  | "completed"
  | "no_new_problems"
  | "failed"
  | "disconnected";

export type ProjectStatus = "In Progress" | "Completed";

export type InterviewType = "Technical" | "HR" | "System Design";

export type AptitudeSection = "Quantitative" | "Logical" | "Verbal" | "Mixed";

export type GoalCategory =
  | "DSA"
  | "Project"
  | "Mock Interview"
  | "Aptitude"
  | "Other";

export type GoalStatus = "Active" | "Completed" | "Overdue";

export type ProfileRow = {
  id: string;
  full_name: string;
  email: string;
  department: string | null;
  graduation_year: number | null;
  cgpa: number | null;
  target_role: string | null;
  target_companies: string[] | null;
  github_url: string | null;
  linkedin_url: string | null;
  leetcode_url: string | null;
  resume_url: string | null;
  updated_at: string;
};

export type ProfileInsert = {
  id: string;
  full_name: string;
  email: string;
  department?: string | null;
  graduation_year?: number | null;
  cgpa?: number | null;
  target_role?: string | null;
  target_companies?: string[] | null;
  github_url?: string | null;
  linkedin_url?: string | null;
  leetcode_url?: string | null;
  resume_url?: string | null;
  updated_at?: string;
};

export type ProfileUpdate = {
  id?: string;
  full_name?: string;
  email?: string;
  department?: string | null;
  graduation_year?: number | null;
  cgpa?: number | null;
  target_role?: string | null;
  target_companies?: string[] | null;
  github_url?: string | null;
  linkedin_url?: string | null;
  leetcode_url?: string | null;
  resume_url?: string | null;
  updated_at?: string;
};

export type StudentSkillRow = {
  id: string;
  student_id: string;
  skill_name: string;
  category: string | null;
  proficiency: SkillProficiency;
  evidence_note: string | null;
  created_at: string;
};

export type StudentSkillInsert = {
  id?: string;
  student_id: string;
  skill_name: string;
  category?: string | null;
  proficiency: SkillProficiency;
  evidence_note?: string | null;
  created_at?: string;
};

export type StudentSkillUpdate = {
  id?: string;
  student_id?: string;
  skill_name?: string;
  category?: string | null;
  proficiency?: SkillProficiency;
  evidence_note?: string | null;
  created_at?: string;
};

export type DsaAttemptRow = {
  id: string;
  student_id: string;
  title: string;
  platform: string;
  problem_url: string | null;
  topic: string;
  difficulty: DsaDifficulty | null;
  status: DsaStatus;
  notes: string | null;
  ai_interview_notes: Json | null;
  solved_at: string | null;
  created_at: string;
  source?: DsaSource;
  source_repository_url?: string | null;
  source_file_url?: string | null;
  source_file_path?: string | null;
  problem_slug?: string | null;
  programming_language?: string | null;
  metadata_source?: DsaMetadataSource;
  metadata_confidence?: DsaMetadataConfidence;
  verification_status?: DsaVerificationStatus;
  manual_override_fields?: string[];
};

export type DsaAttemptInsert = {
  id?: string;
  student_id: string;
  title: string;
  platform: string;
  problem_url?: string | null;
  topic: string;
  difficulty?: DsaDifficulty | null;
  status: DsaStatus;
  notes?: string | null;
  ai_interview_notes?: Json | null;
  solved_at?: string | null;
  created_at?: string;
  source?: DsaSource;
  source_repository_url?: string | null;
  source_file_url?: string | null;
  source_file_path?: string | null;
  problem_slug?: string | null;
  programming_language?: string | null;
  metadata_source?: DsaMetadataSource;
  metadata_confidence?: DsaMetadataConfidence;
  verification_status?: DsaVerificationStatus;
  manual_override_fields?: string[];
};

export type DsaAttemptUpdate = {
  id?: string;
  student_id?: string;
  title?: string;
  platform?: string;
  problem_url?: string | null;
  topic?: string;
  difficulty?: DsaDifficulty | null;
  status?: DsaStatus;
  notes?: string | null;
  ai_interview_notes?: Json | null;
  solved_at?: string | null;
  created_at?: string;
  source?: DsaSource;
  source_repository_url?: string | null;
  source_file_url?: string | null;
  source_file_path?: string | null;
  problem_slug?: string | null;
  programming_language?: string | null;
  metadata_source?: DsaMetadataSource;
  metadata_confidence?: DsaMetadataConfidence;
  verification_status?: DsaVerificationStatus;
  manual_override_fields?: string[];
};

export type GitHubConnectionRow = {
  id: string;
  student_id: string;
  github_user_id: number;
  github_username: string;
  github_profile_url: string;
  avatar_url: string | null;
  selected_repository_id: number | null;
  selected_repository_name: string | null;
  selected_repository_url: string | null;
  selected_repository_branch: string | null;
  access_token_encrypted: string | null;
  token_expires_at: string | null;
  connected_at: string;
  last_synced_at: string | null;
  sync_status: GitHubSyncStatus;
  sync_error: string | null;
  last_imported_count: number;
  updated_at: string;
};

export type GitHubConnectionInsert = {
  id?: string;
  student_id: string;
  github_user_id: number;
  github_username: string;
  github_profile_url: string;
  avatar_url?: string | null;
  selected_repository_id?: number | null;
  selected_repository_name?: string | null;
  selected_repository_url?: string | null;
  selected_repository_branch?: string | null;
  access_token_encrypted?: string | null;
  token_expires_at?: string | null;
  connected_at?: string;
  last_synced_at?: string | null;
  sync_status?: GitHubSyncStatus;
  sync_error?: string | null;
  last_imported_count?: number;
  updated_at?: string;
};

export type GitHubConnectionUpdate = Partial<GitHubConnectionInsert>;

export type GitHubImportRow = {
  id: string;
  student_id: string;
  repository_id: number;
  file_path: string;
  commit_sha: string;
  blob_sha: string | null;
  problem_slug: string | null;
  dsa_attempt_id: string;
  imported_at: string;
  last_updated_at: string;
};

export type GitHubImportInsert = {
  id?: string;
  student_id: string;
  repository_id: number;
  file_path: string;
  commit_sha: string;
  blob_sha?: string | null;
  problem_slug?: string | null;
  dsa_attempt_id: string;
  imported_at?: string;
  last_updated_at?: string;
};

export type GitHubImportUpdate = Partial<GitHubImportInsert>;

export type ProjectRow = {
  id: string;
  student_id: string;
  title: string;
  description: string | null;
  tech_stack: string[] | null;
  status: ProjectStatus;
  repo_url: string | null;
  live_url: string | null;
  created_at: string;
};

export type ProjectInsert = {
  id?: string;
  student_id: string;
  title: string;
  description?: string | null;
  tech_stack?: string[] | null;
  status: ProjectStatus;
  repo_url?: string | null;
  live_url?: string | null;
  created_at?: string;
};

export type ProjectUpdate = {
  id?: string;
  student_id?: string;
  title?: string;
  description?: string | null;
  tech_stack?: string[] | null;
  status?: ProjectStatus;
  repo_url?: string | null;
  live_url?: string | null;
  created_at?: string;
};

export type MockInterviewRow = {
  id: string;
  student_id: string;
  interview_type: InterviewType;
  interviewer: string | null;
  problem_solving_score: number | null;
  code_quality_score: number | null;
  communication_score: number | null;
  confidence_score: number | null;
  feedback: string | null;
  interview_date: string | null;
};

export type MockInterviewInsert = {
  id?: string;
  student_id: string;
  interview_type: InterviewType;
  interviewer?: string | null;
  problem_solving_score?: number | null;
  code_quality_score?: number | null;
  communication_score?: number | null;
  confidence_score?: number | null;
  feedback?: string | null;
  interview_date?: string | null;
};

export type MockInterviewUpdate = {
  id?: string;
  student_id?: string;
  interview_type?: InterviewType;
  interviewer?: string | null;
  problem_solving_score?: number | null;
  code_quality_score?: number | null;
  communication_score?: number | null;
  confidence_score?: number | null;
  feedback?: string | null;
  interview_date?: string | null;
};

export type AptitudeTestRow = {
  id: string;
  student_id: string;
  section: AptitudeSection;
  total_questions: number;
  correct_answers: number;
  time_taken_minutes: number;
  test_date: string | null;
};

export type AptitudeTestInsert = {
  id?: string;
  student_id: string;
  section: AptitudeSection;
  total_questions: number;
  correct_answers: number;
  time_taken_minutes: number;
  test_date?: string | null;
};

export type AptitudeTestUpdate = {
  id?: string;
  student_id?: string;
  section?: AptitudeSection;
  total_questions?: number;
  correct_answers?: number;
  time_taken_minutes?: number;
  test_date?: string | null;
};

export type GoalRow = {
  id: string;
  student_id: string;
  title: string;
  category: GoalCategory;
  target_value: number;
  current_value: number;
  deadline: string | null;
  status: GoalStatus;
};

export type GoalInsert = {
  id?: string;
  student_id: string;
  title: string;
  category: GoalCategory;
  target_value: number;
  current_value?: number;
  deadline?: string | null;
  status: GoalStatus;
};

export type GoalUpdate = {
  id?: string;
  student_id?: string;
  title?: string;
  category?: GoalCategory;
  target_value?: number;
  current_value?: number;
  deadline?: string | null;
  status?: GoalStatus;
};

export type CareerPreferencesRow = {
  student_id: string;
  preferred_roles: string[];
  areas_of_interest: string[];
  preferred_technologies: string[];
  career_direction: string | null;
  updated_at: string;
};

export type CareerPreferencesInsert = {
  student_id: string;
  preferred_roles?: string[];
  areas_of_interest?: string[];
  preferred_technologies?: string[];
  career_direction?: string | null;
  updated_at?: string;
};

export type CareerPreferencesUpdate = {
  student_id?: string;
  preferred_roles?: string[];
  areas_of_interest?: string[];
  preferred_technologies?: string[];
  career_direction?: string | null;
  updated_at?: string;
};

export type AppRole = "student" | "recruiter" | "admin";
export type CompanyVerificationStatus = "Pending" | "Verified" | "Rejected";
export type EmploymentType =
  | "Full-Time"
  | "Internship"
  | "Full-Time + Internship"
  | "Contract";
export type WorkMode = "On-Site" | "Hybrid" | "Remote";
export type JobStatus = "Draft" | "Published" | "Closed";
export type JobApplicationStatus =
  | "Applied"
  | "Under Review"
  | "Shortlisted"
  | "Rejected";

export type UserRoleRow = {
  user_id: string;
  role: AppRole;
  created_at: string;
};

export type StudentRecruiterConsentRow = {
  student_id: string;
  is_discoverable: boolean;
  share_display_name: boolean;
  share_education: boolean;
  share_aptitude_summary: boolean;
  share_interview_summary: boolean;
  share_profile_links: boolean;
  updated_at: string;
};

export type StudentRecruiterConsentInsert = {
  student_id: string;
  is_discoverable?: boolean;
  share_display_name?: boolean;
  share_education?: boolean;
  share_aptitude_summary?: boolean;
  share_interview_summary?: boolean;
  share_profile_links?: boolean;
  updated_at?: string;
};

export type StudentRecruiterConsentUpdate = Partial<StudentRecruiterConsentInsert>;

export type CompanyRow = {
  id: string;
  name: string;
  industry: string;
  website: string | null;
  description: string | null;
  verification_status: CompanyVerificationStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type CompanyInsert = {
  id?: string;
  name: string;
  industry: string;
  website?: string | null;
  description?: string | null;
  verification_status?: CompanyVerificationStatus;
  created_by: string;
  created_at?: string;
  updated_at?: string;
};

export type CompanyUpdate = Partial<CompanyInsert>;

export type RecruiterProfileRow = {
  id: string;
  company_id: string;
  recruiter_name: string;
  designation: string;
  official_email: string;
  created_at: string;
  updated_at: string;
};

export type RecruiterProfileInsert = {
  id: string;
  company_id: string;
  recruiter_name: string;
  designation: string;
  official_email: string;
  created_at?: string;
  updated_at?: string;
};

export type RecruiterProfileUpdate = Partial<RecruiterProfileInsert>;

export type JobRow = {
  id: string;
  company_id: string;
  recruiter_id: string;
  title: string;
  description: string;
  employment_type: EmploymentType;
  required_skills: string[];
  preferred_skills: string[];
  eligibility_criteria: string | null;
  min_cgpa: number | null;
  min_aptitude_score: number | null;
  min_dsa_solved: number | null;
  application_deadline: string | null;
  location: string;
  work_mode: WorkMode;
  openings: number;
  status: JobStatus;
  created_at: string;
  updated_at: string;
};

export type JobInsert = {
  id?: string;
  company_id: string;
  recruiter_id: string;
  title: string;
  description: string;
  employment_type: EmploymentType;
  required_skills?: string[];
  preferred_skills?: string[];
  eligibility_criteria?: string | null;
  min_cgpa?: number | null;
  min_aptitude_score?: number | null;
  min_dsa_solved?: number | null;
  application_deadline?: string | null;
  location: string;
  work_mode: WorkMode;
  openings?: number;
  status?: JobStatus;
  created_at?: string;
  updated_at?: string;
};

export type JobUpdate = Partial<JobInsert>;

export type JobApplicationRow = {
  id: string;
  job_id: string;
  student_id: string;
  status: JobApplicationStatus;
  cover_note: string | null;
  applied_at: string;
  updated_at: string;
};

export type JobApplicationInsert = {
  id?: string;
  job_id: string;
  student_id: string;
  status?: JobApplicationStatus;
  cover_note?: string | null;
  applied_at?: string;
  updated_at?: string;
};

export type JobApplicationUpdate = {
  status?: JobApplicationStatus;
  cover_note?: string | null;
  updated_at?: string;
};

export type RecruiterNoteRow = {
  id: string;
  application_id: string;
  recruiter_id: string;
  note: string;
  created_at: string;
  updated_at: string;
};

export type RecruiterNoteInsert = {
  id?: string;
  application_id: string;
  recruiter_id: string;
  note: string;
  created_at?: string;
  updated_at?: string;
};

export type RecruiterNoteUpdate = {
  note?: string;
  updated_at?: string;
};

export type ArenaSessionStatus = "in_progress" | "completed" | "abandoned";

export type InterviewArenaSessionRow = {
  id: string;
  student_id: string;
  status: ArenaSessionStatus;
  current_round: number;
  started_at: string;
  completed_at: string | null;
  overall_score: number | null;
  total_duration_seconds: number;
  round_data: Json;
  performance_report: Json | null;
  updated_at: string;
};

export type InterviewArenaSessionInsert = {
  id?: string;
  student_id: string;
  status?: ArenaSessionStatus;
  current_round?: number;
  started_at?: string;
  completed_at?: string | null;
  overall_score?: number | null;
  total_duration_seconds?: number;
  round_data?: Json;
  performance_report?: Json | null;
  updated_at?: string;
};

export type InterviewArenaSessionUpdate = Partial<InterviewArenaSessionInsert>;

export type ConsentedCandidateRpcRow = {
  student_id: string;
  display_name: string;
  is_anonymized: boolean;
  department: string | null;
  graduation_year: number | null;
  cgpa: number | null;
  target_role: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  leetcode_url: string | null;
  share_education: boolean;
  share_aptitude_summary: boolean;
  share_interview_summary: boolean;
  share_profile_links: boolean;
  skills: Json;
  projects: Json;
  dsa_attempts: Json;
  aptitude_tests: Json;
  mock_interviews: Json;
  preferred_roles: string[];
  preferred_technologies: string[];
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: ProfileInsert;
        Update: ProfileUpdate;
        Relationships: [];
      };
      student_skills: {
        Row: StudentSkillRow;
        Insert: StudentSkillInsert;
        Update: StudentSkillUpdate;
        Relationships: [
          {
            foreignKeyName: "student_skills_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      dsa_attempts: {
        Row: DsaAttemptRow;
        Insert: DsaAttemptInsert;
        Update: DsaAttemptUpdate;
        Relationships: [
          {
            foreignKeyName: "dsa_attempts_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      projects: {
        Row: ProjectRow;
        Insert: ProjectInsert;
        Update: ProjectUpdate;
        Relationships: [
          {
            foreignKeyName: "projects_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      mock_interviews: {
        Row: MockInterviewRow;
        Insert: MockInterviewInsert;
        Update: MockInterviewUpdate;
        Relationships: [
          {
            foreignKeyName: "mock_interviews_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      aptitude_tests: {
        Row: AptitudeTestRow;
        Insert: AptitudeTestInsert;
        Update: AptitudeTestUpdate;
        Relationships: [
          {
            foreignKeyName: "aptitude_tests_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      goals: {
        Row: GoalRow;
        Insert: GoalInsert;
        Update: GoalUpdate;
        Relationships: [
          {
            foreignKeyName: "goals_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      career_preferences: {
        Row: CareerPreferencesRow;
        Insert: CareerPreferencesInsert;
        Update: CareerPreferencesUpdate;
        Relationships: [
          {
            foreignKeyName: "career_preferences_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: UserRoleRow;
        Insert: {
          user_id: string;
          role: AppRole;
          created_at?: string;
        };
        Update: {
          role?: AppRole;
        };
        Relationships: [];
      };
      student_recruiter_consent: {
        Row: StudentRecruiterConsentRow;
        Insert: StudentRecruiterConsentInsert;
        Update: StudentRecruiterConsentUpdate;
        Relationships: [];
      };
      companies: {
        Row: CompanyRow;
        Insert: CompanyInsert;
        Update: CompanyUpdate;
        Relationships: [];
      };
      recruiter_profiles: {
        Row: RecruiterProfileRow;
        Insert: RecruiterProfileInsert;
        Update: RecruiterProfileUpdate;
        Relationships: [];
      };
      jobs: {
        Row: JobRow;
        Insert: JobInsert;
        Update: JobUpdate;
        Relationships: [];
      };
      job_applications: {
        Row: JobApplicationRow;
        Insert: JobApplicationInsert;
        Update: JobApplicationUpdate;
        Relationships: [];
      };
      recruiter_notes: {
        Row: RecruiterNoteRow;
        Insert: RecruiterNoteInsert;
        Update: RecruiterNoteUpdate;
        Relationships: [];
      };
      github_connections: {
        Row: GitHubConnectionRow;
        Insert: GitHubConnectionInsert;
        Update: GitHubConnectionUpdate;
        Relationships: [
          {
            foreignKeyName: "github_connections_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      github_imports: {
        Row: GitHubImportRow;
        Insert: GitHubImportInsert;
        Update: GitHubImportUpdate;
        Relationships: [
          {
            foreignKeyName: "github_imports_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "github_imports_dsa_attempt_id_fkey";
            columns: ["dsa_attempt_id"];
            isOneToOne: false;
            referencedRelation: "dsa_attempts";
            referencedColumns: ["id"];
          },
        ];
      };
      interview_arena_sessions: {
        Row: InterviewArenaSessionRow;
        Insert: InterviewArenaSessionInsert;
        Update: InterviewArenaSessionUpdate;
        Relationships: [
          {
            foreignKeyName: "interview_arena_sessions_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      current_user_role: {
        Args: Record<PropertyKey, never>;
        Returns: string | null;
      };
      current_recruiter_company_id: {
        Args: Record<PropertyKey, never>;
        Returns: string | null;
      };
      is_verified_recruiter: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      get_consented_candidates_for_recruiter: {
        Args: { p_student_id?: string | null };
        Returns: ConsentedCandidateRpcRow[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
