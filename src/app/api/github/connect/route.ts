import { NextResponse, type NextRequest } from "next/server";
import { apiError } from "@/lib/api/response";
import { getStudentOnlyApiContext } from "@/lib/api/recruiter-auth";
import {
  GitHubConfigError,
  signGitHubOAuthState,
} from "@/lib/github/crypto";
import {
  buildGitHubAuthorizeUrl,
  getGitHubOAuthConfig,
} from "@/lib/github/oauth";

export const GITHUB_STATE_COOKIE_NAME = "infinix_github_oauth_state";

export async function GET(request: NextRequest) {
  const auth = await getStudentOnlyApiContext();
  if (auth.errorResponse) return auth.errorResponse;

  const acceptsHtml = (request.headers.get("accept") ?? "").includes(
    "text/html"
  );

  try {
    const config = getGitHubOAuthConfig(request.nextUrl.origin);
    const { state, signedCookie } = signGitHubOAuthState(auth.context.user.id);
    const authorizeUrl = buildGitHubAuthorizeUrl(config, state);

    const response = NextResponse.redirect(authorizeUrl);
    response.cookies.set(GITHUB_STATE_COOKIE_NAME, signedCookie, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/github",
      maxAge: 600,
    });
    return response;
  } catch (err) {
    const message =
      err instanceof GitHubConfigError
        ? err.message
        : "GitHub OAuth configuration is incomplete.";

    if (acceptsHtml) {
      const redirectUrl = new URL("/student/dsa", request.nextUrl.origin);
      redirectUrl.searchParams.set("github_error", message);
      return NextResponse.redirect(redirectUrl);
    }

    return apiError(message, 503);
  }
}
