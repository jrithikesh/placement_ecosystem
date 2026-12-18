import { requireAuthenticatedRecruiter } from "@/lib/supabase/recruiter-page";
import { isValidUuid } from "@/lib/api/response";
import {
  fetchConsentedCandidatesForRecruiter,
  fetchRecruiterDashboardSummary,
} from "@/lib/recruiter/server";
import type { CandidateDiscoverySummary } from "@/lib/recruiter/types";
import { RecruiterShell } from "@/components/layout/recruiter-shell";
import { CandidatesWorkspace } from "@/components/recruiter/candidates-workspace";

export const instant = false;

export default async function RecruiterCandidatesPage({
  searchParams,
}: {
  searchParams: Promise<{ jobId?: string }>;
}) {
  const { jobId } = await searchParams;
  const { supabase, recruiterProfile, company } =
    await requireAuthenticatedRecruiter();

  const summary = await fetchRecruiterDashboardSummary(
    supabase,
    company!,
    recruiterProfile!
  );

  const selectedJob =
    jobId && isValidUuid(jobId)
      ? summary.jobs.find((j) => j.id === jobId) ?? null
      : null;

  let candidates: CandidateDiscoverySummary[] = [];
  if (company!.verification_status === "Verified") {
    candidates = await fetchConsentedCandidatesForRecruiter(supabase, {
      targetJob: selectedJob,
    });
  }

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
      <CandidatesWorkspace
        verificationStatus={company!.verification_status}
        jobs={summary.jobs}
        selectedJobId={selectedJob?.id ?? null}
        initialCandidates={candidates}
      />
    </RecruiterShell>
  );
}
