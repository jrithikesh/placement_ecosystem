import { dsaAttemptPatchSchema } from "@/lib/validators/dsa-attempt";
import {
  apiError,
  apiSuccess,
  formatZodError,
  getAuthenticatedApiContext,
  isValidUuid,
  mapDatabaseError,
  parseJsonBody,
} from "@/lib/api/response";
import { handleStudentDelete } from "@/lib/api/student-crud";
import type { DsaAttemptUpdate, Json } from "@/types/database";

const TRACKED_MANUAL_OVERRIDE_KEYS = [
  "title",
  "topic",
  "difficulty",
  "problem_url",
  "solved_at",
  "status",
] as const;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return apiError("Unauthorized", 401);
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return apiError("Invalid record identifier", 400);
  }

  const parsedJson = await parseJsonBody(request);
  if (parsedJson.error !== null) {
    return apiError(parsedJson.error, 400);
  }

  const validation = dsaAttemptPatchSchema.safeParse(parsedJson.body);
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  const { data: existing, error: fetchErr } = await auth.supabase
    .from("dsa_attempts")
    .select("*")
    .eq("id", id)
    .eq("student_id", auth.user.id)
    .maybeSingle();

  if (fetchErr) {
    const mapped = mapDatabaseError(fetchErr);
    return apiError(mapped.message, mapped.status);
  }

  if (!existing) {
    return apiError("Record not found", 404);
  }

  const { ai_interview_notes, ...restInput } = validation.data;
  const overrideSet = new Set<string>(existing.manual_override_fields ?? []);
  for (const key of TRACKED_MANUAL_OVERRIDE_KEYS) {
    if (key in validation.data && validation.data[key] !== undefined) {
      overrideSet.add(key);
    }
  }

  const updatePayload: DsaAttemptUpdate = {
    ...restInput,
    ...(ai_interview_notes !== undefined
      ? { ai_interview_notes: ai_interview_notes as Json | null }
      : {}),
    manual_override_fields: Array.from(overrideSet),
  };

  if (
    ("topic" in restInput && restInput.topic && restInput.topic !== "Metadata Pending") ||
    ("difficulty" in restInput && restInput.difficulty)
  ) {
    updatePayload.metadata_source = "manual";
    updatePayload.metadata_confidence = "verified";
  }

  if (restInput.status === "Solved") {
    updatePayload.verification_status = "manual";
  }

  const { data: updated, error: updateErr } = await auth.supabase
    .from("dsa_attempts")
    .update(updatePayload)
    .eq("id", id)
    .eq("student_id", auth.user.id)
    .select("*")
    .single();

  if (updateErr) {
    const mapped = mapDatabaseError(updateErr);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(updated);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleStudentDelete(id, "dsa_attempts");
}
