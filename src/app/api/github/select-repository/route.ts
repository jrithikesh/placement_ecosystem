import {
  apiError,
  apiSuccess,
  formatZodError,
  mapDatabaseError,
  parseJsonBody,
} from "@/lib/api/response";
import { getStudentOnlyApiContext } from "@/lib/api/recruiter-auth";
import { selectGitHubRepositorySchema } from "@/lib/validators/github";
import { decryptGitHubToken } from "@/lib/github/crypto";
import {
  fetchGitHubRepositoryByFullName,
  GitHubApiError,
} from "@/lib/github/client";
import { runGitHubLeetSyncForStudent } from "@/lib/github/sync";

export async function POST(request: Request) {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const parsedJson = await parseJsonBody(request);
  if (parsedJson.error !== null) {
    return apiError(parsedJson.error, 400);
  }

  const validation = selectGitHubRepositorySchema.safeParse(parsedJson.body);
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  const { supabase, user } = auth.context;
  const { data: conn, error: connErr } = await supabase
    .from("github_connections")
    .select("*")
    .eq("student_id", user.id)
    .maybeSingle();

  if (connErr) {
    const mapped = mapDatabaseError(connErr);
    return apiError(mapped.message, mapped.status);
  }

  if (
    !conn ||
    conn.sync_status === "disconnected" ||
    !conn.access_token_encrypted
  ) {
    return apiError("Connect your GitHub account before selecting a repository.", 400);
  }

  try {
    const token = decryptGitHubToken(conn.access_token_encrypted);
    // Verify repository ownership / readability through the student's own GitHub token
    const verifiedRepo = await fetchGitHubRepositoryByFullName(
      token,
      validation.data.full_name
    );

    if (verifiedRepo.id !== validation.data.repository_id) {
      return apiError(
        "Repository metadata mismatch. Please refresh your repository list.",
        400
      );
    }

    const { error: updateErr } = await supabase
      .from("github_connections")
      .update({
        selected_repository_id: verifiedRepo.id,
        selected_repository_name: verifiedRepo.full_name,
        selected_repository_url: verifiedRepo.html_url,
        selected_repository_branch: verifiedRepo.default_branch,
        sync_status: "connected",
        sync_error: null,
      })
      .eq("id", conn.id)
      .eq("student_id", user.id);

    if (updateErr) {
      const mapped = mapDatabaseError(updateErr);
      return apiError(mapped.message, mapped.status);
    }

    // Trigger automatic initial sync immediately upon selecting LeetSync repo
    const syncResult = await runGitHubLeetSyncForStudent({
      supabase,
      studentId: user.id,
    });

    return apiSuccess(syncResult);
  } catch (err) {
    if (err instanceof GitHubApiError) {
      return apiError(err.message, err.status);
    }
    const message =
      err instanceof Error
        ? err.message
        : "Failed to select GitHub repository.";
    return apiError(message, 500);
  }
}
