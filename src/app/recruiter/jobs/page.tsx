import { requireAuthenticatedRecruiter } from "@/lib/supabase/recruiter-page";
import { fetchRecruiterDashboardSummary } from "@/lib/recruiter/server";
import { RecruiterShell } from "@/components/layout/recruiter-shell";
import { JobsWorkspace } from "@/components/recruiter/jobs-workspace";

export const instant = false;

export default async function RecruiterJobsPage() {
  const { supabase, recruiterProfile, company } =
    await requireAuthenticatedRecruiter();

  const summary = await fetchRecruiterDashboardSummary(
    supabase,
    company!,
    recruiterProfile!
  );

  return (
    <RecruiterShell
      identity={{
        recruiterName: recruiterProfile!.recruiter_name,
        designation: recruiterProfile!.designation,
        officialEmail: recruiterProfile!.official_email,
        companyName: company!.name,
        industry: company!.industry,
        verificationStatus: company!.verification_status,
      }}
    >
      <JobsWorkspace
        initialJobs={summary.jobs}
        verificationStatus={company!.verification_status}
      />
    </RecruiterShell>
  );
}
