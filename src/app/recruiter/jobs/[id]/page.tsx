import { notFound } from "next/navigation";
import { isValidUuid } from "@/lib/api/response";
import { requireAuthenticatedRecruiter } from "@/lib/supabase/recruiter-page";
import { fetchJobWithMatchedApplicants } from "@/lib/recruiter/server";
import { RecruiterShell } from "@/components/layout/recruiter-shell";
import { JobDetailWorkspace } from "@/components/recruiter/job-detail-workspace";

export const instant = false;

export default async function RecruiterJobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isValidUuid(id)) {
    notFound();
  }

  const { supabase, recruiterProfile, company } =
    await requireAuthenticatedRecruiter();

  const { job, applications } = await fetchJobWithMatchedApplicants(
    supabase,
    company!.id,
    id
  );

  if (!job) {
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
      <JobDetailWorkspace job={job} initialApplications={applications} />
    </RecruiterShell>
  );
}
