import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { destroySession, fail, failServer, readBody, requireApiUser } from "@/lib/auth";
import { constraintErrors, saveRoleDetails, withTransaction } from "@/lib/accounts";
import { parseAccount, validateAccount } from "@/lib/validation";

export async function PUT(request: NextRequest) {
  try {
    const user = await requireApiUser();
    if (user instanceof NextResponse) return user;

    const data = parseAccount(await readBody(request), user.role);
    const errors = validateAccount(data);
    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ success: false, errors }, { status: 400 });
    }

    await withTransaction(async (client) => {
      await client.query(
        `UPDATE "Users" SET "FirstName" = $1, "LastName" = $2, "Email" = $3, "Phone" = $4,
                            "Username" = $5, "Address" = $6
         WHERE "Id" = $7`,
        [
          data.firstName,
          data.lastName,
          data.email,
          data.phone,
          data.username,
          data.address || null,
          user.id,
        ]
      );
      await saveRoleDetails(client, user.id, data);
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    const errors = constraintErrors(error);
    if (errors) return NextResponse.json({ success: false, errors }, { status: 400 });
    return failServer("Account update error", error);
  }
}

/** Deletes the signed-in user's account. Everything that belongs to it is removed by cascade. */
export async function DELETE(request: NextRequest) {
  try {
    const user = await requireApiUser();
    if (user instanceof NextResponse) return user;

    const { email } = await readBody(request);
    if (typeof email !== "string" || email.trim().toLowerCase() !== user.email) {
      return fail("Please enter the email address of your account.", 400);
    }

    await pool.query('DELETE FROM "Users" WHERE "Id" = $1', [user.id]);
    await destroySession();

    return NextResponse.json({ success: true });
  } catch (error) {
    return failServer("Account deletion error", error);
  }
}
