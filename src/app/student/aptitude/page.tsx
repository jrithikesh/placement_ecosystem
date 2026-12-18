import { requireAuthenticatedStudent } from "@/lib/supabase/student-page";
import { AptitudeWorkspace } from "@/components/student/aptitude-workspace";

export const instant = false;

export default async function StudentAptitudePage() {
  const { supabase, user } = await requireAuthenticatedStudent();

  const { data } = await supabase
    .from("aptitude_tests")
    .select("*")
    .eq("student_id", user.id)
    .order("test_date", { ascending: false });

  return <AptitudeWorkspace initialTests={data ?? []} />;
}
