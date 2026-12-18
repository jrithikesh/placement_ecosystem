export interface ApiEnvelope<T> {
  data: T | null;
  error: string | null;
}

export async function apiRequest<T>(
  url: string,
  init?: RequestInit
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await response.json().catch(() => ({
    data: null,
    error: "Unexpected server response",
  }))) as ApiEnvelope<T>;

  if (!response.ok || payload.error !== null || payload.data === null) {
    throw new Error(payload.error ?? `Request failed (${response.status})`);
  }

  return payload.data;
}

export async function apiFetch<T>(
  url: string,
  init?: RequestInit
): Promise<ApiEnvelope<T>> {
  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });

    const payload = (await response.json().catch(() => ({
      data: null,
      error: "Unexpected server response",
    }))) as ApiEnvelope<T>;

    if (!response.ok || payload.error !== null) {
      return {
        data: null,
        error: payload.error ?? `Request failed (${response.status})`,
      };
    }

    return { data: payload.data, error: null };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : "Network request failed",
    };
  }
}
