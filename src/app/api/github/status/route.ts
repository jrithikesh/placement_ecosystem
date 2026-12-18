import { apiError, apiSuccess, mapDatabaseError } from "@/lib/api/response";
import { getStudentOnlyApiContext } from "@/lib/api/recruiter-auth";
import { isGitHubOAuthConfigured } from "@/lib/github/oauth";
import { sanitizeGitHubConnection } from "@/lib/github/sync";

export async function GET() {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase, user } = auth.context;
  const { data, error } = await supabase
    .from("github_connections")
    .select("*")
    .eq("student_id", user.id)
    .maybeSingle();

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess({
    oauthConfigured: isGitHubOAuthConfigured(),
    connection: sanitizeGitHubConnection(data),
  });
}
