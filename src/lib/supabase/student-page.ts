import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { resolveUserRole } from "@/lib/supabase/roles";

export async function requireAuthenticatedStudent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const role = await resolveUserRole(supabase, user);
  if (role === "recruiter") {
    redirect("/recruiter/dashboard");
  }

  return { supabase, user };
}
