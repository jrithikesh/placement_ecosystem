import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { fetchAuthenticatedStudentDataset } from "@/lib/supabase/student-dataset";
import { buildRiskRecoveryReport, type RiskRecoveryReport } from "./index";

export async function getStudentRiskRecoveryReport(
  supabase: SupabaseClient<Database>,
  user: User
): Promise<RiskRecoveryReport> {
  const dataset = await fetchAuthenticatedStudentDataset(supabase, user);
  return buildRiskRecoveryReport(dataset);
}
