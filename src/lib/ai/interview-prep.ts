import { GoogleGenAI, Type, type Schema } from "@google/genai";
import type { DsaAttemptRow } from "../../types/database";
import {
  interviewPrepNotesSchema,
  type InterviewPrepNotes,
} from "../validators/interview-prep";

export const PRIMARY_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const FALLBACK_GEMINI_MODEL = "gemini-3.5-flash-lite";

let cachedResolvedModel: string | null = null;

export type GeminiErrorCode =
  | "MISSING_API_KEY"
  | "RATE_LIMITED"
  | "INVALID_AI_OUTPUT"
  | "UPSTREAM_ERROR";

export class GeminiServiceError extends Error {
  status: number;
  code: GeminiErrorCode;

  constructor(message: string, status: number, code: GeminiErrorCode) {
    super(message);
    this.name = "GeminiServiceError";
    this.status = status;
    this.code = code;
  }
}

const INTERVIEW_PREP_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  required: [
    "core_algorithm",
    "alternative_approaches",
    "variations",
    "follow_up_questions",
    "common_mistakes",
    "edge_cases",
    "interview_tips",
  ],
  properties: {
    core_algorithm: {
      type: Type.OBJECT,
      required: [
        "pattern",
        "explanation",
        "why_it_works",
        "data_structures",
        "time_complexity",
        "space_complexity",
      ],
      properties: {
        pattern: { type: Type.STRING },
        explanation: { type: Type.STRING },
        why_it_works: { type: Type.STRING },
        data_structures: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        time_complexity: { type: Type.STRING },
        space_complexity: { type: Type.STRING },
      },
    },
    alternative_approaches: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          "name",
          "explanation",
          "time_complexity",
          "space_complexity",
          "trade_offs",
        ],
        properties: {
          name: { type: Type.STRING },
          explanation: { type: Type.STRING },
          time_complexity: { type: Type.STRING },
          space_complexity: { type: Type.STRING },
          trade_offs: { type: Type.STRING },
        },
      },
    },
    variations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: [
          "title",
          "problem_statement",
          "what_changes",
          "expected_approach",
        ],
        properties: {
          title: { type: Type.STRING },
          problem_statement: { type: Type.STRING },
          what_changes: { type: Type.STRING },
          expected_approach: { type: Type.STRING },
        },
      },
    },
    follow_up_questions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    common_mistakes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    edge_cases: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    interview_tips: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
};

function buildInterviewPrepPrompt(attempt: DsaAttemptRow): string {
  const details = [
    `Problem Title: ${attempt.title}`,
    `Platform: ${attempt.platform}`,
    `Topic: ${attempt.topic}`,
    `Difficulty: ${attempt.difficulty ?? "Unknown / Metadata Pending"}`,
    `Student Status: ${attempt.status}`,
    attempt.problem_url ? `Reference URL: ${attempt.problem_url}` : null,
    attempt.notes ? `Student Notes: ${attempt.notes}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return [
    "You are a senior technical interviewer preparing a university computer science student for software engineering placement interviews.",
    "Transform the following DSA problem into a structured interview preparation guide.",
    "",
    details,
    "",
    "Requirements:",
    "1. core_algorithm: Identify the primary algorithmic pattern, explain the central idea clearly, explain why it works, list the key data structures, and state exact Big-O time_complexity and space_complexity.",
    "2. alternative_approaches: Provide up to 2 genuinely meaningful alternative approaches (0 to 2 items) with their complexities and trade-offs. Do not invent contrived alternatives.",
    "3. variations: Provide exactly 3 distinct, realistic interview variations of this problem. Each must alter at least one meaningful constraint or requirement while testing the same underlying concept. Provide a clear problem_statement, explain what_changes compared with the original, and describe expected_approach cleanly.",
    "4. follow_up_questions: Provide exactly 5 problem-specific interview follow-up questions testing optimization, edge cases, constraints, memory, or scale.",
    "5. common_mistakes: Provide at least 3 concrete implementation or complexity mistakes candidates make on this problem.",
    "6. edge_cases: Provide at least 3 concrete input edge cases to test before submitting.",
    "7. interview_tips: Provide at least 3 practical interview communication/discussion tips specific to this problem.",
    "Return valid JSON strictly matching the schema.",
  ].join("\n");
}

function sanitizeErrorMessage(message: string, apiKey: string): string {
  return apiKey ? message.replaceAll(apiKey, "[REDACTED]") : message;
}

function isModelUnavailableError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    (lower.includes("404") || lower.includes("not_found")) &&
    (lower.includes("model") || lower.includes("no longer available"))
  );
}

function isRateLimitError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("429") ||
    lower.includes("rate limit") ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota")
  );
}

export async function generateDsaInterviewPrep(
  attempt: DsaAttemptRow,
  options?: { apiKey?: string; model?: string }
): Promise<InterviewPrepNotes> {
  if (typeof window !== "undefined") {
    throw new GeminiServiceError(
      "Gemini calls must execute on the server only.",
      500,
      "UPSTREAM_ERROR"
    );
  }

  const apiKey = (options?.apiKey ?? process.env.GEMINI_API_KEY ?? "").trim();
  if (!apiKey) {
    throw new GeminiServiceError(
      "GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to .env.local to enable AI interview preparation.",
      503,
      "MISSING_API_KEY"
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = buildInterviewPrepPrompt(attempt);
  const preferredModel =
    options?.model ??
    process.env.GEMINI_MODEL ??
    cachedResolvedModel ??
    PRIMARY_GEMINI_MODEL;

  const candidateModels =
    preferredModel === FALLBACK_GEMINI_MODEL
      ? [FALLBACK_GEMINI_MODEL]
      : [preferredModel, FALLBACK_GEMINI_MODEL];

  let responseText: string | undefined;
  let usedModel = preferredModel;

  for (let i = 0; i < candidateModels.length; i += 1) {
    const model = candidateModels[i];
    try {
      const result = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: INTERVIEW_PREP_RESPONSE_SCHEMA,
          temperature: 0.4,
        },
      });
      responseText = result.text;
      usedModel = model;
      cachedResolvedModel = model;
      break;
    } catch (err) {
      const rawMessage =
        err instanceof Error ? err.message : "Gemini request failed";
      const safeMessage = sanitizeErrorMessage(rawMessage, apiKey);

      const hasFallback = i + 1 < candidateModels.length;
      if (hasFallback && isModelUnavailableError(safeMessage)) {
        continue;
      }

      if (isRateLimitError(safeMessage)) {
        throw new GeminiServiceError(
          "Gemini API rate limit reached. Please wait a moment and retry.",
          429,
          "RATE_LIMITED"
        );
      }

      throw new GeminiServiceError(
        `Unable to generate interview preparation right now: ${safeMessage}`,
        502,
        "UPSTREAM_ERROR"
      );
    }
  }

  if (!responseText) {
    throw new GeminiServiceError(
      "Gemini returned an empty response. Please retry.",
      502,
      "INVALID_AI_OUTPUT"
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(responseText);
  } catch {
    throw new GeminiServiceError(
      "AI returned malformed JSON output. Please retry.",
      502,
      "INVALID_AI_OUTPUT"
    );
  }

  const validation = interviewPrepNotesSchema.safeParse(parsedJson);
  if (!validation.success) {
    throw new GeminiServiceError(
      "AI response failed structured schema validation. Please retry.",
      502,
      "INVALID_AI_OUTPUT"
    );
  }

  return {
    ...validation.data,
    generated_at: new Date().toISOString(),
    model: usedModel,
  };
}
