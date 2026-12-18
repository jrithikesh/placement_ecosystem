import type { ReactNode } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ensureStudentProfile } from "@/lib/supabase/profile";
import { StudentShell } from "@/components/layout/student-shell";

export const instant = false;

export default async function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  let profile = null;
  try {
    profile = await ensureStudentProfile(supabase, user);
  } catch {
    profile = null;
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    profile?.full_name ??
    (typeof meta.full_name === "string" && meta.full_name.trim() !== ""
      ? meta.full_name.trim()
      : user.email?.split("@")[0] ?? "Student");

  const department =
    profile?.department ??
    (typeof meta.department === "string" && meta.department.trim() !== ""
      ? meta.department.trim()
      : null);

  const graduationYear =
    profile?.graduation_year ??
    (typeof meta.graduation_year === "number" ? meta.graduation_year : null);

  return (
    <StudentShell
      student={{
        fullName,
        email: profile?.email ?? user.email ?? "",
        department,
        graduationYear,
      }}
    >
      {children}
    </StudentShell>
  );
}
