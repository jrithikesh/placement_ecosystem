import { apiError, apiSuccess, isValidUuid } from "@/lib/api/response";
import { getRecruiterApiContext } from "@/lib/api/recruiter-auth";
import { fetchConsentedCandidatesForRecruiter } from "@/lib/recruiter/server";
import type { JobRow } from "@/types/database";

export async function GET(request: Request) {
  const auth = await getRecruiterApiContext({
    requireCompanyProfile: true,
    requireVerifiedCompany: true,
  });
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase, company } = auth.context;
  if (!company) {
    return apiError("Company profile not found.", 403);
  }

  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get("jobId");

  let targetJob: JobRow | null = null;
  if (jobId) {
    if (!isValidUuid(jobId)) {
      return apiError("Invalid jobId parameter", 400);
    }
    const { data: jobData } = await supabase
      .from("jobs")
      .select("*")
      .eq("id", jobId)
      .eq("company_id", company.id)
      .maybeSingle();
    targetJob = jobData;
  }

  try {
    const candidates = await fetchConsentedCandidatesForRecruiter(supabase, {
      targetJob,
    });
    return apiSuccess({
      targetJob,
      candidates,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch candidates.";
    return apiError(message, 500);
  }
}
