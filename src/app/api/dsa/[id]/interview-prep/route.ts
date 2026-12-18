import type { Json } from "@/types/database";
import {
  apiError,
  apiSuccess,
  getAuthenticatedApiContext,
  isValidUuid,
  mapDatabaseError,
} from "@/lib/api/response";
import {
  GeminiServiceError,
  generateDsaInterviewPrep,
} from "@/lib/ai/interview-prep";
import { parseCachedInterviewPrep } from "@/lib/validators/interview-prep";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return apiError("Unauthorized", 401);
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return apiError("Invalid DSA record identifier", 400);
  }

  const { data: attempt, error: fetchError } = await auth.supabase
    .from("dsa_attempts")
    .select("*")
    .eq("id", id)
    .eq("student_id", auth.user.id)
    .maybeSingle();

  if (fetchError) {
    const mapped = mapDatabaseError(fetchError);
    return apiError(mapped.message, mapped.status);
  }

  if (!attempt) {
    return apiError("DSA record not found", 404);
  }

  const cachedNotes = parseCachedInterviewPrep(attempt.ai_interview_notes);
  if (cachedNotes) {
    return apiSuccess({
      attemptId: attempt.id,
      cached: true,
      notes: cachedNotes,
    });
  }

  let generatedNotes;
  try {
    generatedNotes = await generateDsaInterviewPrep(attempt);
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      return apiError(err.message, err.status);
    }
    return apiError(
      "Failed to generate interview preparation notes. Please retry.",
      502
    );
  }

  const { error: updateError } = await auth.supabase
    .from("dsa_attempts")
    .update({
      ai_interview_notes: generatedNotes as unknown as Json,
    })
    .eq("id", attempt.id)
    .eq("student_id", auth.user.id);

  if (updateError) {
    const mapped = mapDatabaseError(updateError);
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess({
    attemptId: attempt.id,
    cached: false,
    notes: generatedNotes,
  });
}
