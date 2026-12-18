import { apiError, apiSuccess, isValidUuid } from "@/lib/api/response";
import { getRecruiterApiContext } from "@/lib/api/recruiter-auth";
import { GeminiServiceError } from "@/lib/ai/interview-prep";
import { generateRecruiterMatchExplanation } from "@/lib/ai/recruiter-match";
import { fetchConsentedCandidatesForRecruiter } from "@/lib/recruiter/server";
import type { JobRow } from "@/types/database";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getRecruiterApiContext({
    requireCompanyProfile: true,
    requireVerifiedCompany: true,
  });
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return apiError("Invalid candidate ID", 400);
  }

  const { supabase, company } = auth.context;
  if (!company) {
    return apiError("Company profile not found.", 403);
  }

  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get("jobId");

  let targetJob: JobRow | null = null;
  if (jobId && isValidUuid(jobId)) {
    const { data: jobData } = await supabase
      .from("jobs")
      .select("*")
      .eq("id", jobId)
      .eq("company_id", company.id)
      .maybeSingle();
    targetJob = jobData;
  }

  try {
    const results = await fetchConsentedCandidatesForRecruiter(supabase, {
      targetJob,
      studentId: id,
    });
    if (results.length === 0) {
      return apiError(
        "Candidate not found or has not granted recruiter visibility.",
        404
      );
    }

    const candidateSummary = results[0];
    const explanation = await generateRecruiterMatchExplanation(
      candidateSummary,
      candidateSummary.jobMatch
    );

    return apiSuccess(explanation);
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      return apiError(err.message, err.status);
    }
    const message =
      err instanceof Error
        ? err.message
        : "Failed to generate match explanation.";
    return apiError(message, 500);
  }
}
