import { apiError, apiSuccess } from "@/lib/api/response";
import { getStudentOnlyApiContext } from "@/lib/api/recruiter-auth";
import { GitHubApiError } from "@/lib/github/client";
import { runGitHubLeetSyncForStudent } from "@/lib/github/sync";

export async function POST() {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase, user } = auth.context;

  try {
    const result = await runGitHubLeetSyncForStudent({
      supabase,
      studentId: user.id,
    });
    return apiSuccess(result);
  } catch (err) {
    if (err instanceof GitHubApiError) {
      return apiError(err.message, err.status);
    }
    const message =
      err instanceof Error ? err.message : "GitHub synchronization failed.";
    return apiError(message, 500);
  }
}
