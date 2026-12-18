import { requireAuthenticatedStudent } from "@/lib/supabase/student-page";
import { ProjectsWorkspace } from "@/components/student/projects-workspace";

export const instant = false;

export default async function StudentProjectsPage() {
  const { supabase, user } = await requireAuthenticatedStudent();

  const { data } = await supabase
    .from("projects")
    .select("*")
    .eq("student_id", user.id)
    .order("created_at", { ascending: false });

  return <ProjectsWorkspace initialProjects={data ?? []} />;
}
