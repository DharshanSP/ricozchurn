/**
 * Central API client.
 *
 * When `NEXT_PUBLIC_API_URL` is configured the service layer can call a real
 * backend. Until then services resolve against the demo dataset in
 * `src/mock-data` and mutations are kept in an in-memory store.
 */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

export const isLiveApiEnabled = API_BASE_URL.length > 0;

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status = 500, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export async function simulateLatency(ms = 280): Promise<void> {
  if (isLiveApiEnabled) return;
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  if (!isLiveApiEnabled) {
    throw new ApiError(
      "No backend is configured for this environment. Connect NEXT_PUBLIC_API_URL to enable live requests.",
      0
    );
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    let details: unknown;
    try {
      details = await response.json();
    } catch {
      details = undefined;
    }
    throw new ApiError(
      `Request failed with status ${response.status}`,
      response.status,
      details
    );
  }

  return (await response.json()) as T;
}
