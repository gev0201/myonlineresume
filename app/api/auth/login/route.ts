import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import pool from "@/lib/db";
import { createSession, fail, failServer, homeFor, readBody } from "@/lib/auth";
import { MAX_FIELD } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const { identifier, password } = await readBody(request);
    if (typeof identifier !== "string" || typeof password !== "string" || !identifier || !password) {
      return fail("Username or email and password are required", 400);
    }

    const login = identifier.trim().toLowerCase();
    if (login.length > MAX_FIELD || password.length > MAX_FIELD) {
      return fail(`Use at most ${MAX_FIELD} characters for each field.`, 400);
    }

    const { rows } = await pool.query(
      `SELECT u."Id", u."Role", u."IsActive", s."PassHash", s."TempPassHash",
              s."TempExpiresAt" > now() AS "TempValid"
       FROM "Users" u JOIN "Secret" s ON s."UserId" = u."Id"
       WHERE u."Email" = $1 OR u."Username" = $1`,
      [login]
    );
    const user = rows[0];
    const invalid = () => fail("Invalid username, email or password", 401);
    if (!user) return invalid();

    let usedTempPassword = false;
    if (!(await bcrypt.compare(password, user.PassHash))) {
      if (!user.TempPassHash || !user.TempValid) return invalid();
      if (!(await bcrypt.compare(password, user.TempPassHash))) return invalid();
      usedTempPassword = true;
    }

    if (!user.IsActive) {
      return fail("Account is deactivated. Please contact support.", 403);
    }

    if (usedTempPassword) {
      // Single use: only the request that clears the temporary password gets in
      const used = await pool.query(
        `UPDATE "Secret" SET "TempPassHash" = NULL, "TempExpiresAt" = NULL
         WHERE "UserId" = $1 AND "TempPassHash" = $2`,
        [user.Id, user.TempPassHash]
      );
      if (used.rowCount === 0) return invalid();
    }

    await createSession(user.Id, usedTempPassword);

    return NextResponse.json({
      success: true,
      redirectTo: usedTempPassword ? "/change-password" : homeFor(user.Role),
    });
  } catch (error) {
    return failServer("Login error", error);
  }
}
