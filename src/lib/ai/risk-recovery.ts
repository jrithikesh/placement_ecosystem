import { GoogleGenAI, Type, type Schema } from "@google/genai";
import type { RiskRecoveryReport } from "../risk-recovery/types";
import {
  riskNarrativeSchema,
  type RiskNarrative,
} from "../validators/risk-recovery";
import {
  FALLBACK_GEMINI_MODEL,
  GeminiServiceError,
  PRIMARY_GEMINI_MODEL,
} from "./interview-prep";

const RISK_NARRATIVE_SCHEMA: Schema = {
  type: Type.OBJECT,
  required: ["risk_summary", "top_gaps_explained", "recovery_guidance"],
  properties: {
    risk_summary: { type: Type.STRING },
    top_gaps_explained: { type: Type.STRING },
    recovery_guidance: { type: Type.STRING },
  },
};

function buildRiskPrompt(report: RiskRecoveryReport): string {
  const groundedPayload = {
    overall_risk_score: report.overallRiskScore,
    overall_risk_category: report.overallRiskCategory,
    data_confidence: `${report.dataConfidenceLabel} (${report.dataConfidenceScore}%)`,
    target_role: report.targetRoleName,
    dimensions: report.dimensions.map((d) => ({
      dimension: d.label,
      risk_score: d.riskScore,
      category: d.riskCategory,
      supporting_evidence: d.supportingEvidence,
    })),
    priority_interventions: report.interventions.map((i) => ({
      title: i.title,
      why: i.whyRecommended,
    })),
  };

  return [
    "You are an encouraging, objective academic placement advisor interpreting deterministic preparation risk findings for a student.",
    "STRICT RULES:",
    "- Base every statement strictly on the verified JSON evidence below.",
    "- NEVER invent performance metrics, predict placement outcomes, or make psychological diagnoses.",
    "- NEVER alter or override the computed risk score or category.",
    "- Frame all findings constructively around actionable preparation steps.",
    "",
    JSON.stringify(groundedPayload, null, 2),
  ].join("\n");
}

export async function generateRiskRecoveryNarrative(
  report: RiskRecoveryReport,
  options?: { apiKey?: string }
): Promise<RiskNarrative> {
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
  const model =
    process.env.GEMINI_MODEL ?? PRIMARY_GEMINI_MODEL ?? FALLBACK_GEMINI_MODEL;

  let text: string | undefined;
  try {
    const result = await ai.models.generateContent({
      model,
      contents: buildRiskPrompt(report),
      config: {
        responseMimeType: "application/json",
        responseSchema: RISK_NARRATIVE_SCHEMA,
        temperature: 0.3,
      },
    });
    text = result.text;
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Gemini request failed";
    const safe = raw.replaceAll(apiKey, "[REDACTED]");
    if (
      safe.toLowerCase().includes("429") ||
      safe.toLowerCase().includes("quota")
    ) {
      throw new GeminiServiceError(
        "Gemini rate limit reached. Deterministic Risk & Recovery metrics remain available.",
        429,
        "RATE_LIMITED"
      );
    }
    throw new GeminiServiceError(
      `AI recovery summary unavailable: ${safe}`,
      502,
      "UPSTREAM_ERROR"
    );
  }

  if (!text) {
    throw new GeminiServiceError(
      "AI returned an empty recovery summary.",
      502,
      "INVALID_AI_OUTPUT"
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(text);
  } catch {
    throw new GeminiServiceError(
      "AI returned malformed JSON recovery summary.",
      502,
      "INVALID_AI_OUTPUT"
    );
  }

  const validation = riskNarrativeSchema.safeParse(parsedJson);
  if (!validation.success) {
    throw new GeminiServiceError(
      "AI recovery summary failed schema validation.",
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
