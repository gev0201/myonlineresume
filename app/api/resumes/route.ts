import { NextRequest, NextResponse } from "next/server";
import { fail, failServer, requireApiUser, readBody } from "@/lib/auth";
import { withTransaction } from "@/lib/accounts";
import { parseResume, resumeValues, saveResumeLanguages } from "@/lib/resumes";
import { MAX_RESUMES } from "@/lib/types";
import { generateSlug } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser("candidate");
    if (user instanceof NextResponse) return user;

    const data = parseResume(await readBody(request));
    if (typeof data === "string") return fail(data, 400);

    const created = await withTransaction(async (client) => {
      // Locking the user row keeps parallel requests from exceeding the limit
      await client.query('SELECT 1 FROM "Users" WHERE "Id" = $1 FOR UPDATE', [user.id]);
      const { rows } = await client.query(
        'SELECT count(*)::int AS count FROM "Resumes" WHERE "UserId" = $1',
        [user.id]
      );
      if (rows[0].count >= MAX_RESUMES) return false;

      const inserted = await client.query(
        `INSERT INTO "Resumes"
           ("Title", "OccupationId", "Visibility", "Summary", "Experience", "Education",
            "Skills", "Certificates", "Hobbies", "UserId", "Slug")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING "Id"`,
        [...resumeValues(data), user.id, generateSlug(user.firstName, user.lastName, user.id)]
      );
      await saveResumeLanguages(client, inserted.rows[0].Id, data.languages);
      return true;
    });

    if (!created) return fail(`You can save up to ${MAX_RESUMES} resumes.`, 409);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "23503") return fail("Invalid selection.", 400);
    return failServer("Create resume error", error);
  }
}
