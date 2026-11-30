import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { fail, failServer, requireApiUser, readBody } from "@/lib/auth";
import { SOURCE_HOSTS, checkJobUrl, parseLink, type JobSource } from "@/lib/jobs/search";

const MAX_APPLICATIONS = 1000;

const text = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, 200) : "");

const isSource = (value: unknown): value is JobSource =>
  typeof value === "string" && Object.hasOwn(SOURCE_HOSTS, value);

/** Link and source of a live vacancy, or of a job the candidate adds (no source given). */
function readLink(body: Record<string, unknown>): { url: string; source: string } | null {
  if (body.source === undefined) {
    const link = parseLink(body.url);
    return link && { url: link.href, source: link.hostname.replace(/^www\./, "").slice(0, 50) };
  }
  const url = isSource(body.source) ? checkJobUrl(body.url, body.source) : null;
  return url ? { url, source: body.source as JobSource } : null;
}

/** Marks a job as applied. Job details are stored because postings expire. */
export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser("candidate");
    if (user instanceof NextResponse) return user;

    const body = await readBody(request);
    const link = readLink(body);
    const title = text(body.title);
    if (!link) return fail("Please enter a valid link starting with https://", 400);
    if (!title) return fail("Please enter the job title.", 400);

    const { rows } = await pool.query(
      'SELECT count(*)::int AS count FROM "JobApplications" WHERE "UserId" = $1',
      [user.id]
    );
    if (rows[0].count >= MAX_APPLICATIONS) return fail("Your applied list is full.", 409);

    const inserted = await pool.query(
      `INSERT INTO "JobApplications" ("UserId", "Url", "Title", "Company", "Location", "Source")
       VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
      [user.id, link.url, title, text(body.company), text(body.location), link.source]
    );
    if (inserted.rowCount === 0 && body.source === undefined) {
      return fail("This job is already in your list.", 409);
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return failServer("Mark applied error", error);
  }
}

/** Removes the applied mark. */
export async function DELETE(request: NextRequest) {
  try {
    const user = await requireApiUser("candidate");
    if (user instanceof NextResponse) return user;

    const { url } = await readBody(request);
    if (typeof url !== "string") return fail("Invalid job.", 400);

    await pool.query('DELETE FROM "JobApplications" WHERE "UserId" = $1 AND "Url" = $2', [user.id, url]);
    return NextResponse.json({ success: true });
  } catch (error) {
    return failServer("Unmark applied error", error);
  }
}
