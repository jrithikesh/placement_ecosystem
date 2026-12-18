import { apiError, apiSuccess, mapDatabaseError } from "@/lib/api/response";
import { getStudentOnlyApiContext } from "@/lib/api/recruiter-auth";

export async function POST() {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase, user } = auth.context;

  // Delete or clear github_connections without touching previously imported dsa_attempts
  const { error } = await supabase
    .from("github_connections")
    .delete()
    .eq("student_id", user.id);

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess({
    disconnected: true,
    preservedImportedRecords: true,
  });
}
