import { GoogleGenAI, Type, type Schema } from "@google/genai";
import type { ProjectRow } from "../../types/database";
import {
  aiArenaEvaluationSchema,
  aiProjectQuestionsSchema,
} from "../validators/interview-arena";
import {
  evaluateRoundHeuristicFallback,
  ROUND_TITLES,
} from "../interview-arena/engine";
import { buildCuratedProjectDefenceQuestions } from "../interview-arena/question-bank";
import type {
  DsaProblemPrompt,
  HrQuestionPrompt,
  ProjectDefencePrompt,
  RoundEvaluationResult,
  TechnicalQuestionPrompt,
} from "../interview-arena/types";
import { FALLBACK_GEMINI_MODEL, PRIMARY_GEMINI_MODEL } from "./interview-prep";

const EVALUATION_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  required: [
    "score",
    "rubric",
    "strengths",
    "weaknesses",
    "detailed_feedback",
    "suggested_improvements",
  ],
  properties: {
    score: { type: Type.NUMBER },
    rubric: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["criterion", "score"],
        properties: {
          criterion: { type: Type.STRING },
          score: { type: Type.NUMBER },
        },
      },
    },
    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
    weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
    detailed_feedback: { type: Type.STRING },
    suggested_improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
    question_notes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["question_id", "explanation"],
        properties: {
          question_id: { type: Type.STRING },
          explanation: { type: Type.STRING },
          misconception_note: { type: Type.STRING },
        },
      },
    },
  },
};

const PROJECT_QUESTIONS_SCHEMA: Schema = {
  type: Type.OBJECT,
  required: ["questions"],
  properties: {
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["focusArea", "prompt"],
        properties: {
          focusArea: { type: Type.STRING },
          prompt: { type: Type.STRING },
        },
      },
    },
  },
};

async function callGeminiJson(prompt: string, schema: Schema): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY_MISSING");
  }

  const ai = new GoogleGenAI({ apiKey });
  const invoke = async (model: string) =>
    ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

  let response;
  try {
    response = await invoke(PRIMARY_GEMINI_MODEL);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("404") || msg.toLowerCase().includes("not found")) {
      response = await invoke(FALLBACK_GEMINI_MODEL);
    } else {
      throw err;
    }
  }

  return JSON.parse(response.text?.trim() ?? "{}");
}

function clamp(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

/**
 * Generates project-specific defence questions anchored ONLY in recorded project metadata.
 * Falls back cleanly to deterministic curated questions when Gemini is unavailable.
 */
export async function generateProjectDefenceQuestions(
  project: Pick<ProjectRow, "title" | "description" | "tech_stack"> | null
): Promise<{
  questions: ProjectDefencePrompt[];
  source: "ai" | "curated_fallback";
}> {
  if (!project) {
    return {
      questions: buildCuratedProjectDefenceQuestions(null),
      source: "curated_fallback",
    };
  }

  const prompt = [
    "Generate 3 technical Project Defence interview questions strictly grounded in the recorded project metadata below.",
    "STRICT RULES:",
    "1. Reference ONLY the technologies listed in tech_stack and details explicitly in description. NEVER invent features or unrecorded technologies.",
    "2. Each question must have focusArea one of: Architecture, Trade-offs, Challenge, Scaling, Improvement.",
    "",
    `PROJECT METADATA:\n${JSON.stringify({
      title: project.title,
      description: project.description ?? "No extended description provided.",
      tech_stack: project.tech_stack ?? [],
    })}`,
  ].join("\n");

  try {
    const raw = await callGeminiJson(prompt, PROJECT_QUESTIONS_SCHEMA);
    const parsed = aiProjectQuestionsSchema.safeParse(raw);
    if (parsed.success) {
      return {
        questions: parsed.data.questions.slice(0, 3).map((q, idx) => ({
          id: `proj-ai-${idx + 1}`,
          focusArea: q.focusArea,
          prompt: q.prompt,
        })),
        source: "ai",
      };
    }
  } catch {
    // Graceful fallback
  }

  return {
    questions: buildCuratedProjectDefenceQuestions(project),
    source: "curated_fallback",
  };
}

function hasAnySubstantiveInput(parts: string[]): boolean {
  const joinedWords = parts
    .map((p) => p.trim())
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  return joinedWords >= 3;
}

export async function evaluateRoundWithAiOrFallback(params: {
  roundNumber: 2 | 3 | 4 | 5;
  dsaPayload?: {
    problem: DsaProblemPrompt;
    language: string;
    code: string;
    explanation: string;
    timeComplexity: string;
    spaceComplexity: string;
  };
  technicalPayload?: {
    questions: TechnicalQuestionPrompt[];
    answers: Record<string, string>;
  };
  projectPayload?: {
    projectTitle: string;
    projectTechStack: string[];
    projectDescription: string | null;
    questions: ProjectDefencePrompt[];
    answers: Record<string, string>;
  };
  hrPayload?: {
    questions: HrQuestionPrompt[];
    answers: Record<string, string>;
  };
  elapsedSeconds: number;
  timeLimitSeconds: number;
  timedOut: boolean;
}): Promise<RoundEvaluationResult> {
  const { roundNumber, elapsedSeconds, timeLimitSeconds, timedOut } = params;
  const submittedAt = new Date().toISOString();

  // Check for completely empty responses first so server guarantees low/zero score without wasting AI quota.
  let rawInputs: string[] = [];
  let textSamples: Array<{
    id: string;
    prompt: string;
    answer: string;
    keywords?: string[];
  }> = [];

  if (roundNumber === 2 && params.dsaPayload) {
    const p = params.dsaPayload;
    rawInputs = [p.code, p.explanation, p.timeComplexity, p.spaceComplexity];
    textSamples = [
      {
        id: p.problem.id,
        prompt: p.problem.title,
        answer: `${p.explanation} ${p.timeComplexity} ${p.spaceComplexity}`,
        keywords: [p.problem.expectedTimeComplexity, ...p.problem.keyEdgeCases],
      },
    ];
  } else if (roundNumber === 3 && params.technicalPayload) {
    rawInputs = params.technicalPayload.questions.map(
      (q) => params.technicalPayload!.answers[q.id] ?? ""
    );
    textSamples = params.technicalPayload.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      answer: params.technicalPayload!.answers[q.id] ?? "",
      keywords: q.keyConcepts,
    }));
  } else if (roundNumber === 4 && params.projectPayload) {
    rawInputs = params.projectPayload.questions.map(
      (q) => params.projectPayload!.answers[q.id] ?? ""
    );
    textSamples = params.projectPayload.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      answer: params.projectPayload!.answers[q.id] ?? "",
      keywords: params.projectPayload!.projectTechStack,
    }));
  } else if (roundNumber === 5 && params.hrPayload) {
    rawInputs = params.hrPayload.questions.map(
      (q) => params.hrPayload!.answers[q.id] ?? ""
    );
    textSamples = params.hrPayload.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      answer: params.hrPayload!.answers[q.id] ?? "",
    }));
  }

  if (!hasAnySubstantiveInput(rawInputs)) {
    return evaluateRoundHeuristicFallback({
      roundNumber,
      textSamples,
      codeText: params.dsaPayload?.code,
      timeComplexity: params.dsaPayload?.timeComplexity,
      spaceComplexity: params.dsaPayload?.spaceComplexity,
      elapsedSeconds,
      timeLimitSeconds,
      timedOut,
      reasonNotice:
        "Insufficient response text provided for evaluation (AI-assisted assessment requires written explanation or code).",
    });
  }

  let prompt = "";
  if (roundNumber === 2 && params.dsaPayload) {
    const p = params.dsaPayload;
    prompt = [
      "You are an objective technical interviewer reviewing a student's DSA solution and explanation.",
      "CRITICAL RULES:",
      "1. You are NOT executing test cases. Never claim code ran or passed test cases.",
      "2. Score fairly (0-100) across rubric criteria: Correctness of Reasoning, Algorithm Choice, Complexity Analysis, Edge-Case Coverage.",
      "3. Penalize blank/incomplete code, missing complexity, or incorrect asymptotic claims.",
      "",
      `PROBLEM:\n${JSON.stringify({
        title: p.problem.title,
        statement: p.problem.statement,
        reference_time: p.problem.expectedTimeComplexity,
        reference_space: p.problem.expectedSpaceComplexity,
        key_edge_cases: p.problem.keyEdgeCases,
      })}`,
      `SUBMISSION:\n${JSON.stringify({
        language: p.language,
        code: p.code,
        explanation: p.explanation,
        stated_time: p.timeComplexity,
        stated_space: p.spaceComplexity,
      })}`,
    ].join("\n\n");
  } else if (roundNumber === 3 && params.technicalPayload) {
    prompt = [
      "You are evaluating a computer science student's written Core CS Technical Interview answers.",
      "Rubric criteria (0-100): Conceptual Correctness, Technical Depth, Explanation Quality.",
      "Provide question_notes matching each question_id, noting misconceptions if present.",
      "",
      `QUESTIONS & STUDENT ANSWERS:\n${JSON.stringify(
        params.technicalPayload.questions.map((q) => ({
          question_id: q.id,
          subject: q.subject,
          prompt: q.prompt,
          key_concepts: q.keyConcepts,
          student_answer: params.technicalPayload!.answers[q.id] ?? "",
        }))
      )}`,
    ].join("\n\n");
  } else if (roundNumber === 4 && params.projectPayload) {
    prompt = [
      "You are evaluating a student's Project Defence responses.",
      "STRICT RULE: Evaluate ONLY against the project's actual recorded metadata and student's answers. Do not invent unrecorded technologies.",
      "Rubric criteria (0-100): Project Understanding, Architectural Reasoning, Implementation Knowledge.",
      "",
      `PROJECT & ANSWERS:\n${JSON.stringify({
        project_title: params.projectPayload.projectTitle,
        tech_stack: params.projectPayload.projectTechStack,
        description: params.projectPayload.projectDescription,
        qa: params.projectPayload.questions.map((q) => ({
          question_id: q.id,
          focusArea: q.focusArea,
          prompt: q.prompt,
          student_answer: params.projectPayload!.answers[q.id] ?? "",
        })),
      })}`,
    ].join("\n\n");
  } else if (roundNumber === 5 && params.hrPayload) {
    prompt = [
      "You are evaluating a student's HR & Behavioural interview written responses.",
      "CRITICAL RULE: Never judge based on personality stereotypes. Evaluate ONLY clarity, relevance, STAR structure, and professional judgement.",
      "Rubric criteria (0-100): Relevance, Clarity, Structured Reasoning, Professional Judgement.",
      "",
      `PROMPTS & ANSWERS:\n${JSON.stringify(
        params.hrPayload.questions.map((q) => ({
          question_id: q.id,
          competency: q.competency,
          prompt: q.prompt,
          student_answer: params.hrPayload!.answers[q.id] ?? "",
        }))
      )}`,
    ].join("\n\n");
  }

  try {
    const raw = await callGeminiJson(prompt, EVALUATION_RESPONSE_SCHEMA);
    const parsed = aiArenaEvaluationSchema.safeParse(raw);
    if (parsed.success) {
      const data = parsed.data;
      const questionFeedback =
        roundNumber === 3 && params.technicalPayload
          ? params.technicalPayload.questions.map((q) => {
              const note = data.question_notes?.find(
                (n) => n.question_id === q.id
              );
              return {
                questionId: q.id,
                prompt: q.prompt,
                modelAnswer: q.modelAnswer,
                explanation: note?.explanation ?? q.modelAnswer,
                misconceptionNote: note?.misconception_note,
              };
            })
          : undefined;

      return {
        roundNumber,
        roundTitle: ROUND_TITLES[roundNumber],
        score: clamp(data.score),
        evaluationMode: "ai_assisted",
        evaluationNotice:
          roundNumber === 2
            ? "AI-assisted review of solution approach and complexity reasoning (code was not executed)."
            : "AI-assisted structured rubric evaluation (advisory simulation, not a human interviewer judgement).",
        rubric: data.rubric.map((r) => ({
          criterion: r.criterion,
          score: clamp(r.score),
          maxScore: 100 as const,
        })),
        strengths: data.strengths,
        weaknesses: data.weaknesses,
        detailedFeedback: data.detailed_feedback,
        suggestedImprovements: data.suggested_improvements,
        questionFeedback,
        timeAnalysis: {
          elapsedSeconds,
          timeLimitSeconds,
          timedOut,
        },
        submittedAt,
      };
    }
  } catch {
    // Graceful fallback when Gemini is unavailable or rate-limited
  }

  return evaluateRoundHeuristicFallback({
    roundNumber,
    textSamples,
    codeText: params.dsaPayload?.code,
    timeComplexity: params.dsaPayload?.timeComplexity,
    spaceComplexity: params.dsaPayload?.spaceComplexity,
    elapsedSeconds,
    timeLimitSeconds,
    timedOut,
  });
}
