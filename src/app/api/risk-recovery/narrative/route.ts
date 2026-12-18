import {
  apiError,
  apiSuccess,
  getAuthenticatedApiContext,
} from "@/lib/api/response";
import { getStudentRiskRecoveryReport } from "@/lib/risk-recovery/server";
import { generateRiskRecoveryNarrative } from "@/lib/ai/risk-recovery";
import { GeminiServiceError } from "@/lib/ai/interview-prep";

export async function POST() {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return apiError("Unauthorized", 401);
  }

  try {
    const report = await getStudentRiskRecoveryReport(auth.supabase, auth.user);
    const narrative = await generateRiskRecoveryNarrative(report);
    return apiSuccess(narrative);
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      return apiError(err.message, err.status);
    }
    return apiError(
      "Unable to generate AI recovery interpretation right now.",
      502
    );
  }
}
