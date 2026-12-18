export class GitHubApiError extends Error {
  status: number;
  code: "UNAUTHORIZED" | "RATE_LIMITED" | "NOT_FOUND" | "UPSTREAM_ERROR";

  constructor(
    message: string,
    status: number,
    code: GitHubApiError["code"]
  ) {
    super(message);
    this.name = "GitHubApiError";
    this.status = status;
    this.code = code;
  }
}

export interface GitHubUserProfile {
  id: number;
  login: string;
  html_url: string;
  avatar_url: string | null;
  name: string | null;
}

export interface GitHubRepositorySummary {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  private: boolean;
  default_branch: string;
  description: string | null;
  updated_at: string;
  owner_login: string;
}

export interface GitHubTreeEntry {
  path: string;
  mode: string;
  type: "blob" | "tree" | "commit";
  sha: string;
  size?: number;
}

const GITHUB_API_BASE = "https://api.github.com";

async function githubFetch<T>(
  path: string,
  accessToken: string,
  options?: { rawAccept?: boolean }
): Promise<{ data: T; headers: Headers }> {
  const url = path.startsWith("https://") ? path : `${GITHUB_API_BASE}${path}`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: options?.rawAccept
        ? "application/vnd.github.raw+json"
        : "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "INFINIX26-Placement-Intelligence",
    },
    cache: "no-store",
  });

  if (response.status === 401) {
    throw new GitHubApiError(
      "GitHub authorization expired or was revoked. Please reconnect GitHub.",
      401,
      "UNAUTHORIZED"
    );
  }

  const remaining = response.headers.get("x-ratelimit-remaining");
  if (
    response.status === 429 ||
    (response.status === 403 && remaining === "0")
  ) {
    const resetHeader = response.headers.get("x-ratelimit-reset");
    const resetTime = resetHeader
      ? new Date(Number(resetHeader) * 1000).toLocaleTimeString()
      : "shortly";
    throw new GitHubApiError(
      `GitHub API rate limit reached. Try syncing again after ${resetTime}.`,
      429,
      "RATE_LIMITED"
    );
  }

  if (response.status === 404) {
    throw new GitHubApiError(
      "The selected GitHub repository or resource is unavailable or permission was removed.",
      404,
      "NOT_FOUND"
    );
  }

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    throw new GitHubApiError(
      `GitHub API request failed (${response.status})${bodyText ? `: ${bodyText.slice(0, 160)}` : "."}`,
      response.status,
      "UPSTREAM_ERROR"
    );
  }

  const data = options?.rawAccept
    ? ((await response.text()) as unknown as T)
    : ((await response.json()) as T);

  return { data, headers: response.headers };
}

export async function fetchAuthenticatedGitHubUser(
  accessToken: string
): Promise<GitHubUserProfile> {
  const { data } = await githubFetch<GitHubUserProfile>("/user", accessToken);
  return {
    id: data.id,
    login: data.login,
    html_url: data.html_url,
    avatar_url: data.avatar_url ?? null,
    name: data.name ?? null,
  };
}

export async function fetchAccessibleRepositories(
  accessToken: string,
  maxPages = 5
): Promise<GitHubRepositorySummary[]> {
  const repos: GitHubRepositorySummary[] = [];

  for (let page = 1; page <= maxPages; page += 1) {
    const { data, headers } = await githubFetch<
      Array<{
        id: number;
        name: string;
        full_name: string;
        html_url: string;
        private: boolean;
        default_branch: string;
        description: string | null;
        updated_at: string;
        owner: { login: string };
      }>
    >(
      `/user/repos?per_page=100&page=${page}&sort=updated&affiliation=owner,collaborator,organization_member`,
      accessToken
    );

    for (const r of data) {
      repos.push({
        id: r.id,
        name: r.name,
        full_name: r.full_name,
        html_url: r.html_url,
        private: Boolean(r.private),
        default_branch: r.default_branch || "main",
        description: r.description ?? null,
        updated_at: r.updated_at,
        owner_login: r.owner?.login ?? r.full_name.split("/")[0] ?? "",
      });
    }

    const linkHeader = headers.get("link") ?? "";
    if (!linkHeader.includes('rel="next"') || data.length < 100) {
      break;
    }
  }

  return repos;
}

export async function fetchGitHubRepositoryByFullName(
  accessToken: string,
  fullName: string
): Promise<GitHubRepositorySummary> {
  const { data } = await githubFetch<{
    id: number;
    name: string;
    full_name: string;
    html_url: string;
    private: boolean;
    default_branch: string;
    description: string | null;
    updated_at: string;
    owner: { login: string };
  }>(`/repos/${fullName}`, accessToken);

  return {
    id: data.id,
    name: data.name,
    full_name: data.full_name,
    html_url: data.html_url,
    private: Boolean(data.private),
    default_branch: data.default_branch || "main",
    description: data.description ?? null,
    updated_at: data.updated_at,
    owner_login: data.owner?.login ?? fullName.split("/")[0] ?? "",
  };
}

export async function fetchRepositoryTree(
  accessToken: string,
  fullName: string,
  branch: string
): Promise<{
  entries: GitHubTreeEntry[];
  truncated: boolean;
  headCommitSha: string | null;
}> {
  // Fetch latest commit SHA on branch first
  let headCommitSha: string | null = null;
  try {
    const { data: branchInfo } = await githubFetch<{
      commit?: { sha?: string };
    }>(`/repos/${fullName}/branches/${encodeURIComponent(branch)}`, accessToken);
    headCommitSha = branchInfo.commit?.sha ?? null;
  } catch {
    headCommitSha = null;
  }

  const treeRef = encodeURIComponent(headCommitSha ?? branch);
  try {
    const { data } = await githubFetch<{
      tree: GitHubTreeEntry[];
      truncated?: boolean;
    }>(`/repos/${fullName}/git/trees/${treeRef}?recursive=1`, accessToken);

    return {
      entries: data.tree ?? [],
      truncated: Boolean(data.truncated),
      headCommitSha,
    };
  } catch (err) {
    // Handle empty repositories cleanly (GitHub returns 409 Conflict for empty repo git trees)
    if (err instanceof GitHubApiError && err.status === 409) {
      return { entries: [], truncated: false, headCommitSha: null };
    }
    throw err;
  }
}

export async function fetchGitHubFileText(
  accessToken: string,
  fullName: string,
  filePath: string,
  ref: string
): Promise<string | null> {
  const encodedPath = filePath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  try {
    const { data } = await githubFetch<string>(
      `/repos/${fullName}/contents/${encodedPath}?ref=${encodeURIComponent(ref)}`,
      accessToken,
      { rawAccept: true }
    );
    return typeof data === "string" ? data : null;
  } catch {
    return null;
  }
}

export async function fetchLatestFileCommitInfo(
  accessToken: string,
  fullName: string,
  filePath: string,
  branch: string
): Promise<{ sha: string; committedDate: string | null } | null> {
  try {
    const { data } = await githubFetch<
      Array<{
        sha: string;
        commit?: {
          committer?: { date?: string };
          author?: { date?: string };
        };
      }>
    >(
      `/repos/${fullName}/commits?path=${encodeURIComponent(filePath)}&sha=${encodeURIComponent(branch)}&per_page=1`,
      accessToken
    );

    const latest = data[0];
    if (!latest) return null;

    const rawDate =
      latest.commit?.committer?.date ?? latest.commit?.author?.date ?? null;
    const isoDate =
      rawDate && /^\d{4}-\d{2}-\d{2}/.test(rawDate)
        ? rawDate.slice(0, 10)
        : null;

    return {
      sha: latest.sha,
      committedDate: isoDate,
    };
  } catch {
    return null;
  }
}
