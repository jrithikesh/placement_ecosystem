import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { fetchAuthenticatedStudentDataset } from "@/lib/supabase/student-dataset";
import { buildCareerDnaReport, type CareerDnaReport } from "./index";

export async function getStudentCareerDnaReport(
  supabase: SupabaseClient<Database>,
  user: User
): Promise<CareerDnaReport> {
  const dataset = await fetchAuthenticatedStudentDataset(supabase, user);
  return buildCareerDnaReport(dataset);
}
