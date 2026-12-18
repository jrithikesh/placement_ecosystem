import type { ArenaSessionStatus } from "../../types/database";

export type ArenaRoundNumber = 1 | 2 | 3 | 4 | 5;

export type EvaluationMode =
  | "deterministic"
  | "ai_assisted"
  | "heuristic_fallback";

export interface AptitudeQuestion {
  id: string;
  section: "Quantitative" | "Logical" | "Verbal";
  difficulty: "Medium" | "Hard";
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export type PublicAptitudeQuestion = Omit<
  AptitudeQuestion,
  "correctIndex" | "explanation"
>;

export interface DsaProblemPrompt {
  id: string;
  title: string;
  topic: string;
  difficulty: "Medium" | "Hard";
  statement: string;
  constraints: string[];
  examples: Array<{
    input: string;
    output: string;
    note?: string;
  }>;
  referenceApproach: string;
  expectedTimeComplexity: string;
  expectedSpaceComplexity: string;
  keyEdgeCases: string[];
}

export interface TechnicalQuestionPrompt {
  id: string;
  subject: "OOP" | "DBMS" | "Operating Systems" | "Computer Networks" | "Core CS";
  prompt: string;
  keyConcepts: string[];
  modelAnswer: string;
}

export interface ProjectDefencePrompt {
  id: string;
  prompt: string;
  focusArea: "Architecture" | "Trade-offs" | "Challenge" | "Scaling" | "Improvement";
}

export interface HrQuestionPrompt {
  id: string;
  competency: "Communication" | "Team Collaboration" | "Failure & Ownership" | "Judgement";
  prompt: string;
  whatInterviewersLookFor: string;
}

export interface RoundEvaluationRubricItem {
  criterion: string;
  score: number;
  maxScore: 100;
}

export interface RoundEvaluationResult {
  roundNumber: ArenaRoundNumber;
  roundTitle: string;
  score: number;
  evaluationMode: EvaluationMode;
  evaluationNotice: string;
  rubric: RoundEvaluationRubricItem[];
  strengths: string[];
  weaknesses: string[];
  detailedFeedback: string;
  suggestedImprovements: string[];
  questionFeedback?: Array<{
    questionId: string;
    prompt: string;
    isCorrect?: boolean;
    modelAnswer?: string;
    explanation: string;
    misconceptionNote?: string;
  }>;
  timeAnalysis?: {
    elapsedSeconds: number;
    timeLimitSeconds: number;
    timedOut: boolean;
    averageSecondsPerQuestion?: number;
  };
  submittedAt: string;
}

export interface Round1StoredState {
  timeLimitSeconds: number;
  questions: AptitudeQuestion[];
  draftAnswers?: Record<string, number>;
  draftElapsedSeconds?: number;
  submittedAnswers?: Record<string, number>;
  evaluation?: RoundEvaluationResult;
}

export interface Round2StoredState {
  timeLimitSeconds: number;
  problem: DsaProblemPrompt;
  draftAnswer?: {
    language: string;
    code: string;
    explanation: string;
    timeComplexity: string;
    spaceComplexity: string;
  };
  draftElapsedSeconds?: number;
  submittedAnswer?: {
    language: string;
    code: string;
    explanation: string;
    timeComplexity: string;
    spaceComplexity: string;
  };
  evaluation?: RoundEvaluationResult;
}

export interface Round3StoredState {
  timeLimitSeconds: number;
  questions: TechnicalQuestionPrompt[];
  draftAnswers?: Record<string, string>;
  draftElapsedSeconds?: number;
  submittedAnswers?: Record<string, string>;
  evaluation?: RoundEvaluationResult;
}

export interface Round4StoredState {
  timeLimitSeconds: number;
  selectedProjectId: string | null;
  selectedProjectTitle: string;
  selectedProjectTechStack: string[];
  selectedProjectDescription: string | null;
  questions: ProjectDefencePrompt[];
  questionsSource: "ai" | "curated_fallback";
  draftAnswers?: Record<string, string>;
  draftElapsedSeconds?: number;
  submittedAnswers?: Record<string, string>;
  evaluation?: RoundEvaluationResult;
}

export interface Round5StoredState {
  timeLimitSeconds: number;
  questions: HrQuestionPrompt[];
  draftAnswers?: Record<string, string>;
  draftElapsedSeconds?: number;
  submittedAnswers?: Record<string, string>;
  evaluation?: RoundEvaluationResult;
}

export interface ArenaSessionRoundData {
  mode: "solo_ai_v1";
  round1: Round1StoredState;
  round2: Round2StoredState;
  round3: Round3StoredState;
  round4: Round4StoredState;
  round5: Round5StoredState;
}

export interface ArenaRecommendationItem {
  title: string;
  reason: string;
  moduleLabel: string;
  href: string;
}

export interface ArenaPerformanceReport {
  overallScore: number;
  performanceCategory:
    | "Strong Readiness"
    | "Competitive Foundation"
    | "Developing Readiness"
    | "Needs Structured Practice";
  totalDurationSeconds: number;
  completedAt: string;
  roundScores: Array<{
    roundNumber: ArenaRoundNumber;
    roundTitle: string;
    score: number;
    evaluationMode: EvaluationMode;
  }>;
  strongestRound: {
    roundNumber: ArenaRoundNumber;
    roundTitle: string;
    score: number;
  };
  weakestRound: {
    roundNumber: ArenaRoundNumber;
    roundTitle: string;
    score: number;
  };
  strongestDimensions: string[];
  demonstratedStrengths: string[];
  knowledgeGaps: string[];
  recommendations: ArenaRecommendationItem[];
  assessmentDisclaimer: string;
}

/**
 * Sanitized representation of an Arena session sent to client components.
 * Never leaks Round 1 answer keys before Round 1 has been submitted.
 */
export interface ClientArenaSessionView {
  id: string;
  status: ArenaSessionStatus;
  currentRound: ArenaRoundNumber;
  startedAt: string;
  completedAt: string | null;
  overallScore: number | null;
  totalDurationSeconds: number;
  performanceReport: ArenaPerformanceReport | null;
  round1: {
    timeLimitSeconds: number;
    questions: AptitudeQuestion[] | PublicAptitudeQuestion[];
    draftAnswers: Record<string, number>;
    draftElapsedSeconds: number;
    submittedAnswers?: Record<string, number>;
    evaluation?: RoundEvaluationResult;
  };
  round2: {
    timeLimitSeconds: number;
    problem: Omit<
      DsaProblemPrompt,
      "referenceApproach" | "expectedTimeComplexity" | "expectedSpaceComplexity" | "keyEdgeCases"
    > &
      Partial<
        Pick<
          DsaProblemPrompt,
          "referenceApproach" | "expectedTimeComplexity" | "expectedSpaceComplexity" | "keyEdgeCases"
        >
      >;
    draftAnswer: NonNullable<Round2StoredState["draftAnswer"]>;
    draftElapsedSeconds: number;
    submittedAnswer?: Round2StoredState["submittedAnswer"];
    evaluation?: RoundEvaluationResult;
  };
  round3: {
    timeLimitSeconds: number;
    questions: Array<
      Omit<TechnicalQuestionPrompt, "modelAnswer"> &
        Partial<Pick<TechnicalQuestionPrompt, "modelAnswer">>
    >;
    draftAnswers: Record<string, string>;
    draftElapsedSeconds: number;
    submittedAnswers?: Record<string, string>;
    evaluation?: RoundEvaluationResult;
  };
  round4: Round4StoredState;
  round5: Round5StoredState;
}
