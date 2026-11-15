import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import {
  createSessionToken,
  getSessionUser,
  hashSessionToken,
  verifyPassword,
} from "@/db/auth";
import { getDb } from "@/db/client";
import { sessions, users } from "@/db/schema";

const SESSION_COOKIE = "churnguard_session";
const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return Response.json({ user: null });

  const user = await getSessionUser(token);
  if (!user) {
    cookieStore.delete(SESSION_COOKIE);
  }
  return Response.json({ user });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!isRecord(body)) {
    return Response.json({ error: "Request body must be an object." }, { status: 400 });
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const remember = body.remember === true;
  if (!email || !email.includes("@") || password.length < 8 || password.length > 1024) {
    return Response.json({ error: "Enter a valid email address and password." }, { status: 400 });
  }

  const [user] = await getDb()
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (
    !user ||
    user.status !== "active" ||
    !user.passwordHash ||
    !verifyPassword(password, user.passwordHash)
  ) {
    return Response.json({ error: "Invalid email or password." }, { status: 401 });
  }

  const token = createSessionToken();
  const expiresAt = new Date(Date.now() + (remember ? 30 : 12) * 24 * 60 * 60 * 1000);
  await getDb().insert(sessions).values({
    userId: user.id,
    token: hashSessionToken(token),
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    ...SESSION_COOKIE_OPTIONS,
    expires: expiresAt,
    ...(remember ? { maxAge: 30 * 24 * 60 * 60 } : {}),
  });

  return Response.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role?.replace("_", "-"),
      team: user.team ?? "",
    },
  });
}

export async function DELETE() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await getDb()
      .delete(sessions)
      .where(eq(sessions.token, hashSessionToken(token)));
  }
  cookieStore.delete(SESSION_COOKIE);
  return new Response(null, { status: 204 });
}
