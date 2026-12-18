import { GitHubConfigError } from "./crypto";

export interface GitHubOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export function getGitHubOAuthConfig(requestOrigin?: string): GitHubOAuthConfig {
  const clientId =
    process.env.GITHUB_APP_CLIENT_ID?.trim() ||
    process.env.GITHUB_CLIENT_ID?.trim();
  const clientSecret =
    process.env.GITHUB_APP_CLIENT_SECRET?.trim() ||
    process.env.GITHUB_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    throw new GitHubConfigError(
      "GitHub App OAuth credentials (GITHUB_APP_CLIENT_ID and GITHUB_APP_CLIENT_SECRET) are not configured on the server."
    );
  }

  const configuredRedirect = process.env.GITHUB_APP_REDIRECT_URI?.trim();
  const redirectUri =
    configuredRedirect ||
    (requestOrigin
      ? `${requestOrigin.replace(/\/+$/, "")}/api/github/callback`
      : "");

  if (!redirectUri) {
    throw new GitHubConfigError("GITHUB_APP_REDIRECT_URI could not be resolved.");
  }

  return { clientId, clientSecret, redirectUri };
}

export function isGitHubOAuthConfigured(): boolean {
  return Boolean(
    (process.env.GITHUB_APP_CLIENT_ID?.trim() ||
      process.env.GITHUB_CLIENT_ID?.trim()) &&
      (process.env.GITHUB_APP_CLIENT_SECRET?.trim() ||
        process.env.GITHUB_CLIENT_SECRET?.trim()) &&
      process.env.GITHUB_TOKEN_ENCRYPTION_KEY?.trim()
  );
}

export function buildGitHubAuthorizeUrl(
  config: GitHubOAuthConfig,
  state: string
): string {
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("state", state);
  // GitHub Apps enforce repository metadata/contents permissions configured on the App itself.
  // If using an OAuth App fallback instead, allow minimal explicit read scope opt-in via env.
  const scope = process.env.GITHUB_OAUTH_SCOPE?.trim();
  if (scope) {
    url.searchParams.set("scope", scope);
  }
  return url.toString();
}

export interface GitHubTokenExchangeResult {
  accessToken: string;
  tokenExpiresAt: string | null;
}

export async function exchangeCodeForGitHubToken(
  config: GitHubOAuthConfig,
  code: string
): Promise<GitHubTokenExchangeResult> {
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      redirect_uri: config.redirectUri,
    }),
  });

  if (!response.ok) {
    throw new Error(`GitHub token exchange failed (${response.status}).`);
  }

  const payload = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };

  if (payload.error || !payload.access_token) {
    throw new Error(
      payload.error_description ||
        payload.error ||
        "GitHub did not return an access token."
    );
  }

  const tokenExpiresAt =
    typeof payload.expires_in === "number" && payload.expires_in > 0
      ? new Date(Date.now() + payload.expires_in * 1000).toISOString()
      : null;

  return {
    accessToken: payload.access_token,
    tokenExpiresAt,
  };
}
