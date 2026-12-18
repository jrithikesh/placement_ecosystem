import { requireAuthenticatedStudent } from "@/lib/supabase/student-page";
import { getStudentRiskRecoveryReport } from "@/lib/risk-recovery/server";
import { RiskRecoveryWorkspace } from "@/components/student/risk-recovery-workspace";

export const instant = false;

export default async function StudentRiskRecoveryPage() {
  const { supabase, user } = await requireAuthenticatedStudent();
  const report = await getStudentRiskRecoveryReport(supabase, user);

  return <RiskRecoveryWorkspace initialReport={report} />;
}
