import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { ensureStudentProfile } from "@/lib/supabase/profile";
import {
  buildPlacementDashboardAnalytics,
  type PlacementDashboardAnalytics,
} from "./index";

export async function getStudentDashboardAnalytics(
  supabase: SupabaseClient<Database>,
  user: User
): Promise<PlacementDashboardAnalytics> {
  const [
    profile,
    skillsResult,
    dsaResult,
    projectsResult,
    interviewsResult,
    aptitudeResult,
    goalsResult,
    arenaResult,
  ] = await Promise.all([
    ensureStudentProfile(supabase, user).catch(() => null),
    supabase
      .from("student_skills")
      .select("*")
      .eq("student_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("dsa_attempts")
      .select("*")
      .eq("student_id", user.id)
      .order("solved_at", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("projects")
      .select("*")
      .eq("student_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("mock_interviews")
      .select("*")
      .eq("student_id", user.id)
      .order("interview_date", { ascending: false }),
    supabase
      .from("aptitude_tests")
      .select("*")
      .eq("student_id", user.id)
      .order("test_date", { ascending: false }),
    supabase
      .from("goals")
      .select("*")
      .eq("student_id", user.id)
      .order("deadline", { ascending: true }),
    supabase
      .from("interview_arena_sessions")
      .select("*")
      .eq("student_id", user.id)
      .eq("status", "completed")
      .order("completed_at", { ascending: false }),
  ]);

  return buildPlacementDashboardAnalytics({
    profile,
    skills: skillsResult.data ?? [],
    dsaAttempts: dsaResult.data ?? [],
    projects: projectsResult.data ?? [],
    mockInterviews: interviewsResult.data ?? [],
    aptitudeTests: aptitudeResult.data ?? [],
    goals: goalsResult.data ?? [],
    arenaSessions: arenaResult.data ?? [],
  });
}
