import type { AppUser, UserRole, UserStatus } from "@/types/user";
import { demoDb, nextId } from "@/mock-data/store";
import { daysAgo } from "@/mock-data/seed";
import { matchesSearch } from "@/lib/query";
import { ApiError, simulateLatency } from "./client";

export interface UserQuery {
  search?: string;
  role?: UserRole | "all";
  status?: UserStatus | "all";
}

export async function getUsers(query: UserQuery = {}): Promise<AppUser[]> {
  await simulateLatency();

  let rows = [...demoDb.users];

  if (query.role && query.role !== "all") {
    rows = rows.filter((row) => row.role === query.role);
  }
  if (query.status && query.status !== "all") {
    rows = rows.filter((row) => row.status === query.status);
  }
  rows = rows.filter((row) =>
    matchesSearch(query.search, [row.name, row.email, row.team])
  );

  return rows;
}

export interface CreateUserInput {
  name: string;
  email: string;
  role: UserRole;
  team: string;
  phone: string;
  sendInvite: boolean;
}

export async function createUser(input: CreateUserInput): Promise<AppUser> {
  await simulateLatency(400);
  if (demoDb.users.some((user) => user.email.toLowerCase() === input.email.toLowerCase())) {
    throw new ApiError("A user with this email already exists.", 409);
  }
  const user: AppUser = {
    id: nextId("USR", "user"),
    name: input.name,
    email: input.email,
    role: input.role,
    status: input.sendInvite ? "invited" : "active",
    team: input.team,
    phone: input.phone,
    mfaEnabled: false,
    lastActiveAt: daysAgo(0),
    createdAt: daysAgo(0),
  };
  demoDb.users = [user, ...demoDb.users];
  return user;
}

export async function updateUser(
  id: string,
  patch: Partial<Pick<AppUser, "role" | "status" | "team" | "name">>
): Promise<AppUser> {
  await simulateLatency(300);
  const index = demoDb.users.findIndex((user) => user.id === id);
  if (index === -1) {
    throw new ApiError(`User ${id} was not found.`, 404);
  }
  const updated = { ...demoDb.users[index], ...patch };
  demoDb.users = demoDb.users.map((user, i) => (i === index ? updated : user));
  return updated;
}

export async function toggleUserStatus(id: string): Promise<AppUser> {
  const user = demoDb.users.find((item) => item.id === id);
  if (!user) {
    throw new ApiError(`User ${id} was not found.`, 404);
  }
  return updateUser(id, {
    status: user.status === "active" ? "inactive" : "active",
  });
}
