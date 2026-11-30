import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { fail, failServer, requireApiUser, readBody } from "@/lib/auth";
import { withTransaction } from "@/lib/accounts";
import { parseResume, resumeValues, saveResumeLanguages } from "@/lib/resumes";
import { toRowId } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: Context) {
  try {
    const user = await requireApiUser("candidate");
    if (user instanceof NextResponse) return user;

    const id = toRowId((await params).id);
    if (!id) return fail("Resume not found.", 404);

    const data = parseResume(await readBody(request));
    if (typeof data === "string") return fail(data, 400);

    const updated = await withTransaction(async (client) => {
      const result = await client.query(
        `UPDATE "Resumes" SET
           "Title" = $1, "OccupationId" = $2, "Visibility" = $3, "Summary" = $4,
           "Experience" = $5, "Education" = $6, "Skills" = $7, "Certificates" = $8,
           "Hobbies" = $9, "UpdatedAt" = now()
         WHERE "Id" = $10 AND "UserId" = $11`,
        [...resumeValues(data), id, user.id]
      );
      if (result.rowCount === 0) return false;
      await saveResumeLanguages(client, id, data.languages);
      return true;
    });

    return updated ? NextResponse.json({ success: true }) : fail("Resume not found.", 404);
  } catch (error) {
    if ((error as { code?: string }).code === "23503") return fail("Invalid selection.", 400);
    return failServer("Update resume error", error);
  }
}

export async function DELETE(_request: NextRequest, { params }: Context) {
  try {
    const user = await requireApiUser("candidate");
    if (user instanceof NextResponse) return user;

    const id = toRowId((await params).id);
    if (!id) return fail("Resume not found.", 404);

    const result = await pool.query('DELETE FROM "Resumes" WHERE "Id" = $1 AND "UserId" = $2', [
      id,
      user.id,
    ]);
    return result.rowCount ? NextResponse.json({ success: true }) : fail("Resume not found.", 404);
  } catch (error) {
    return failServer("Delete resume error", error);
  }
}
