import crypto from "crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import pool from "./db";
import type { Role } from "./types";

const COOKIE = "session";
const SESSION_DAYS = 7;

export interface CurrentUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
  mustChangePassword: boolean;
}

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

/** Where each role lands after signing in. */
export const homeFor = (role: Role): string => (role === "candidate" ? "/my-resumes" : "/candidates");

export async function createSession(userId: number, mustChangePassword: boolean) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await pool.query('DELETE FROM "Sessions" WHERE "ExpiresAt" < now()');
  await pool.query(
    `INSERT INTO "Sessions" ("TokenHash", "UserId", "MustChangePassword", "ExpiresAt")
     VALUES ($1, $2, $3, $4)`,
    [hashToken(token), userId, mustChangePassword, expires]
  );

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) {
    await pool.query('DELETE FROM "Sessions" WHERE "TokenHash" = $1', [hashToken(token)]);
  }
  store.delete(COOKIE);
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;

  const { rows } = await pool.query(
    `SELECT u."Id" AS id, u."FirstName" AS "firstName", u."LastName" AS "lastName",
            u."Email" AS email, u."Role" AS role,
            s."MustChangePassword" AS "mustChangePassword"
     FROM "Sessions" s
     JOIN "Users" u ON u."Id" = s."UserId"
     WHERE s."TokenHash" = $1 AND s."ExpiresAt" > now() AND u."IsActive"`,
    [hashToken(token)]
  );
  return rows[0] ?? null;
});

/** Guards a page; redirects when the visitor may not see it. */
export async function requireUser(role?: Role): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.mustChangePassword) redirect("/change-password");
  if (role && user.role !== role) redirect(homeFor(user.role));
  return user;
}

/** Guards an API route; returns an error response when access is refused. */
export async function requireApiUser(role?: Role): Promise<CurrentUser | NextResponse> {
  const user = await getCurrentUser();
  if (!user) return fail("Please sign in.", 401);
  if (user.mustChangePassword) return fail("Please set a new password first.", 403);
  if (role && user.role !== role) return fail("You do not have access to this.", 403);
  return user;
}

export const fail = (message: string, status: number) =>
  NextResponse.json({ success: false, message }, { status });

class InvalidBodyError extends Error {}

/** Reads the JSON object of a request. The error it throws becomes a 400 in failServer. */
export async function readBody(request: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) throw new InvalidBodyError();
    throw error;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new InvalidBodyError();
  return body as Record<string, unknown>;
}

export const failServer = (context: string, error: unknown) => {
  if (error instanceof InvalidBodyError) return fail("The request body must be a JSON object.", 400);
  console.error(`${context}:`, error);
  return fail("Something went wrong. Please try again.", 500);
};
