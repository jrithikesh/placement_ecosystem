import { apiError, apiSuccess, mapDatabaseError } from "@/lib/api/response";
import { getStudentOnlyApiContext } from "@/lib/api/recruiter-auth";
import { decryptGitHubToken } from "@/lib/github/crypto";
import {
  fetchAccessibleRepositories,
  GitHubApiError,
} from "@/lib/github/client";

export async function GET() {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase, user } = auth.context;
  const { data: conn, error } = await supabase
    .from("github_connections")
    .select("*")
    .eq("student_id", user.id)
    .maybeSingle();

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  if (
    !conn ||
    conn.sync_status === "disconnected" ||
    !conn.access_token_encrypted
  ) {
    return apiError("Connect your GitHub account first.", 400);
  }

  try {
    const token = decryptGitHubToken(conn.access_token_encrypted);
    const repos = await fetchAccessibleRepositories(token);
    return apiSuccess(repos);
  } catch (err) {
    if (err instanceof GitHubApiError) {
      if (err.status === 401) {
        await supabase
          .from("github_connections")
          .update({
            sync_status: "failed",
            sync_error: err.message,
          })
          .eq("id", conn.id)
          .eq("student_id", user.id);
      }
      return apiError(err.message, err.status);
    }
    const message =
      err instanceof Error
        ? err.message
        : "Failed to retrieve GitHub repositories.";
    return apiError(message, 500);
  }
}
