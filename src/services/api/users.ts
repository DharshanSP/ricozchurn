import type { AppUser, UserRole, UserStatus } from "@/types/user";
import { apiRequest } from "./client";

export interface UserQuery {
  search?: string;
  role?: UserRole | "all";
  status?: UserStatus | "all";
}

export interface CreateUserInput {
  name: string;
  email: string;
  role: UserRole;
  team: string;
  phone: string;
  sendInvite: boolean;
}

export type CreatedUser = AppUser & { initialPassword?: string };

export function getUsers(query: UserQuery = {}): Promise<AppUser[]> {
  return apiRequest("users.list", query);
}

export function createUser(input: CreateUserInput): Promise<CreatedUser> {
  return apiRequest("users.create", input);
}

export function updateUser(
  id: string,
  patch: Partial<Pick<AppUser, "role" | "status" | "team" | "name">>
): Promise<AppUser> {
  return apiRequest("users.update", { id, patch });
}

export function toggleUserStatus(id: string): Promise<AppUser> {
  return apiRequest("users.toggle-status", { id });
}
