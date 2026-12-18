import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { RecruiterLoginForm } from "@/components/forms/recruiter-login-form";

export const metadata: Metadata = {
  title: "Recruiter Sign In — INFINIX 26",
  description:
    "Sign in to the Placement Intelligence Ecosystem recruiter portal.",
};

async function RecruiterLoginContainer({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  return (
    <RecruiterLoginForm nextPath={params.next} initialError={params.error} />
  );
}

export default function RecruiterLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <AuthShell
      eyebrow="Recruiter Portal Access"
      title="Discover evidence-backed campus talent"
      subtitle="Manage verified company openings, inspect demonstrated project & DSA skills, and review consent-approved applications."
      assuranceTitle="Consent-Gated Recruiter Workspace"
      assuranceDescription="Company verification gates candidate discovery, student emails stay private, and internal Placement Risk & Recovery scores are never shared with employers."
      footer={
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>Onboarding a new hiring team?</span>
            <Link
              href="/recruiter/register"
              className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
            >
              Register recruiter account
            </Link>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2 text-xs">
            <span>Looking for student preparation?</span>
            <Link
              href="/login"
              className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
            >
              Switch to Student Sign In
            </Link>
          </div>
        </div>
      }
    >
      <div className="mb-6">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Recruiter Sign In
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your official recruiter credentials to open your hiring
          workspace.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="h-48 animate-pulse rounded-md bg-muted/60" />
        }
      >
        <RecruiterLoginContainer searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
