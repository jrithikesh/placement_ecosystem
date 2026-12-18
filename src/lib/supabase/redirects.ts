const SAFE_STUDENT_PATH_REGEX = /^\/student\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/i;
const SAFE_RECRUITER_PATH_REGEX = /^\/recruiter\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/i;

/**
 * Restricts post-authentication redirects strictly to internal `/student/...` paths
 * to prevent open-redirect or protocol-relative (`//`) attacks.
 */
export function resolveSafeStudentRedirect(nextParam?: string | null): string {
  if (!nextParam) {
    return "/student/dashboard";
  }
  const trimmed = nextParam.trim();
  if (SAFE_STUDENT_PATH_REGEX.test(trimmed)) {
    return trimmed;
  }
  return "/student/dashboard";
}

/**
 * Restricts recruiter post-authentication redirects strictly to internal `/recruiter/...` paths
 * (excluding `/recruiter/login` and `/recruiter/register`).
 */
export function resolveSafeRecruiterRedirect(nextParam?: string | null): string {
  if (!nextParam) {
    return "/recruiter/dashboard";
  }
  const trimmed = nextParam.trim();
  if (
    SAFE_RECRUITER_PATH_REGEX.test(trimmed) &&
    trimmed !== "/recruiter/login" &&
    trimmed !== "/recruiter/register"
  ) {
    return trimmed;
  }
  return "/recruiter/dashboard";
}
