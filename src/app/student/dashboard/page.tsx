import { requireAuthenticatedStudent } from "@/lib/supabase/student-page";
import { getStudentDashboardAnalytics } from "@/lib/analytics/dashboard-server";
import { DashboardView } from "@/components/student/dashboard-view";

export const instant = false;

export default async function StudentDashboardPage() {
  const { supabase, user } = await requireAuthenticatedStudent();
  const analytics = await getStudentDashboardAnalytics(supabase, user);

  return <DashboardView analytics={analytics} />;
}
