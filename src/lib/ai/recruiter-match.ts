import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { z } from "zod";
import type {
  CandidateDiscoverySummary,
  JobMatchResult,
} from "../recruiter/types";
import {
  FALLBACK_GEMINI_MODEL,
  GeminiServiceError,
  PRIMARY_GEMINI_MODEL,
} from "./interview-prep";

export const recruiterMatchExplanationSchema = z.object({
  fit_summary: z.string().trim().min(20).max(600),
  verified_strengths: z.string().trim().min(15).max(500),
  gaps_and_unknowns: z.string().trim().min(15).max(500),
  interview_focus: z.string().trim().min(15).max(500),
  generated_at: z.string().optional(),
  model: z.string().optional(),
});

export type RecruiterMatchExplanation = z.infer<
  typeof recruiterMatchExplanationSchema
>;

const EXPLANATION_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  required: [
    "fit_summary",
    "verified_strengths",
    "gaps_and_unknowns",
    "interview_focus",
  ],
  properties: {
    fit_summary: { type: Type.STRING },
    verified_strengths: { type: Type.STRING },
    gaps_and_unknowns: { type: Type.STRING },
    interview_focus: { type: Type.STRING },
  },
};

function sanitizeErrorMessage(raw: string, apiKey: string): string {
  return apiKey && raw.includes(apiKey)
    ? raw.split(apiKey).join("[REDACTED_KEY]")
    : raw;
}

export async function generateRecruiterMatchExplanation(
  candidate: CandidateDiscoverySummary,
  jobMatch: JobMatchResult | null
): Promise<RecruiterMatchExplanation> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiServiceError(
      "GEMINI_API_KEY is not configured on the server.",
      503,
      "MISSING_API_KEY"
    );
  }

  const groundedContext = {
    candidate_label: candidate.candidate.displayName,
    demonstrated_skills: candidate.demonstratedSkills,
    self_reported_only_skills: candidate.selfReportedSkills.map(
      (s) => s.skillName
    ),
    projects_summary: `${candidate.projectSummary.total} total (${candidate.projectSummary.completed} completed)`,
    dsa_summary: `${candidate.dsaSummary.totalSolved} solved across ${candidate.dsaSummary.topTopics.join(", ") || "general topics"}`,
    aptitude_summary: candidate.aptitudeSummary.shared
      ? candidate.aptitudeSummary.averageAccuracy !== null
        ? `${candidate.aptitudeSummary.averageAccuracy}% average accuracy`
        : "No tests recorded"
      : "Not shared by student",
    interview_summary: candidate.interviewSummary.shared
      ? candidate.interviewSummary.averageScore !== null
        ? `${candidate.interviewSummary.averageScore}/100 overall mock average`
        : "No mock interviews recorded"
      : "Not shared by student",
    job_match: jobMatch
      ? {
          job_title: jobMatch.jobTitle,
          deterministic_match_score: jobMatch.matchScore,
          evidence_completeness: jobMatch.evidenceCompleteness,
          eligibility_status: jobMatch.eligibilityStatus,
          matched_required: jobMatch.matchedRequiredSkills,
          self_reported_required: jobMatch.selfReportedRequiredSkills,
          missing_required: jobMatch.missingRequiredSkills,
          unknown_criteria: jobMatch.unknownCriteria,
        }
      : null,
  };

  const prompt = [
    "You are a factual campus recruiting analyst summarizing deterministic candidate evidence for a recruiter.",
    "STRICT RULES:",
    "1. Cite ONLY the numbers, skills, and facts in the JSON below. NEVER invent degrees, projects, scores, or experience.",
    "2. Explicitly distinguish project-demonstrated skills from self-reported profile skills.",
    "3. Treat unshared or unrecorded criteria as Unknown, never as failure.",
    "4. Do NOT alter deterministic scores or claim whether the candidate should be hired.",
    "",
    `CANDIDATE EVIDENCE JSON:\n${JSON.stringify(groundedContext, null, 2)}`,
  ].join("\n");

  const ai = new GoogleGenAI({ apiKey });
  let modelUsed = PRIMARY_GEMINI_MODEL;

  const invokeModel = async (modelName: string) =>
    ai.models.generateContent({
      model: modelName,
      contents: prompt,
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: EXPLANATION_RESPONSE_SCHEMA,
      },
    });

  try {
    let response;
    try {
      response = await invokeModel(PRIMARY_GEMINI_MODEL);
    } catch (primaryErr) {
      const msg = primaryErr instanceof Error ? primaryErr.message : "";
      if (msg.includes("404") || msg.toLowerCase().includes("not found")) {
        modelUsed = FALLBACK_GEMINI_MODEL;
        response = await invokeModel(FALLBACK_GEMINI_MODEL);
      } else {
        throw primaryErr;
      }
    }

    const parsedJson = JSON.parse(response.text?.trim() ?? "{}");
    const validated = recruiterMatchExplanationSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new GeminiServiceError(
        "AI returned an incomplete match explanation structure.",
        502,
        "INVALID_AI_OUTPUT"
      );
    }

    return {
      ...validated.data,
      generated_at: new Date().toISOString(),
      model: modelUsed,
    };
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      throw err;
    }
    const msg = sanitizeErrorMessage(
      err instanceof Error ? err.message : "Failed to explain candidate match.",
      apiKey
    );
    if (msg.includes("429") || msg.toLowerCase().includes("quota")) {
      throw new GeminiServiceError(
        "Gemini rate limit reached. Deterministic scores remain available.",
        429,
        "RATE_LIMITED"
      );
    }
    throw new GeminiServiceError(msg, 502, "UPSTREAM_ERROR");
  }
}
