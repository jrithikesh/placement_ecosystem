import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/forms/login-form";

export const metadata: Metadata = {
  title: "Sign In — INFINIX 26",
  description: "Sign in to your Placement Intelligence Ecosystem student portal.",
};

async function LoginFormContainer({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  return <LoginForm nextPath={params.next} initialError={params.error} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <AuthShell
      eyebrow="Student Portal Access"
      title="Sign in to continue your preparation"
      subtitle="Access your DSA progress, portfolio projects, mock interview evaluations, aptitude drills, and placement readiness goals."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>New to the placement portal?</span>
          <Link
            href="/register"
            className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
          >
            Register student account
          </Link>
        </div>
      }
    >
      <div className="mb-6">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Student Sign In
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your credentials to enter the student workspace.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="h-48 animate-pulse rounded-md bg-muted/60" />
        }
      >
        <LoginFormContainer searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
