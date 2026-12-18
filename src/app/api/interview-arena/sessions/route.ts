import { apiError, apiSuccess, mapDatabaseError } from "@/lib/api/response";
import { getStudentOnlyApiContext } from "@/lib/api/recruiter-auth";
import {
  buildInitialRoundData,
  sanitizeSessionForClient,
} from "@/lib/interview-arena/engine";
import { generateProjectDefenceQuestions } from "@/lib/ai/interview-arena";
import type { InterviewArenaSessionRow, Json, ProjectRow } from "@/types/database";

export async function GET() {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase, user } = auth.context;
  const { data, error } = await supabase
    .from("interview_arena_sessions")
    .select("*")
    .eq("student_id", user.id)
    .order("started_at", { ascending: false });

  if (error) {
    const mapped = mapDatabaseError(error);
    return apiError(mapped.message, mapped.status);
  }

  const sessions = (data ?? []) as InterviewArenaSessionRow[];
  const sanitized = sessions.map(sanitizeSessionForClient);

  const completedScores = sessions
    .filter((s) => s.status === "completed" && s.overall_score !== null)
    .map((s) => s.overall_score as number);

  return apiSuccess({
    sessions: sanitized,
    summary: {
      totalAttempts: sessions.length,
      completedCount: completedScores.length,
      bestScore:
        completedScores.length > 0 ? Math.max(...completedScores) : null,
      latestScore: completedScores.length > 0 ? completedScores[0] : null,
    },
  });
}

export async function POST() {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const { supabase, user } = auth.context;

  // Check if an in-progress session already exists to prevent accidental parallel forks.
  const { data: activeExisting, error: activeError } = await supabase
    .from("interview_arena_sessions")
    .select("*")
    .eq("student_id", user.id)
    .eq("status", "in_progress")
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (activeError) {
    const mapped = mapDatabaseError(activeError);
    return apiError(mapped.message, mapped.status);
  }

  if (activeExisting) {
    return apiSuccess({
      resumed: true,
      session: sanitizeSessionForClient(activeExisting),
    });
  }

  const { data: projectsData } = await supabase
    .from("projects")
    .select("*")
    .eq("student_id", user.id)
    .order("created_at", { ascending: false });

  const projects = (projectsData ?? []) as ProjectRow[];
  const seed = Math.floor(Date.now() / 1000);
  const initialRoundData = buildInitialRoundData(projects, seed);

  // Pre-generate grounded Project Defence questions for the default project if recorded
  if (initialRoundData.round4.selectedProjectId) {
    const selectedProj = projects.find(
      (p) => p.id === initialRoundData.round4.selectedProjectId
    );
    if (selectedProj) {
      const qRes = await generateProjectDefenceQuestions(selectedProj);
      initialRoundData.round4.questions = qRes.questions;
      initialRoundData.round4.questionsSource = qRes.source;
    }
  }

  const { data: inserted, error: insertError } = await supabase
    .from("interview_arena_sessions")
    .insert({
      student_id: user.id,
      status: "in_progress",
      current_round: 1,
      total_duration_seconds: 0,
      round_data: initialRoundData as unknown as Json,
    })
    .select("*")
    .single();

  if (insertError || !inserted) {
    const mapped = mapDatabaseError(
      insertError ?? { message: "Failed to start interview session." }
    );
    return apiError(mapped.message, mapped.status);
  }

  return apiSuccess(
    {
      resumed: false,
      session: sanitizeSessionForClient(inserted),
    },
    201
  );
}
