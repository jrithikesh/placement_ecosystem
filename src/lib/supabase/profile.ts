import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database, ProfileRow } from "@/types/database";
import { resolveUserRole } from "./roles";

interface ProfileMetadataInput {
  full_name?: string;
  department?: string | null;
  graduation_year?: number | null;
  cgpa?: number | null;
}

function parseOptionalInt(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number.parseInt(value, 10);
    return Number.isInteger(parsed) ? parsed : null;
  }
  return null;
}

function parseOptionalCgpa(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value >= 0 && value <= 10 ? Number(value.toFixed(2)) : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 && parsed <= 10
      ? Number(parsed.toFixed(2))
      : null;
  }
  return null;
}

/**
 * Ensures an authenticated student has a corresponding row in `public.profiles`.
 * Runs strictly under the user's own authenticated RLS context (`auth.uid() = id`)
 * and refuses to create student rows for recruiter accounts.
 */
export async function ensureStudentProfile(
  supabase: SupabaseClient<Database>,
  user: User,
  overrides?: ProfileMetadataInput
): Promise<ProfileRow | null> {
  const role = await resolveUserRole(supabase, user);
  if (role === "recruiter") {
    return null;
  }

  const { data: existing, error: selectError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (selectError) {
    throw new Error(selectError.message);
  }

  if (existing) {
    return existing;
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const rawName =
    overrides?.full_name ??
    (typeof meta.full_name === "string" ? meta.full_name : undefined) ??
    user.email?.split("@")[0] ??
    "Student";
  const department =
    overrides?.department ??
    (typeof meta.department === "string" && meta.department.trim() !== ""
      ? meta.department.trim()
      : null);
  const graduationYear =
    overrides?.graduation_year ?? parseOptionalInt(meta.graduation_year);
  const cgpa = overrides?.cgpa ?? parseOptionalCgpa(meta.cgpa);

  const { data: created, error: upsertError } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        full_name: rawName.trim() || "Student",
        email: user.email ?? "",
        department,
        graduation_year: graduationYear,
        cgpa,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (upsertError) {
    throw new Error(upsertError.message);
  }

  return created;
}
