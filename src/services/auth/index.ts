import type { Permission, SessionUser } from "@/types/user";
import { roleHasPermission } from "@/constants/roles";

export interface SignInInput {
  email: string;
  password: string;
  remember: boolean;
}

async function authRequest<T>(
  method: "GET" | "POST" | "DELETE",
  input?: SignInInput
): Promise<T> {
  const response = await fetch("/api/auth", {
    method,
    credentials: "same-origin",
    ...(input
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        }
      : {}),
  });

  if (response.status === 204) return undefined as T;

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The authentication server returned an invalid response.");
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "Authentication request failed.";
    throw new Error(message);
  }

  return payload as T;
}

export async function signIn(input: SignInInput): Promise<SessionUser> {
  const result = await authRequest<{ user: SessionUser }>("POST", input);
  return result.user;
}

export async function getCurrentSession(): Promise<SessionUser | null> {
  const result = await authRequest<{ user: SessionUser | null }>("GET");
  return result.user;
}

export function signOut(): Promise<void> {
  return authRequest<void>("DELETE");
}

export function userCan(user: SessionUser, permission: Permission): boolean {
  return roleHasPermission(user.role, permission);
}
