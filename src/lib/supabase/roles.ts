import type { SupabaseClient, User } from "@supabase/supabase-js";
import type {
  AppRole,
  CompanyRow,
  Database,
  RecruiterProfileRow,
} from "@/types/database";

export interface RecruiterOnboardingMetadata {
  recruiter_name: string;
  designation: string;
  official_email?: string;
  company_name: string;
  industry: string;
  company_website?: string | null;
  company_description?: string | null;
}

export interface RecruiterContextRecords {
  recruiterProfile: RecruiterProfileRow | null;
  company: CompanyRow | null;
}

/**
 * Resolves the authoritative application role (`student` | `recruiter` | `admin`)
 * for an authenticated user without relying blindly on client cookies.
 */
export async function resolveUserRole(
  supabase: SupabaseClient<Database>,
  user: User
): Promise<AppRole> {
  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRow?.role) {
    return roleRow.role;
  }

  const { data: recruiterRow } = await supabase
    .from("recruiter_profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (recruiterRow) {
    await supabase
      .from("user_roles")
      .upsert({ user_id: user.id, role: "recruiter" }, { onConflict: "user_id" });
    return "recruiter";
  }

  const { data: studentRow } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (studentRow) {
    await supabase
      .from("user_roles")
      .upsert({ user_id: user.id, role: "student" }, { onConflict: "user_id" });
    return "student";
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const desiredRole: AppRole =
    meta.role === "recruiter" ? "recruiter" : "student";

  await supabase
    .from("user_roles")
    .upsert({ user_id: user.id, role: desiredRole }, { onConflict: "user_id" });

  return desiredRole;
}

export async function fetchRecruiterContextRecords(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<RecruiterContextRecords> {
  const { data: recruiterProfile, error: profileError } = await supabase
    .from("recruiter_profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    throw new Error(profileError.message);
  }

  if (!recruiterProfile) {
    return { recruiterProfile: null, company: null };
  }

  const { data: company, error: companyError } = await supabase
    .from("companies")
    .select("*")
    .eq("id", recruiterProfile.company_id)
    .maybeSingle();

  if (companyError) {
    throw new Error(companyError.message);
  }

  return {
    recruiterProfile,
    company: company ?? null,
  };
}

/**
 * Ensures a recruiter user has `user_roles = recruiter`, and if company/recruiter
 * onboarding details are provided (or present in signup metadata), initializes
 * `companies` (starting as Pending) and `recruiter_profiles` under RLS.
 */
export async function ensureRecruiterOnboarding(
  supabase: SupabaseClient<Database>,
  user: User,
  overrides?: RecruiterOnboardingMetadata
): Promise<RecruiterContextRecords> {
  const role = await resolveUserRole(supabase, user);
  if (role !== "recruiter") {
    throw new Error("Account is registered with a non-recruiter role.");
  }

  const existing = await fetchRecruiterContextRecords(supabase, user.id);
  if (existing.recruiterProfile && existing.company) {
    return existing;
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const recruiterName =
    overrides?.recruiter_name ??
    (typeof meta.recruiter_name === "string" ? meta.recruiter_name : undefined);
  const designation =
    overrides?.designation ??
    (typeof meta.designation === "string" ? meta.designation : undefined);
  const companyName =
    overrides?.company_name ??
    (typeof meta.company_name === "string" ? meta.company_name : undefined);
  const industry =
    overrides?.industry ??
    (typeof meta.industry === "string" ? meta.industry : undefined);
  const website =
    overrides?.company_website !== undefined
      ? overrides.company_website
      : typeof meta.company_website === "string" && meta.company_website.trim() !== ""
        ? meta.company_website.trim()
        : null;
  const description =
    overrides?.company_description !== undefined
      ? overrides.company_description
      : typeof meta.company_description === "string" &&
          meta.company_description.trim() !== ""
        ? meta.company_description.trim()
        : null;

  if (
    !recruiterName?.trim() ||
    !designation?.trim() ||
    !companyName?.trim() ||
    !industry?.trim()
  ) {
    return { recruiterProfile: null, company: null };
  }

  // Create pending company if not yet created by this recruiter.
  const { data: existingCompany } = await supabase
    .from("companies")
    .select("*")
    .eq("created_by", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let company = existingCompany;
  if (!company) {
    const { data: insertedCompany, error: companyError } = await supabase
      .from("companies")
      .insert({
        name: companyName.trim(),
        industry: industry.trim(),
        website,
        description,
        verification_status: "Pending",
        created_by: user.id,
      })
      .select("*")
      .single();

    if (companyError || !insertedCompany) {
      throw new Error(companyError?.message ?? "Failed to create company profile.");
    }
    company = insertedCompany;
  }

  const officialEmail =
    overrides?.official_email?.trim() ||
    user.email?.trim() ||
    "";

  const { data: recruiterProfile, error: profileError } = await supabase
    .from("recruiter_profiles")
    .upsert(
      {
        id: user.id,
        company_id: company.id,
        recruiter_name: recruiterName.trim(),
        designation: designation.trim(),
        official_email: officialEmail,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (profileError || !recruiterProfile) {
    throw new Error(
      profileError?.message ?? "Failed to create recruiter profile."
    );
  }

  return { recruiterProfile, company };
}
