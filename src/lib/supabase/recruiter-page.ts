import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  ensureRecruiterOnboarding,
  resolveUserRole,
} from "@/lib/supabase/roles";

export async function requireAuthenticatedRecruiter(options?: {
  allowIncompleteOnboarding?: boolean;
}) {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/recruiter/login");
  }

  const role = await resolveUserRole(supabase, user);
  if (role !== "recruiter") {
    redirect("/student/dashboard");
  }

  const { recruiterProfile, company } = await ensureRecruiterOnboarding(
    supabase,
    user
  );

  if (
    !options?.allowIncompleteOnboarding &&
    (!recruiterProfile || !company)
  ) {
    redirect("/recruiter/onboarding");
  }

  return {
    supabase,
    user,
    recruiterProfile,
    company,
  };
}
