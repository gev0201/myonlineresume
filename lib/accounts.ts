import type { PoolClient } from "pg";
import pool from "./db";
import type { AccountInput, ValidationErrors } from "./validation";

export interface Account extends Omit<AccountInput, "occupationId" | "gradeId"> {
  occupationId: number | null;
  gradeId: number | null;
  occupation: string | null;
  grade: string | null;
}

export async function getAccount(userId: number): Promise<Account> {
  const { rows } = await pool.query(
    `SELECT u."Role" AS role, u."FirstName" AS "firstName", u."LastName" AS "lastName",
            u."Email" AS email, u."Phone" AS phone, u."Username" AS username,
            COALESCE(u."Address", '') AS address,
            c."OccupationId" AS "occupationId", o."Name" AS occupation,
            c."GradeId" AS "gradeId", g."Name" AS grade,
            COALESCE(to_char(c."BirthDate", 'YYYY-MM-DD'), '') AS "birthDate",
            COALESCE(c."Gender", '') AS gender,
            COALESCE(c."MaritalStatus", '') AS "maritalStatus",
            COALESCE(r."Company", '') AS company
     FROM "Users" u
     LEFT JOIN "Candidates" c ON c."UserId" = u."Id"
     LEFT JOIN "Occupations" o ON o."Id" = c."OccupationId"
     LEFT JOIN "Grades" g ON g."Id" = c."GradeId"
     LEFT JOIN "Recruiters" r ON r."UserId" = u."Id"
     WHERE u."Id" = $1`,
    [userId]
  );
  return rows[0];
}

/** Saves the role-specific half of an account. */
export async function saveRoleDetails(client: PoolClient, userId: number, data: AccountInput) {
  if (data.role === "recruiter") {
    await client.query(
      `INSERT INTO "Recruiters" ("UserId", "Company") VALUES ($1, $2)
       ON CONFLICT ("UserId") DO UPDATE SET "Company" = EXCLUDED."Company"`,
      [userId, data.company || null]
    );
    return;
  }
  await client.query(
    `INSERT INTO "Candidates"
       ("UserId", "OccupationId", "GradeId", "BirthDate", "Gender", "MaritalStatus")
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT ("UserId") DO UPDATE SET
       "OccupationId" = EXCLUDED."OccupationId", "GradeId" = EXCLUDED."GradeId",
       "BirthDate" = EXCLUDED."BirthDate", "Gender" = EXCLUDED."Gender",
       "MaritalStatus" = EXCLUDED."MaritalStatus"`,
    [
      userId,
      data.occupationId,
      data.gradeId,
      data.birthDate || null,
      data.gender || null,
      data.maritalStatus || null,
    ]
  );
}

/** Maps a database constraint violation to a form error, if it is one. */
export function constraintErrors(error: unknown): ValidationErrors | null {
  const constraint = (error as { constraint?: string } | null)?.constraint ?? "";
  if (constraint === "Users_Email_key") return { email: "Email already registered" };
  if (constraint === "Users_Phone_key") return { phone: "Phone number already registered" };
  if (constraint === "Users_Username_key") return { username: "Username already taken" };
  if (constraint.includes("OccupationId")) return { occupationId: "Please select an occupation" };
  if (constraint.includes("GradeId")) return { gradeId: "Please select a grade" };
  return null;
}

export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
