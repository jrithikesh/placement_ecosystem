import {
  apiError,
  apiSuccess,
  getAuthenticatedApiContext,
} from "@/lib/api/response";
import { getStudentCareerDnaReport } from "@/lib/career-dna/server";

export async function GET() {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return apiError("Unauthorized", 401);
  }

  try {
    const report = await getStudentCareerDnaReport(auth.supabase, auth.user);
    return apiSuccess(report);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to compute Career DNA report";
    return apiError(message, 500);
  }
}
