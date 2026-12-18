import {
  apiError,
  apiSuccess,
  getAuthenticatedApiContext,
} from "@/lib/api/response";
import { getStudentRiskRecoveryReport } from "@/lib/risk-recovery/server";

export async function GET() {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return apiError("Unauthorized", 401);
  }

  try {
    const report = await getStudentRiskRecoveryReport(auth.supabase, auth.user);
    return apiSuccess(report);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to calculate placement risk report";
    return apiError(message, 500);
  }
}
