import { apiError, apiSuccess } from "@/lib/api/response";
import { getRecruiterApiContext } from "@/lib/api/recruiter-auth";
import { fetchRecruiterDashboardSummary } from "@/lib/recruiter/server";

export async function GET() {
  const auth = await getRecruiterApiContext({ requireCompanyProfile: true });
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase, company, recruiterProfile } = auth.context;
  if (!company || !recruiterProfile) {
    return apiError("Recruiter onboarding incomplete.", 403);
  }

  try {
    const summary = await fetchRecruiterDashboardSummary(
      supabase,
      company,
      recruiterProfile
    );
    return apiSuccess(summary);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to load recruiter dashboard metrics.";
    return apiError(message, 500);
  }
}
