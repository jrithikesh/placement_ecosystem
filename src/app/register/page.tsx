import Link from "next/link";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/forms/register-form";

export const metadata: Metadata = {
  title: "Register — INFINIX 26",
  description:
    "Create your student account in the Placement Intelligence Ecosystem.",
};

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="Academic Onboarding"
      title="Create your student intelligence profile"
      subtitle="Register with your academic details to track technical readiness, interview feedback, and target role milestones across the semester."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>Already have a student account?</span>
          <Link
            href="/login"
            className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
          >
            Sign in instead
          </Link>
        </div>
      }
    >
      <div className="mb-6">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Student Registration
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          All fields are validated and saved directly to your student profile.
        </p>
      </div>
      <RegisterForm />
    </AuthShell>
  );
}
