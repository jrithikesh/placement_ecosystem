import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolveUserRole } from "@/lib/supabase/roles";
import {
  encryptGitHubToken,
  verifyGitHubOAuthState,
} from "@/lib/github/crypto";
import {
  exchangeCodeForGitHubToken,
  getGitHubOAuthConfig,
} from "@/lib/github/oauth";
import { fetchAuthenticatedGitHubUser } from "@/lib/github/client";
import { GITHUB_STATE_COOKIE_NAME } from "../connect/route";

function redirectToDsaWithStatus(
  origin: string,
  params: Record<string, string>
) {
  const url = new URL("/student/dsa", origin);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  const res = NextResponse.redirect(url);
  res.cookies.delete({
    name: GITHUB_STATE_COOKIE_NAME,
    path: "/api/github",
  });
  return res;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const oauthError = searchParams.get("error");
  if (oauthError) {
    return redirectToDsaWithStatus(origin, {
      github_error:
        searchParams.get("error_description") ??
        "GitHub authorization was cancelled.",
    });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("next", "/student/dsa");
    return NextResponse.redirect(loginUrl);
  }

  const role = await resolveUserRole(supabase, user);
  if (role !== "student") {
    return NextResponse.redirect(new URL("/recruiter/dashboard", origin));
  }

  const stateParam = searchParams.get("state");
  const code = searchParams.get("code");
  const signedCookie = request.cookies.get(GITHUB_STATE_COOKIE_NAME)?.value;

  const validState = verifyGitHubOAuthState({
    stateParam,
    signedCookie,
    expectedUserId: user.id,
  });

  if (!validState || !code) {
    return redirectToDsaWithStatus(origin, {
      github_error:
        "GitHub OAuth state verification failed or session expired. Please try connecting again.",
    });
  }

  try {
    const config = getGitHubOAuthConfig(origin);
    const tokenRes = await exchangeCodeForGitHubToken(config, code);
    const githubUser = await fetchAuthenticatedGitHubUser(tokenRes.accessToken);
    const encryptedToken = encryptGitHubToken(tokenRes.accessToken);

    const { error: upsertErr } = await supabase
      .from("github_connections")
      .upsert(
        {
          student_id: user.id,
          github_user_id: githubUser.id,
          github_username: githubUser.login,
          github_profile_url: githubUser.html_url,
          avatar_url: githubUser.avatar_url,
          access_token_encrypted: encryptedToken,
          token_expires_at: tokenRes.tokenExpiresAt,
          connected_at: new Date().toISOString(),
          sync_status: "connected",
          sync_error: null,
        },
        { onConflict: "student_id" }
      );

    if (upsertErr) {
      return redirectToDsaWithStatus(origin, {
        github_error: upsertErr.message,
      });
    }

    // Save authenticated student's public GitHub profile URL onto existing profile row
    await supabase
      .from("profiles")
      .update({ github_url: githubUser.html_url })
      .eq("id", user.id);

    return redirectToDsaWithStatus(origin, {
      github_connected: "1",
    });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to complete GitHub connection.";
    return redirectToDsaWithStatus(origin, {
      github_error: message,
    });
  }
}
