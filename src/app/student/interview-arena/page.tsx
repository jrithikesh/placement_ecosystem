import { requireAuthenticatedStudent } from "@/lib/supabase/student-page";
import { sanitizeSessionForClient } from "@/lib/interview-arena/engine";
import { InterviewArenaWorkspace } from "@/components/student/interview-arena-workspace";
import type { InterviewArenaSessionRow, ProjectRow } from "@/types/database";

export const instant = false;

export default async function StudentInterviewArenaPage({
  searchParams,
}: {
  searchParams: Promise<{ session?: string }>;
}) {
  const { session: requestedSessionId } = await searchParams;
  const { supabase, user } = await requireAuthenticatedStudent();

  const [sessionsRes, projectsRes] = await Promise.all([
    supabase
      .from("interview_arena_sessions")
      .select("*")
      .eq("student_id", user.id)
      .order("started_at", { ascending: false }),
    supabase
      .from("projects")
      .select("*")
      .eq("student_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const rawSessions = (sessionsRes.data ?? []) as InterviewArenaSessionRow[];
  const sanitizedSessions = rawSessions.map(sanitizeSessionForClient);
  const projects = (projectsRes.data ?? []) as ProjectRow[];

  return (
    <InterviewArenaWorkspace
      initialSessions={sanitizedSessions}
      initialSelectedSessionId={requestedSessionId ?? null}
      studentProjects={projects}
    />
  );
}
