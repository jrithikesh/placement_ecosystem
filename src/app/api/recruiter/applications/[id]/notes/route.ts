import {
  apiError,
  apiSuccess,
  formatZodError,
  isValidUuid,
  mapDatabaseError,
  parseJsonBody,
} from "@/lib/api/response";
import { getRecruiterApiContext } from "@/lib/api/recruiter-auth";
import { recruiterNoteCreateSchema } from "@/lib/validators/recruiter";

export async function POST(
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

  const validation = recruiterNoteCreateSchema.safeParse(parsedJson.body);
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  const { supabase, user, company } = auth.context;
  if (!company) {
    return apiError("Company profile not found.", 403);
  }

  const { data: appRow } = await supabase
    .from("job_applications")
    .select("id, job_id")
    .eq("id", id)
    .maybeSingle();

  if (!appRow) {
    return apiError("Application not found.", 404);
  }

  const { data: jobRow } = await supabase
    .from("jobs")
    .select("id")
    .eq("id", appRow.job_id)
    .eq("company_id", company.id)
    .maybeSingle();

  if (!jobRow) {
    return apiError("Forbidden: application does not belong to your company.", 403);
  }

  const { data: note, error } = await supabase
    .from("recruiter_notes")
    .insert({
      application_id: id,
      recruiter_id: user.id,
      note: validation.data.note,
    })
    .select("*")
    .single();

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(note, 201);
}
