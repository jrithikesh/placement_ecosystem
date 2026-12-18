import { ensureStudentProfile } from "@/lib/supabase/profile";
import { profilePatchSchema } from "@/lib/validators/profile";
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

  try {
    const profile = await ensureStudentProfile(auth.supabase, auth.user);
    return apiSuccess(profile);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load student profile";
    return apiError(message, 500);
  }
}

export async function PATCH(request: Request) {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return apiError("Unauthorized", 401);
  }

  const parsedJson = await parseJsonBody(request);
  if (parsedJson.error !== null) {
    return apiError(parsedJson.error, 400);
  }

  const validation = profilePatchSchema.safeParse(parsedJson.body);
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  const patchData = { ...validation.data };
  if (Object.keys(patchData).length === 0) {
    return apiError("No valid profile fields provided for update", 400);
  }

  try {
    await ensureStudentProfile(auth.supabase, auth.user);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to initialize profile";
    return apiError(message, 500);
  }

  const { data, error } = await auth.supabase
    .from("profiles")
    .update({
      ...patchData,
      cgpa:
        patchData.cgpa !== undefined && patchData.cgpa !== null
          ? Number(patchData.cgpa.toFixed(2))
          : patchData.cgpa,
    })
    .eq("id", auth.user.id)
    .select("*")
    .single();

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(data);
}
