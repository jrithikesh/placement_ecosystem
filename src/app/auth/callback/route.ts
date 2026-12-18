import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { ensureStudentProfile } from "@/lib/supabase/profile";
import {
  resolveSafeRecruiterRedirect,
  resolveSafeStudentRedirect,
} from "@/lib/supabase/redirects";
import {
  ensureRecruiterOnboarding,
  resolveUserRole,
} from "@/lib/supabase/roles";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const rawNext = searchParams.get("next");

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(error.message)}`
      );
    }
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (error) {
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(error.message)}`
      );
    }
  } else {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Invalid authentication callback.")}`
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const role = await resolveUserRole(supabase, user);
    if (role === "recruiter") {
      try {
        await ensureRecruiterOnboarding(supabase, user);
      } catch {
        return NextResponse.redirect(
          `${origin}/recruiter/login?error=${encodeURIComponent("Account confirmed, but company onboarding needs completion. Please sign in again.")}`
        );
      }
      const nextPath = resolveSafeRecruiterRedirect(rawNext);
      return NextResponse.redirect(`${origin}${nextPath}`);
    }

    try {
      await ensureStudentProfile(supabase, user);
    } catch {
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent("Account confirmed, but profile initialization failed. Please sign in again.")}`
      );
    }
    const nextPath = resolveSafeStudentRedirect(rawNext);
    return NextResponse.redirect(`${origin}${nextPath}`);
  }

  return NextResponse.redirect(
    `${origin}${resolveSafeStudentRedirect(rawNext)}`
  );
}
