import {
  apiError,
  apiSuccess,
  formatZodError,
  isValidUuid,
  mapDatabaseError,
  parseJsonBody,
} from "@/lib/api/response";
import { getRecruiterApiContext } from "@/lib/api/recruiter-auth";
import { fetchJobWithMatchedApplicants } from "@/lib/recruiter/server";
import { jobUpdateSchema } from "@/lib/validators/recruiter";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getRecruiterApiContext({ requireCompanyProfile: true });
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return apiError("Invalid job ID", 400);
  }

  const { supabase, company } = auth.context;
  if (!company) {
    return apiError("Company profile not found.", 403);
  }

  try {
    const result = await fetchJobWithMatchedApplicants(
      supabase,
      company.id,
      id
    );
    if (!result.job) {
      return apiError("Job opportunity not found.", 404);
    }
    return apiSuccess(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load job details.";
    return apiError(message, 500);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getRecruiterApiContext({ requireCompanyProfile: true });
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return apiError("Invalid job ID", 400);
  }

  const parsedJson = await parseJsonBody(request);
  if (parsedJson.error !== null) {
    return apiError(parsedJson.error, 400);
  }

  const validation = jobUpdateSchema.safeParse(parsedJson.body);
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  const { supabase, company } = auth.context;
  if (!company) {
    return apiError("Company profile not found.", 403);
  }

  if (
    validation.data.status === "Published" &&
    company.verification_status !== "Verified"
  ) {
    return apiError(
      "Only verified companies can publish job opportunities.",
      403
    );
  }

  const { data, error } = await supabase
    .from("jobs")
    .update(validation.data)
    .eq("id", id)
    .eq("company_id", company.id)
    .select("*")
    .maybeSingle();

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  if (!data) {
    return apiError("Job opportunity not found.", 404);
  }

  return apiSuccess(data);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getRecruiterApiContext({ requireCompanyProfile: true });
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return apiError("Invalid job ID", 400);
  }

  const { supabase, company } = auth.context;
  if (!company) {
    return apiError("Company profile not found.", 403);
  }

  const { data, error } = await supabase
    .from("jobs")
    .delete()
    .eq("id", id)
    .eq("company_id", company.id)
    .select("id")
    .maybeSingle();

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  if (!data) {
    return apiError("Job opportunity not found.", 404);
  }

  return apiSuccess({ deleted: true, id: data.id });
}
