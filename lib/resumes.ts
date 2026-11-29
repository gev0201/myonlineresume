import type { PoolClient } from "pg";
import pool from "./db";
import { toId } from "./validation";
import {
  VISIBILITIES,
  type Education,
  type Experience,
  type ResumeData,
  type ResumeLanguage,
  type Skill,
  type Visibility,
} from "./types";

const MONTH = /^(0[1-9]|1[0-2])\.(19|20)\d{2}$/;

const text = (value: unknown, max: number): string =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const items = (value: unknown, max: number): Record<string, unknown>[] =>
  Array.isArray(value)
    ? value.filter((v) => typeof v === "object" && v !== null && !Array.isArray(v)).slice(0, max)
    : [];

const strings = (value: unknown, max: number): string[] =>
  Array.isArray(value) ? value.map((v) => text(v, 500)).filter(Boolean).slice(0, max) : [];

const monthIndex = (value: string) => Number(value.slice(3)) * 12 + Number(value.slice(0, 2));

/** Validates untrusted input. Returns the clean resume, or an error message. */
export function parseResume(body: Record<string, unknown>): ResumeData | string {
  const title = text(body.title, 150);
  if (!title) return "Please give your resume a title.";

  const visibility = body.visibility as Visibility;
  if (!VISIBILITIES.some((v) => v.value === visibility)) return "Invalid visibility.";

  const experience: Experience[] = items(body.experience, 50).map((e, i) => ({
    Role: text(e.Role, 200),
    Company: text(e.Company, 200),
    StartFrom: text(e.StartFrom, 7),
    Till: text(e.Till, 7) || null,
    Number: i + 1,
    Responsibilities: strings(e.Responsibilities, 50),
  }));
  for (const e of experience) {
    if (!e.Role) return "Every work experience needs a role.";
    if (!MONTH.test(e.StartFrom) || (e.Till && !MONTH.test(e.Till))) {
      return `Dates for "${e.Role}" must be in MM.YYYY format.`;
    }
    if (e.Till && monthIndex(e.Till) < monthIndex(e.StartFrom)) {
      return `The end date of "${e.Role}" is before its start date.`;
    }
  }

  const education: Education[] = items(body.education, 30).map((e) => ({
    From: text(e.From, 7),
    Till: text(e.Till, 7),
    Place: text(e.Place, 200),
    Occupation: text(e.Occupation, 200),
    EducInstitution: text(e.EducInstitution, 200),
  }));
  for (const e of education) {
    if (!e.EducInstitution) return "Every education entry needs an institution.";
    if ((e.From && !MONTH.test(e.From)) || (e.Till && !MONTH.test(e.Till))) {
      return `Dates for "${e.EducInstitution}" must be in MM.YYYY format.`;
    }
  }

  const skills: Skill[] = [];
  for (const s of items(body.skills, 100)) {
    const [name, level] = Object.entries(s)[0] ?? [];
    const levelId = toId(level);
    if (name?.trim() && levelId) skills.push({ [name.trim().slice(0, 100)]: levelId });
  }

  const languages: ResumeLanguage[] = [];
  for (const l of items(body.languages, 100)) {
    const LanguageId = toId(l.LanguageId);
    const LevelId = toId(l.LevelId);
    if (!LanguageId || !LevelId) return "Invalid language.";
    if (languages.some((x) => x.LanguageId === LanguageId)) return "Each language can be added once.";
    languages.push({ LanguageId, LevelId });
  }
  if (languages.length > 6) return "Maximum 6 languages allowed.";

  return {
    title,
    visibility,
    occupationId: toId(body.occupationId),
    summary: text(body.summary, 5000),
    experience,
    education,
    skills,
    certificates: strings(body.certificates, 50).map((c) => c.replace(/\s*\n\s*/g, " ")),
    languages,
    hobbies: text(body.hobbies, 2000),
  };
}

/** Column values in the order used by the insert and update statements. */
export const resumeValues = (data: ResumeData) => [
  data.title,
  data.occupationId,
  data.visibility,
  data.summary || null,
  JSON.stringify(data.experience),
  JSON.stringify(data.education),
  JSON.stringify(data.skills),
  data.certificates.join("\n") || null,
  data.hobbies || null,
];

export async function saveResumeLanguages(
  client: PoolClient,
  resumeId: number,
  languages: ResumeLanguage[]
) {
  await client.query('DELETE FROM "ResumeLanguages" WHERE "ResumeId" = $1', [resumeId]);
  for (const l of languages) {
    await client.query(
      'INSERT INTO "ResumeLanguages" ("ResumeId", "LanguageId", "LevelId") VALUES ($1, $2, $3)',
      [resumeId, l.LanguageId, l.LevelId]
    );
  }
}

/** Loads a resume for editing; null unless it belongs to the user. */
export async function getOwnResume(id: number, userId: number): Promise<ResumeData | null> {
  const { rows } = await pool.query(
    `SELECT "Title" AS title, "OccupationId" AS "occupationId", "Visibility" AS visibility,
            COALESCE("Summary", '') AS summary, "Experience" AS experience,
            "Education" AS education, "Skills" AS skills,
            COALESCE("Certificates", '') AS certificates, COALESCE("Hobbies", '') AS hobbies
     FROM "Resumes" WHERE "Id" = $1 AND "UserId" = $2`,
    [id, userId]
  );
  if (!rows[0]) return null;

  const languages = await pool.query(
    'SELECT "LanguageId", "LevelId" FROM "ResumeLanguages" WHERE "ResumeId" = $1 ORDER BY "LanguageId"',
    [id]
  );
  return {
    ...rows[0],
    certificates: rows[0].certificates.split("\n").filter(Boolean),
    languages: languages.rows,
  };
}

export interface ResumeListItem {
  id: number;
  title: string;
  slug: string;
  visibility: Visibility;
  occupation: string | null;
  updatedAt: Date;
}

export async function listOwnResumes(userId: number): Promise<ResumeListItem[]> {
  const { rows } = await pool.query(
    `SELECT r."Id" AS id, r."Title" AS title, r."Slug" AS slug, r."Visibility" AS visibility,
            o."Name" AS occupation, r."UpdatedAt" AS "updatedAt"
     FROM "Resumes" r LEFT JOIN "Occupations" o ON o."Id" = r."OccupationId"
     WHERE r."UserId" = $1 ORDER BY r."Id"`,
    [userId]
  );
  return rows;
}
