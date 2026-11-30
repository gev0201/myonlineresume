import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import pool from "@/lib/db";
import { fail, failServer, readBody } from "@/lib/auth";
import { withTransaction } from "@/lib/accounts";
import { sendPasswordResetEmail } from "@/lib/mailer";
import { validateEmail } from "@/lib/validation";

const MAX_RESETS_PER_WEEK = 3;

function generateTempPassword(length = 12): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length }, () => chars[crypto.randomInt(chars.length)]).join("");
}

/** Records the request and returns its id, or null when the weekly limit is reached. */
function recordRequest(email: string): Promise<number | null> {
  return withTransaction(async (client) => {
    // Serialise requests for one address so that parallel calls cannot beat the limit
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [email]);
    await client.query(
      `DELETE FROM "PasswordResetRequests" WHERE "RequestedAt" < now() - INTERVAL '7 days'`
    );
    const { rows } = await client.query(
      'SELECT count(*)::int AS count FROM "PasswordResetRequests" WHERE "Email" = $1',
      [email]
    );
    if (rows[0].count >= MAX_RESETS_PER_WEEK) return null;

    const inserted = await client.query(
      'INSERT INTO "PasswordResetRequests" ("Email") VALUES ($1) RETURNING "Id"',
      [email]
    );
    return inserted.rows[0].Id;
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await readBody(request);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!validateEmail(email)) return fail("Please provide a valid email address.", 400);

    const requestId = await recordRequest(email);
    if (requestId === null) {
      return fail(
        `You can reset your password at most ${MAX_RESETS_PER_WEEK} times in 7 days. Please try again later.`,
        429
      );
    }

    const { rows } = await pool.query(
      'SELECT "Id", "FirstName", "Email" FROM "Users" WHERE "Email" = $1 AND "IsActive"',
      [email]
    );
    // Same answer for unknown addresses, to avoid email enumeration
    if (rows.length === 0) return NextResponse.json({ success: true });

    const user = rows[0];
    const tempPassword = generateTempPassword();
    const hash = await bcrypt.hash(tempPassword, 12);

    try {
      await sendPasswordResetEmail(user.Email, user.FirstName, tempPassword);
    } catch (error) {
      // A request that was never delivered does not use up the allowance
      await pool.query('DELETE FROM "PasswordResetRequests" WHERE "Id" = $1', [requestId]);
      throw error;
    }

    // The permanent password stays valid, so a stranger cannot lock the owner out
    await pool.query(
      `UPDATE "Secret" SET "TempPassHash" = $1, "TempExpiresAt" = now() + INTERVAL '24 hours'
       WHERE "UserId" = $2`,
      [hash, user.Id]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    return failServer("Forgot password error", error);
  }
}
