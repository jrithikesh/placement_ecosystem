import { apiError, apiSuccess, getAuthenticatedApiContext } from "@/lib/api/response";
import { getStudentDashboardAnalytics } from "@/lib/analytics/dashboard-server";

export async function GET() {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return apiError("Unauthorized", 401);
  }

  try {
    const analytics = await getStudentDashboardAnalytics(
      auth.supabase,
      auth.user
    );
    return apiSuccess(analytics);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to compute placement analytics";
    return apiError(message, 500);
  }
}
