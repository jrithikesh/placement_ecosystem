import {
  apiError,
  apiSuccess,
  formatZodError,
  isValidUuid,
  mapDatabaseError,
  parseJsonBody,
} from "@/lib/api/response";
import { getRecruiterApiContext } from "@/lib/api/recruiter-auth";
import { jobApplicationStatusUpdateSchema } from "@/lib/validators/recruiter";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getRecruiterApiContext({ requireCompanyProfile: true });
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return apiError("Invalid application ID", 400);
  }

  const parsedJson = await parseJsonBody(request);
  if (parsedJson.error !== null) {
    return apiError(parsedJson.error, 400);
  }

  const validation = jobApplicationStatusUpdateSchema.safeParse(
    parsedJson.body
  );
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  const { supabase, company } = auth.context;
  if (!company) {
    return apiError("Company profile not found.", 403);
  }

  // Verify the application belongs to a job owned by this recruiter's company.
  const { data: existingApp, error: fetchError } = await supabase
    .from("job_applications")
    .select("id, job_id")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    const mapped = mapDatabaseError(fetchError);
    return apiError(mapped.message, mapped.status);
  }

  if (!existingApp) {
    return apiError("Application not found.", 404);
  }

  const { data: owningJob } = await supabase
    .from("jobs")
    .select("id")
    .eq("id", existingApp.job_id)
    .eq("company_id", company.id)
    .maybeSingle();

  if (!owningJob) {
    return apiError("Forbidden: application does not belong to your company.", 403);
  }

  const { data: updated, error: updateError } = await supabase
    .from("job_applications")
    .update({ status: validation.data.status })
    .eq("id", id)
    .select("*")
    .single();

  if (updateError) {
    const mapped = mapDatabaseError(updateError);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(updated);
}
