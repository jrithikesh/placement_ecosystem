import Link from "next/link";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { RecruiterRegisterForm } from "@/components/forms/recruiter-register-form";

export const metadata: Metadata = {
  title: "Recruiter Registration — INFINIX 26",
  description:
    "Create a company hiring profile and recruiter account on INFINIX 26.",
};

export default function RecruiterRegisterPage() {
  return (
    <AuthShell
      eyebrow="Employer Onboarding"
      title="Register your company for campus hiring"
      subtitle="Submit recruiter and company details. Company accounts enter Pending Verification before candidate discovery and job publishing unlock."
      assuranceTitle="Consent-Gated Recruiter Workspace"
      assuranceDescription="Company verification gates candidate discovery, student emails stay private, and internal Placement Risk & Recovery scores are never shared with employers."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>Already onboarded?</span>
          <Link
            href="/recruiter/login"
            className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
          >
            Recruiter Sign In
          </Link>
        </div>
      }
    >
      <div className="mb-5">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Recruiter &amp; Company Setup
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Provide verified company metadata and your official hiring email.
        </p>
      </div>
      <RecruiterRegisterForm />
    </AuthShell>
  );
}
