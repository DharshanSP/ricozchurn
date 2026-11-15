import type { SessionUser, UserRole } from "@/types/user";
import { DEMO_CURRENT_USER } from "@/mock-data/users";
import { roleHasPermission } from "@/constants/roles";
import type { Permission } from "@/types/user";

/**
 * Demo-only authentication service.
 *
 * This intentionally does not behave like a production auth provider: there is
 * no credential store, token exchange or server-side session. It exists so the
 * login UI and role-based visibility can be demonstrated. Replace with a real
 * identity provider before deployment.
 */
const STORAGE_KEY = "churnguard.demo.session";

export interface SignInInput {
  email: string;
  password: string;
  role: UserRole;
  remember: boolean;
}

function displayNameFromEmail(email: string): string {
  const localPart = email.split("@")[0] ?? "demo.user";
  return localPart
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export async function signIn(input: SignInInput): Promise<SessionUser> {
  await new Promise((resolve) => setTimeout(resolve, 700));

  const email = input.email.trim().toLowerCase();
  if (!email.includes("@")) {
    throw new Error("Enter a valid email address.");
  }
  if (input.password.length < 8) {
    throw new Error("Password must be at least 8 characters.");
  }
  if (input.password.toLowerCase().includes("wrong") || email.startsWith("invalid")) {
    throw new Error("Invalid email or password. (Demo: use any password with 8+ characters.)");
  }

  const isPrimaryDemo = input.role === "super-admin";
  const user: SessionUser = {
    id: isPrimaryDemo ? DEMO_CURRENT_USER.id : `DEMO-${input.role}`,
    name: isPrimaryDemo ? DEMO_CURRENT_USER.name : displayNameFromEmail(email),
    email,
    role: input.role,
    team: isPrimaryDemo ? DEMO_CURRENT_USER.team : "Customer Success — EMEA",
  };

  saveSession(user, input.remember);
  return user;
}

export function saveSession(user: SessionUser, remember: boolean): void {
  if (typeof window === "undefined") return;
  const storage = remember ? window.localStorage : window.sessionStorage;
  storage.setItem(STORAGE_KEY, JSON.stringify(user));
}

export function loadSession(): SessionUser | null {
  if (typeof window === "undefined") return null;
  const raw =
    window.localStorage.getItem(STORAGE_KEY) ??
    window.sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
  window.sessionStorage.removeItem(STORAGE_KEY);
}

export function userCan(user: SessionUser, permission: Permission): boolean {
  return roleHasPermission(user.role, permission);
}
