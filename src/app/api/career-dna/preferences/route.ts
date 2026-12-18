import { ensureStudentProfile } from "@/lib/supabase/profile";
import { careerPreferencesSchema } from "@/lib/validators/career-dna";
import {
  apiError,
  apiSuccess,
  formatZodError,
  getAuthenticatedApiContext,
  mapDatabaseError,
  parseJsonBody,
} from "@/lib/api/response";

export async function GET() {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return apiError("Unauthorized", 401);
  }

  const { data, error } = await auth.supabase
    .from("career_preferences")
    .select("*")
    .eq("student_id", auth.user.id)
    .maybeSingle();

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(data);
}

async function upsertPreferences(request: Request) {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return apiError("Unauthorized", 401);
  }

  const parsedJson = await parseJsonBody(request);
  if (parsedJson.error !== null) {
    return apiError(parsedJson.error, 400);
  }

  const validation = careerPreferencesSchema.safeParse(parsedJson.body);
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  try {
    await ensureStudentProfile(auth.supabase, auth.user);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to verify student profile";
    return apiError(message, 500);
  }

  const { data, error } = await auth.supabase
    .from("career_preferences")
    .upsert(
      {
        student_id: auth.user.id,
        preferred_roles: validation.data.preferred_roles,
        areas_of_interest: validation.data.areas_of_interest,
        preferred_technologies: validation.data.preferred_technologies,
        career_direction: validation.data.career_direction,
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

export async function PUT(request: Request) {
  return upsertPreferences(request);
}

export async function PATCH(request: Request) {
  return upsertPreferences(request);
}
