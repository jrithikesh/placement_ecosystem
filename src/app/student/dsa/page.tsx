import { requireAuthenticatedStudent } from "@/lib/supabase/student-page";
import { DsaTrackerWorkspace } from "@/components/student/dsa-tracker-workspace";

export const instant = false;

export default async function StudentDsaPage() {
  const { supabase, user } = await requireAuthenticatedStudent();

  const { data } = await supabase
    .from("dsa_attempts")
    .select("*")
    .eq("student_id", user.id)
    .order("solved_at", { ascending: false })
    .order("created_at", { ascending: false });

  return <DsaTrackerWorkspace initialAttempts={data ?? []} />;
}
