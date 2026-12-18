import {
  apiError,
  apiSuccess,
  formatZodError,
  mapDatabaseError,
  parseJsonBody,
} from "@/lib/api/response";
import { getStudentOnlyApiContext } from "@/lib/api/recruiter-auth";
import { studentConsentSchema } from "@/lib/validators/recruiter";

const DEFAULT_CONSENT = {
  is_discoverable: false,
  share_display_name: true,
  share_education: true,
  share_aptitude_summary: true,
  share_interview_summary: true,
  share_profile_links: false,
};

export async function GET() {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase, user } = auth.context;
  const { data, error } = await supabase
    .from("student_recruiter_consent")
    .select("*")
    .eq("student_id", user.id)
    .maybeSingle();

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(
    data ?? {
      student_id: user.id,
      ...DEFAULT_CONSENT,
      updated_at: new Date().toISOString(),
    }
  );
}

export async function PUT(request: Request) {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const parsedJson = await parseJsonBody(request);
  if (parsedJson.error !== null) {
    return apiError(parsedJson.error, 400);
  }

  const validation = studentConsentSchema.safeParse(parsedJson.body);
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  const { supabase, user } = auth.context;
  const { data, error } = await supabase
    .from("student_recruiter_consent")
    .upsert(
      {
        student_id: user.id,
        ...validation.data,
      },
      { onConflict: "student_id" }
    )
    .select("*")
    .single();

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(data);
}
