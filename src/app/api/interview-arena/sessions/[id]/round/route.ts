import {
  apiError,
  apiSuccess,
  formatZodError,
  isValidUuid,
  mapDatabaseError,
  parseJsonBody,
} from "@/lib/api/response";
import { getStudentOnlyApiContext } from "@/lib/api/recruiter-auth";
import {
  evaluateRoundWithAiOrFallback,
  generateProjectDefenceQuestions,
} from "@/lib/ai/interview-arena";
import {
  buildArenaPerformanceReport,
  evaluateRound1Deterministic,
  sanitizeSessionForClient,
} from "@/lib/interview-arena/engine";
import type { ArenaSessionRoundData } from "@/lib/interview-arena/types";
import { arenaRoundSubmitSchema } from "@/lib/validators/interview-arena";
import type {
  InterviewArenaSessionUpdate,
  Json,
} from "@/types/database";

export async function POST(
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

  const validation = arenaRoundSubmitSchema.safeParse(parsedJson.body);
  if (!validation.success) {
    return apiError(formatZodError(validation.error), 400);
  }

  const payload = validation.data;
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
      `Session is already "${session.status}" and cannot accept submissions.`,
      409
    );
  }

  const roundData = structuredClone(
    session.round_data as unknown as ArenaSessionRoundData
  );

  // Prevent duplicate submission or out-of-order round skipping
  const existingEvalMap = {
    1: roundData.round1.evaluation,
    2: roundData.round2.evaluation,
    3: roundData.round3.evaluation,
    4: roundData.round4.evaluation,
    5: roundData.round5.evaluation,
  };

  if (existingEvalMap[payload.roundNumber]) {
    return apiError(
      `Round ${payload.roundNumber} has already been submitted and evaluated.`,
      409
    );
  }

  if (payload.roundNumber !== session.current_round) {
    return apiError(
      `Expected Round ${session.current_round} submission next, received Round ${payload.roundNumber}.`,
      409
    );
  }

  const boundedElapsed = Math.max(0, Math.min(payload.elapsedSeconds, 3600));

  if (payload.roundNumber === 1) {
    const evaluation = evaluateRound1Deterministic(
      roundData.round1.questions,
      payload.answers,
      boundedElapsed,
      roundData.round1.timeLimitSeconds,
      payload.timedOut
    );
    roundData.round1.submittedAnswers = payload.answers;
    roundData.round1.evaluation = evaluation;
  } else if (payload.roundNumber === 2) {
    const evaluation = await evaluateRoundWithAiOrFallback({
      roundNumber: 2,
      dsaPayload: {
        problem: roundData.round2.problem,
        language: payload.language,
        code: payload.code,
        explanation: payload.explanation,
        timeComplexity: payload.timeComplexity,
        spaceComplexity: payload.spaceComplexity,
      },
      elapsedSeconds: boundedElapsed,
      timeLimitSeconds: roundData.round2.timeLimitSeconds,
      timedOut: payload.timedOut,
    });
    roundData.round2.submittedAnswer = {
      language: payload.language,
      code: payload.code,
      explanation: payload.explanation,
      timeComplexity: payload.timeComplexity,
      spaceComplexity: payload.spaceComplexity,
    };
    roundData.round2.evaluation = evaluation;
  } else if (payload.roundNumber === 3) {
    const evaluation = await evaluateRoundWithAiOrFallback({
      roundNumber: 3,
      technicalPayload: {
        questions: roundData.round3.questions,
        answers: payload.answers,
      },
      elapsedSeconds: boundedElapsed,
      timeLimitSeconds: roundData.round3.timeLimitSeconds,
      timedOut: payload.timedOut,
    });
    roundData.round3.submittedAnswers = payload.answers;
    roundData.round3.evaluation = evaluation;
  } else if (payload.roundNumber === 4) {
    if (
      payload.selectedProjectId !== undefined &&
      payload.selectedProjectId !== roundData.round4.selectedProjectId
    ) {
      if (payload.selectedProjectId) {
        const { data: proj } = await supabase
          .from("projects")
          .select("*")
          .eq("id", payload.selectedProjectId)
          .eq("student_id", user.id)
          .maybeSingle();
        if (proj) {
          const qRes = await generateProjectDefenceQuestions(proj);
          roundData.round4.selectedProjectId = proj.id;
          roundData.round4.selectedProjectTitle = proj.title;
          roundData.round4.selectedProjectTechStack = proj.tech_stack ?? [];
          roundData.round4.selectedProjectDescription = proj.description;
          roundData.round4.questions = qRes.questions;
          roundData.round4.questionsSource = qRes.source;
        }
      }
    }

    const evaluation = await evaluateRoundWithAiOrFallback({
      roundNumber: 4,
      projectPayload: {
        projectTitle: roundData.round4.selectedProjectTitle,
        projectTechStack: roundData.round4.selectedProjectTechStack,
        projectDescription: roundData.round4.selectedProjectDescription,
        questions: roundData.round4.questions,
        answers: payload.answers,
      },
      elapsedSeconds: boundedElapsed,
      timeLimitSeconds: roundData.round4.timeLimitSeconds,
      timedOut: payload.timedOut,
    });
    roundData.round4.submittedAnswers = payload.answers;
    roundData.round4.evaluation = evaluation;
  } else if (payload.roundNumber === 5) {
    const evaluation = await evaluateRoundWithAiOrFallback({
      roundNumber: 5,
      hrPayload: {
        questions: roundData.round5.questions,
        answers: payload.answers,
      },
      elapsedSeconds: boundedElapsed,
      timeLimitSeconds: roundData.round5.timeLimitSeconds,
      timedOut: payload.timedOut,
    });
    roundData.round5.submittedAnswers = payload.answers;
    roundData.round5.evaluation = evaluation;
  }

  const nextDuration = session.total_duration_seconds + boundedElapsed;
  const isFinalRound = payload.roundNumber === 5;
  const nextRound = isFinalRound ? 5 : payload.roundNumber + 1;

  const updateFields: InterviewArenaSessionUpdate = {
    current_round: nextRound,
    total_duration_seconds: nextDuration,
    round_data: roundData as unknown as Json,
  };

  if (isFinalRound) {
    const completedAt = new Date().toISOString();
    const report = buildArenaPerformanceReport(
      roundData,
      nextDuration,
      completedAt
    );
    updateFields.status = "completed";
    updateFields.completed_at = completedAt;
    updateFields.overall_score = report.overallScore;
    updateFields.performance_report = report as unknown as Json;
  }

  const { data: updated, error: updateErr } = await supabase
    .from("interview_arena_sessions")
    .update(updateFields)
    .eq("id", id)
    .eq("student_id", user.id)
    .select("*")
    .single();

  if (updateErr || !updated) {
    const mapped = mapDatabaseError(
      updateErr ?? { message: "Failed to persist round evaluation." }
    );
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(sanitizeSessionForClient(updated));
}
