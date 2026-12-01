import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import pool from "@/lib/db";
import { createSession, fail, failServer, homeFor, readBody } from "@/lib/auth";
import { constraintErrors, saveRoleDetails, withTransaction } from "@/lib/accounts";
import {
  parseAccount,
  validateAccount,
  validateNewPassword,
  type ValidationErrors,
} from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const body = await readBody(request);
    if (body.role !== "candidate" && body.role !== "recruiter") {
      return fail("Please choose an account type.", 400);
    }

    const data = parseAccount(body, body.role);
    const errors: ValidationErrors = {
      ...validateAccount(data),
      ...validateNewPassword(body.password, body.confirmPassword),
    };

    if (Object.keys(errors).length === 0) {
      const { rows } = await pool.query(
        `SELECT bool_or("Email" = $1) AS email, bool_or("Phone" = $2) AS phone,
                bool_or("Username" = $3) AS username
         FROM "Users" WHERE "Email" = $1 OR "Phone" = $2 OR "Username" = $3`,
        [data.email, data.phone, data.username]
      );
      if (rows[0].email) errors.email = "Email already registered";
      if (rows[0].phone) errors.phone = "Phone number already registered";
      if (rows[0].username && !rows[0].email) errors.username = "Username already taken";
    }
    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ success: false, errors }, { status: 400 });
    }

    const passHash = await bcrypt.hash(String(body.password), 12);

    const userId = await withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO "Users" ("FirstName", "LastName", "Phone", "Email", "Username", "Role")
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING "Id"`,
        [data.firstName, data.lastName, data.phone, data.email, data.username, data.role]
      );
      const id: number = rows[0].Id;
      await client.query('INSERT INTO "Secret" ("UserId", "PassHash") VALUES ($1, $2)', [
        id,
        passHash,
      ]);
      await saveRoleDetails(client, id, data);
      return id;
    });

    let redirectTo = homeFor(data.role);
    try {
      await createSession(userId, false);
    } catch (error) {
      // The account exists, so registering again would fail: let the user sign in instead
      console.error("Registered, but signing in failed:", error);
      redirectTo = "/sign-in?registered=true";
    }

    return NextResponse.json({ success: true, redirectTo }, { status: 201 });
  } catch (error) {
    const errors = constraintErrors(error);
    if (errors) return NextResponse.json({ success: false, errors }, { status: 400 });
    return failServer("Registration error", error);
  }
}
