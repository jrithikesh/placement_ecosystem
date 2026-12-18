import { requireAuthenticatedStudent } from "@/lib/supabase/student-page";
import { getStudentCareerDnaReport } from "@/lib/career-dna/server";
import { CareerDnaWorkspace } from "@/components/student/career-dna-workspace";

export const instant = false;

export default async function StudentCareerDnaPage() {
  const { supabase, user } = await requireAuthenticatedStudent();
  const report = await getStudentCareerDnaReport(supabase, user);

  return <CareerDnaWorkspace initialReport={report} />;
}
