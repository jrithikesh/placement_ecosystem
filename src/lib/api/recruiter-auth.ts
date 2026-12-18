import type { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type {
  CompanyRow,
  Database,
  RecruiterProfileRow,
} from "@/types/database";
import {
  apiError,
  getAuthenticatedApiContext,
} from "@/lib/api/response";
import {
  fetchRecruiterContextRecords,
  resolveUserRole,
} from "@/lib/supabase/roles";

export type RecruiterApiContext = {
  supabase: SupabaseClient<Database>;
  user: User;
  recruiterProfile: RecruiterProfileRow | null;
  company: CompanyRow | null;
};

export async function getRecruiterApiContext(options?: {
  requireCompanyProfile?: boolean;
  requireVerifiedCompany?: boolean;
}): Promise<
  { context: RecruiterApiContext; errorResponse: null } | { context: null; errorResponse: NextResponse }
> {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return { context: null, errorResponse: apiError("Unauthorized", 401) };
  }

  const role = await resolveUserRole(auth.supabase, auth.user);
  if (role !== "recruiter") {
    return {
      context: null,
      errorResponse: apiError("Forbidden: recruiter access required.", 403),
    };
  }

  const { recruiterProfile, company } = await fetchRecruiterContextRecords(
    auth.supabase,
    auth.user.id
  );

  if (options?.requireCompanyProfile && (!recruiterProfile || !company)) {
    return {
      context: null,
      errorResponse: apiError(
        "Complete recruiter and company onboarding before using this endpoint.",
        403
      ),
    };
  }

  if (
    options?.requireVerifiedCompany &&
    company?.verification_status !== "Verified"
  ) {
    return {
      context: null,
      errorResponse: apiError(
        "Company verification is required before accessing candidate records or publishing openings.",
        403
      ),
    };
  }

  return {
    context: {
      supabase: auth.supabase,
      user: auth.user,
      recruiterProfile,
      company,
    },
    errorResponse: null,
  };
}

export async function getStudentOnlyApiContext(): Promise<
  | {
      context: { supabase: SupabaseClient<Database>; user: User };
      errorResponse: null;
    }
  | { context: null; errorResponse: NextResponse }
> {
  const auth = await getAuthenticatedApiContext();
  if (!auth) {
    return { context: null, errorResponse: apiError("Unauthorized", 401) };
  }

  const role = await resolveUserRole(auth.supabase, auth.user);
  if (role !== "student") {
    return {
      context: null,
      errorResponse: apiError("Forbidden: student access required.", 403),
    };
  }

  return { context: auth, errorResponse: null };
}
