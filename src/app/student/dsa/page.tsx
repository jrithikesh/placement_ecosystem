import { requireAuthenticatedStudent } from "@/lib/supabase/student-page";
import { isGitHubOAuthConfigured } from "@/lib/github/oauth";
import { sanitizeGitHubConnection } from "@/lib/github/sync";
import { DsaTrackerWorkspace } from "@/components/student/dsa-tracker-workspace";

export const instant = false;

export default async function StudentDsaPage({
  searchParams,
}: {
  searchParams: Promise<{
    github_connected?: string;
    github_error?: string;
  }>;
}) {
  const params = await searchParams;
  const { supabase, user } = await requireAuthenticatedStudent();

  const [attemptsRes, connRes] = await Promise.all([
    supabase
      .from("dsa_attempts")
      .select("*")
      .eq("student_id", user.id)
      .order("solved_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("github_connections")
      .select("*")
      .eq("student_id", user.id)
      .maybeSingle(),
  ]);

  return (
    <DsaTrackerWorkspace
      initialAttempts={attemptsRes.data ?? []}
      initialGitHubConnection={sanitizeGitHubConnection(connRes.data)}
      oauthConfigured={isGitHubOAuthConfigured()}
      githubCallbackBanner={
        params.github_error
          ? { type: "error", message: params.github_error }
          : params.github_connected === "1"
            ? {
                type: "success",
                message:
                  "GitHub connected. Select your LeetSync repository below to start importing solutions.",
              }
            : null
      }
    />
  );
}
