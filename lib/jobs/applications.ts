import pool from "@/lib/db";
import type { ExternalJob } from "./search";

export interface Application extends ExternalJob {
  appliedAt: Date;
}

export async function listApplications(userId: number): Promise<Application[]> {
  const { rows } = await pool.query(
    `SELECT "Url" AS url, "Title" AS title, "Company" AS company, "Location" AS location,
            "Source" AS source, "AppliedAt" AS "appliedAt"
     FROM "JobApplications" WHERE "UserId" = $1 ORDER BY "AppliedAt" DESC`,
    [userId]
  );
  return rows;
}
