import "server-only";

import {
  createHash,
  pbkdf2Sync,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { getDb } from "@/db/client";
import { sessions, users } from "@/db/schema";
import type { SessionUser, UserRole } from "@/types/user";

const HASH_ITERATIONS = 310_000;
const HASH_BYTES = 32;

export function createPasswordHash(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = pbkdf2Sync(password, salt, HASH_ITERATIONS, HASH_BYTES, "sha256");
  return `${HASH_ITERATIONS}:${salt}:${hash.toString("hex")}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [iterations, salt, expectedHex] = storedHash.split(":");
  const iterationCount = Number(iterations);
  if (
    !Number.isSafeInteger(iterationCount) ||
    iterationCount < 1 ||
    !salt ||
    !expectedHex ||
    !/^[\da-f]+$/i.test(expectedHex)
  ) {
    return false;
  }

  const expected = Buffer.from(expectedHex, "hex");
  const actual = pbkdf2Sync(password, salt, iterationCount, expected.length, "sha256");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function createSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function getSessionUser(token: string): Promise<SessionUser | null> {
  const [user] = await getDb()
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      team: users.team,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.token, hashSessionToken(token)),
        gt(sessions.expiresAt, new Date()),
        eq(users.status, "active")
      )
    )
    .limit(1);

  if (!user || !user.role) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role.replace("_", "-") as UserRole,
    team: user.team ?? "",
  };
}
