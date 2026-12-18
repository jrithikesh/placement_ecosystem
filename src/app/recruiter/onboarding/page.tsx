import { requireAuthenticatedRecruiter } from "@/lib/supabase/recruiter-page";
import { RecruiterShell } from "@/components/layout/recruiter-shell";
import { OnboardingWorkspace } from "@/components/recruiter/onboarding-workspace";

export const instant = false;

export default async function RecruiterOnboardingPage() {
  const { user, recruiterProfile, company } =
    await requireAuthenticatedRecruiter({
      allowIncompleteOnboarding: true,
    });

  return (
    <RecruiterShell
      identity={{
        recruiterName:
          recruiterProfile?.recruiter_name ??
          (typeof user.user_metadata?.recruiter_name === "string"
            ? user.user_metadata.recruiter_name
            : "Recruiter"),
        designation:
          recruiterProfile?.designation ??
          (typeof user.user_metadata?.designation === "string"
            ? user.user_metadata.designation
            : "Hiring Partner"),
        officialEmail:
          recruiterProfile?.official_email ?? user.email ?? "",
        companyName: company?.name ?? null,
        industry: company?.industry ?? null,
        verificationStatus: company?.verification_status ?? "Pending",
      }}
    >
      <OnboardingWorkspace
        initialEmail={user.email ?? ""}
        initialRecruiterProfile={recruiterProfile}
        initialCompany={company}
      />
    </RecruiterShell>
  );
}
