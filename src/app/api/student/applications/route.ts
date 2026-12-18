import {
  apiError,
  apiSuccess,
  formatZodError,
  mapDatabaseError,
  parseJsonBody,
} from "@/lib/api/response";
import { getStudentOnlyApiContext } from "@/lib/api/recruiter-auth";
import { jobApplicationCreateSchema } from "@/lib/validators/recruiter";

export async function GET() {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase, user } = auth.context;
  const { data, error } = await supabase
    .from("job_applications")
    .select("*")
    .eq("student_id", user.id)
    .order("applied_at", { ascending: false });

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(data ?? []);
}

export async function POST(request: Request) {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const parsedJson = await parseJsonBody(request);
  if (parsedJson.error !== null) {
    return apiError(parsedJson.error, 400);
  }

  const validation = jobApplicationCreateSchema.safeParse(parsedJson.body);
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  const { supabase, user } = auth.context;
  const { job_id, cover_note } = validation.data;

  // Verify job exists, is Published, and belongs to a Verified company.
  const { data: job, error: jobErr } = await supabase
    .from("jobs")
    .select("id, status, company_id")
    .eq("id", job_id)
    .maybeSingle();

  if (jobErr || !job) {
    return apiError("Opportunity not found or unavailable.", 404);
  }

  if (job.status !== "Published") {
    return apiError("This opportunity is no longer accepting applications.", 400);
  }

  const { data: application, error: insertErr } = await supabase
    .from("job_applications")
    .insert({
      job_id,
      student_id: user.id,
      status: "Applied",
      cover_note: cover_note ?? null,
    })
    .select("*")
    .single();

  if (insertErr) {
    const mapped = mapDatabaseError(
      insertErr,
      "You have already applied to this opportunity."
    );
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(application, 201);
}
