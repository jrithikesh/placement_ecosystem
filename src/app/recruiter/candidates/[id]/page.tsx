import { notFound } from "next/navigation";
import { isValidUuid } from "@/lib/api/response";
import { requireAuthenticatedRecruiter } from "@/lib/supabase/recruiter-page";
import {
  fetchConsentedCandidatesForRecruiter,
  fetchRecruiterDashboardSummary,
} from "@/lib/recruiter/server";
import { RecruiterShell } from "@/components/layout/recruiter-shell";
import { CandidateDetailWorkspace } from "@/components/recruiter/candidate-detail-workspace";

export const instant = false;

export default async function RecruiterCandidateDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ jobId?: string }>;
}) {
  const { id } = await params;
  const { jobId } = await searchParams;
  if (!isValidUuid(id)) {
    notFound();
  }

  const { supabase, recruiterProfile, company } =
    await requireAuthenticatedRecruiter();

  if (company!.verification_status !== "Verified") {
    notFound();
  }

  const dashboard = await fetchRecruiterDashboardSummary(
    supabase,
    company!,
    recruiterProfile!
  );

  const selectedJob =
    jobId && isValidUuid(jobId)
      ? dashboard.jobs.find((j) => j.id === jobId) ?? null
      : null;

  const candidates = await fetchConsentedCandidatesForRecruiter(supabase, {
    targetJob: selectedJob,
    studentId: id,
  });

  if (candidates.length === 0) {
    notFound();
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
      <CandidateDetailWorkspace
        candidateSummary={candidates[0]}
        jobs={dashboard.jobs}
        selectedJobId={selectedJob?.id ?? null}
      />
    </RecruiterShell>
  );
}
