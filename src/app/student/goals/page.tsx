import { requireAuthenticatedStudent } from "@/lib/supabase/student-page";
import { GoalsWorkspace } from "@/components/student/goals-workspace";

export const instant = false;

export default async function StudentGoalsPage() {
  const { supabase, user } = await requireAuthenticatedStudent();

  const { data } = await supabase
    .from("goals")
    .select("*")
    .eq("student_id", user.id)
    .order("deadline", { ascending: true });

  const todayIso = new Date().toISOString().slice(0, 10);

  return <GoalsWorkspace initialGoals={data ?? []} todayIso={todayIso} />;
}
