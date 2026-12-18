import {
  apiError,
  apiSuccess,
  getAuthenticatedApiContext,
} from "@/lib/api/response";
import { getStudentCareerDnaReport } from "@/lib/career-dna/server";
import { generateCareerDnaNarrative } from "@/lib/ai/career-dna";
import { GeminiServiceError } from "@/lib/ai/interview-prep";

export async function POST() {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return apiError("Unauthorized", 401);
  }

  try {
    const report = await getStudentCareerDnaReport(auth.supabase, auth.user);
    const narrative = await generateCareerDnaNarrative(report);
    return apiSuccess(narrative);
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      return apiError(err.message, err.status);
    }
    return apiError(
      "Unable to generate AI career interpretation right now.",
      502
    );
  }
}
