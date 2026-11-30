import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import pool from "@/lib/db";
import { createSession, fail, failServer, getCurrentUser, homeFor, readBody } from "@/lib/auth";
import { withTransaction } from "@/lib/accounts";
import { sendPasswordChangedEmail } from "@/lib/mailer";
import { validateNewPassword } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail("Please sign in.", 401);

    const { currentPassword, newPassword, confirmPassword } = await readBody(request);
    const errors = validateNewPassword(newPassword, confirmPassword);
    const message = errors.password ?? errors.confirmPassword;
    if (message) return fail(message, 400);

    // After signing in with a temporary password there is no current one to ask for
    if (!user.mustChangePassword) {
      const { rows } = await pool.query('SELECT "PassHash" FROM "Secret" WHERE "UserId" = $1', [
        user.id,
      ]);
      const matches =
        typeof currentPassword === "string" &&
        (await bcrypt.compare(currentPassword, rows[0].PassHash));
      if (!matches) return fail("Current password is incorrect.", 400);
    }

    const hash = await bcrypt.hash(String(newPassword), 12);
    await withTransaction(async (client) => {
      await client.query(
        `UPDATE "Secret" SET "PassHash" = $1, "TempPassHash" = NULL, "TempExpiresAt" = NULL
         WHERE "UserId" = $2`,
        [hash, user.id]
      );
      await client.query('DELETE FROM "Sessions" WHERE "UserId" = $1', [user.id]);
    });
    await createSession(user.id, false);

    try {
      await sendPasswordChangedEmail(user.email, user.firstName);
    } catch (error) {
      console.error("Password changed, but the confirmation email failed:", error);
    }

    return NextResponse.json({ success: true, redirectTo: homeFor(user.role) });
  } catch (error) {
    return failServer("Change password error", error);
  }
}
