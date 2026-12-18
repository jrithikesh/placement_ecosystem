import { GoogleGenAI, Type, type Schema } from "@google/genai";
import type { CareerDnaReport } from "../career-dna/types";
import {
  careerDnaNarrativeSchema,
  type CareerDnaNarrative,
} from "../validators/career-dna";
import {
  FALLBACK_GEMINI_MODEL,
  GeminiServiceError,
  PRIMARY_GEMINI_MODEL,
} from "./interview-prep";

const NARRATIVE_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  required: [
    "executive_summary",
    "strength_synthesis",
    "role_strategy",
    "gap_focus_note",
  ],
  properties: {
    executive_summary: { type: Type.STRING },
    strength_synthesis: { type: Type.STRING },
    role_strategy: { type: Type.STRING },
    gap_focus_note: { type: Type.STRING },
  },
};

function buildNarrativePrompt(report: CareerDnaReport): string {
  const groundedEvidence = {
    dimensions: report.dimensions.map((d) => ({
      label: d.label,
      score: d.score,
      status: d.status,
      summary: d.summary,
    })),
    demonstrated_skills: report.evidenceClassification.demonstratedSkills,
    self_reported_only_skills:
      report.evidenceClassification.selfReportedSkills.map((s) => s.skillName),
    assessed_abilities: report.evidenceClassification.assessedAbilities,
    top_roles: report.topMatches.slice(0, 3).map((r) => ({
      role: r.roleName,
      compatibility_pct: r.compatibilityScore,
      evidence_confidence: `${r.confidenceLabel} (${r.evidenceConfidence}%)`,
      skill_gap_severity: r.skillGapSeverity,
      demonstrated_matches: r.demonstratedMatches,
      self_reported_matches: r.selfReportedMatches,
      missing_required_skills: r.missingRequiredSkills,
    })),
    preferences: report.preferences
      ? {
          preferred_roles: report.preferences.preferred_roles,
          career_direction: report.preferences.career_direction,
        }
      : null,
  };

  return [
    "You are an objective placement career advisor interpreting deterministic Career DNA evidence for a university student.",
    "STRICT RULES:",
    "- Base every statement strictly on the verified JSON evidence below.",
    "- NEVER invent projects, skills, scores, companies, or achievements.",
    "- Clearly distinguish project-demonstrated skills from self-reported skills.",
    "- Keep each field concise (2–3 sentences), constructive, and factual.",
    "",
    JSON.stringify(groundedEvidence, null, 2),
  ].join("\n");
}

export async function generateCareerDnaNarrative(
  report: CareerDnaReport,
  options?: { apiKey?: string }
): Promise<CareerDnaNarrative> {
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
      "GEMINI_API_KEY is not configured on the server.",
      503,
      "MISSING_API_KEY"
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL ?? PRIMARY_GEMINI_MODEL ?? FALLBACK_GEMINI_MODEL;

  let text: string | undefined;
  try {
    const result = await ai.models.generateContent({
      model,
      contents: buildNarrativePrompt(report),
      config: {
        responseMimeType: "application/json",
        responseSchema: NARRATIVE_RESPONSE_SCHEMA,
        temperature: 0.3,
      },
    });
    text = result.text;
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Gemini request failed";
    const safe = raw.replaceAll(apiKey, "[REDACTED]");
    if (safe.toLowerCase().includes("429") || safe.toLowerCase().includes("quota")) {
      throw new GeminiServiceError(
        "Gemini rate limit reached. Deterministic Career DNA remains fully available.",
        429,
        "RATE_LIMITED"
      );
    }
    throw new GeminiServiceError(
      `AI career summary unavailable: ${safe}`,
      502,
      "UPSTREAM_ERROR"
    );
  }

  if (!text) {
    throw new GeminiServiceError(
      "AI returned an empty career summary.",
      502,
      "INVALID_AI_OUTPUT"
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(text);
  } catch {
    throw new GeminiServiceError(
      "AI returned malformed JSON career summary.",
      502,
      "INVALID_AI_OUTPUT"
    );
  }

  const validation = careerDnaNarrativeSchema.safeParse(parsedJson);
  if (!validation.success) {
    throw new GeminiServiceError(
      "AI career summary failed schema validation.",
      502,
      "INVALID_AI_OUTPUT"
    );
  }

  return {
    ...validation.data,
    generated_at: new Date().toISOString(),
    model,
  };
}
