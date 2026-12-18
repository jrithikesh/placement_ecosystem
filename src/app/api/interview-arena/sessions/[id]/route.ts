import {
  apiError,
  apiSuccess,
  formatZodError,
  isValidUuid,
  mapDatabaseError,
  parseJsonBody,
} from "@/lib/api/response";
import { getStudentOnlyApiContext } from "@/lib/api/recruiter-auth";
import { generateProjectDefenceQuestions } from "@/lib/ai/interview-arena";
import { sanitizeSessionForClient } from "@/lib/interview-arena/engine";
import { arenaPatchSessionSchema } from "@/lib/validators/interview-arena";
import type { ArenaSessionRoundData } from "@/lib/interview-arena/types";
import type { Json, ProjectRow } from "@/types/database";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return apiError("Invalid session ID", 400);
  }

  const { supabase, user } = auth.context;
  const { data, error } = await supabase
    .from("interview_arena_sessions")
    .select("*")
    .eq("id", id)
    .eq("student_id", user.id)
    .maybeSingle();

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  if (!data) {
    return apiError("Interview session not found.", 404);
  }

  return apiSuccess(sanitizeSessionForClient(data));
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return apiError("Invalid session ID", 400);
  }

  const parsedJson = await parseJsonBody(request);
  if (parsedJson.error !== null) {
    return apiError(parsedJson.error, 400);
  }

  const validation = arenaPatchSessionSchema.safeParse(parsedJson.body);
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  const { supabase, user } = auth.context;
  const { data: session, error: fetchError } = await supabase
    .from("interview_arena_sessions")
    .select("*")
    .eq("id", id)
    .eq("student_id", user.id)
    .maybeSingle();

  if (fetchError) {
    const mapped = mapDatabaseError(fetchError);
    return apiError(mapped.message, mapped.status);
  }

  if (!session) {
    return apiError("Interview session not found.", 404);
  }

  if (session.status !== "in_progress") {
    return apiError(
      `Cannot modify a session with status "${session.status}".`,
      409
    );
  }

  const input = validation.data;
  const roundData = structuredClone(
    session.round_data as unknown as ArenaSessionRoundData
  );

  if (input.action === "abandon") {
    const { data: updated, error: updateErr } = await supabase
      .from("interview_arena_sessions")
      .update({
        status: "abandoned",
        completed_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("student_id", user.id)
      .select("*")
      .single();

    if (updateErr || !updated) {
      const mapped = mapDatabaseError(
        updateErr ?? { message: "Failed to abandon session." }
      );
      return apiError(mapped.message, mapped.status);
    }
    return apiSuccess(sanitizeSessionForClient(updated));
  }

  if (input.action === "select_project") {
    if (roundData.round4.evaluation) {
      return apiError(
        "Project Defence round has already been submitted.",
        409
      );
    }

    let selectedProject: ProjectRow | null = null;
    if (input.projectId) {
      const { data: proj } = await supabase
        .from("projects")
        .select("*")
        .eq("id", input.projectId)
        .eq("student_id", user.id)
        .maybeSingle();

      if (!proj) {
        return apiError("Selected project not found.", 404);
      }
      selectedProject = proj;
    }

    const qRes = await generateProjectDefenceQuestions(selectedProject);
    roundData.round4.selectedProjectId = selectedProject?.id ?? null;
    roundData.round4.selectedProjectTitle =
      selectedProject?.title ??
      "Architecture Design Scenario (No Project Recorded)";
    roundData.round4.selectedProjectTechStack =
      selectedProject?.tech_stack ?? [];
    roundData.round4.selectedProjectDescription =
      selectedProject?.description ?? null;
    roundData.round4.questions = qRes.questions;
    roundData.round4.questionsSource = qRes.source;
    roundData.round4.draftAnswers = {};

    const { data: updated, error: updateErr } = await supabase
      .from("interview_arena_sessions")
      .update({
        round_data: roundData as unknown as Json,
      })
      .eq("id", id)
      .eq("student_id", user.id)
      .select("*")
      .single();

    if (updateErr || !updated) {
      const mapped = mapDatabaseError(
        updateErr ?? { message: "Failed to update selected project." }
      );
      return apiError(mapped.message, mapped.status);
    }
    return apiSuccess(sanitizeSessionForClient(updated));
  }

  // save_draft
  if (input.action === "save_draft") {
    const r = input.roundNumber;
    if (r === 1 && !roundData.round1.evaluation) {
      roundData.round1.draftAnswers =
        typeof input.payload === "object" && input.payload !== null
          ? (input.payload as Record<string, number>)
          : {};
      roundData.round1.draftElapsedSeconds = input.elapsedSeconds;
    } else if (r === 2 && !roundData.round2.evaluation) {
      if (typeof input.payload === "object" && input.payload !== null) {
        roundData.round2.draftAnswer =
          input.payload as typeof roundData.round2.draftAnswer;
      }
      roundData.round2.draftElapsedSeconds = input.elapsedSeconds;
    } else if (r === 3 && !roundData.round3.evaluation) {
      roundData.round3.draftAnswers =
        typeof input.payload === "object" && input.payload !== null
          ? (input.payload as Record<string, string>)
          : {};
      roundData.round3.draftElapsedSeconds = input.elapsedSeconds;
    } else if (r === 4 && !roundData.round4.evaluation) {
      roundData.round4.draftAnswers =
        typeof input.payload === "object" && input.payload !== null
          ? (input.payload as Record<string, string>)
          : {};
      roundData.round4.draftElapsedSeconds = input.elapsedSeconds;
    } else if (r === 5 && !roundData.round5.evaluation) {
      roundData.round5.draftAnswers =
        typeof input.payload === "object" && input.payload !== null
          ? (input.payload as Record<string, string>)
          : {};
      roundData.round5.draftElapsedSeconds = input.elapsedSeconds;
    }

    const { data: updated, error: updateErr } = await supabase
      .from("interview_arena_sessions")
      .update({
        round_data: roundData as unknown as Json,
      })
      .eq("id", id)
      .eq("student_id", user.id)
      .select("*")
      .single();

    if (updateErr || !updated) {
      const mapped = mapDatabaseError(
        updateErr ?? { message: "Failed to save draft." }
      );
      return apiError(mapped.message, mapped.status);
    }
    return apiSuccess(sanitizeSessionForClient(updated));
  }

  return apiError("Unsupported session patch action.", 400);
}
