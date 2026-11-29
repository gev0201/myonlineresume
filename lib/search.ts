import pool from "./db";
import { toId } from "./validation";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const PAGE_SIZE = 12;

/** Flattens URL parameters to single, trimmed strings. */
export async function readParams(searchParams: SearchParams): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(await searchParams)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first?.trim()) result[key] = first.trim().slice(0, 100);
  }
  return result;
}

const toCount = (value: string | undefined): number | null =>
  value && /^\d{1,3}$/.test(value) ? Number(value) : null;

/** Collects parameterised conditions for a WHERE clause. */
class Filters {
  readonly values: unknown[] = [];
  private readonly conditions: string[] = [];

  add(value: unknown, condition: (placeholder: string) => string) {
    if (value === null || value === undefined || value === "") return;
    this.values.push(value);
    this.conditions.push(condition(`$${this.values.length}`));
  }

  get sql() {
    return this.conditions.map((c) => ` AND ${c}`).join("");
  }
}

export interface Results<T> {
  rows: T[];
  total: number;
  page: number;
}

async function runPage<T extends object>(
  select: string,
  from: string,
  orderBy: string,
  values: unknown[],
  pageParam: string | undefined
): Promise<Results<T>> {
  const count = await pool.query(`SELECT count(*)::int AS total ${from}`, values);
  const total: number = count.rows[0].total;
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, toCount(pageParam) ?? 1), lastPage);
  const { rows } = await pool.query(
    `SELECT ${select} ${from} ORDER BY ${orderBy} LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
    values
  );
  return { rows, total, page };
}

export interface PublicResume {
  slug: string;
  title: string;
  firstName: string;
  lastName: string;
  occupation: string | null;
  industry: string | null;
  summary: string | null;
}

export function searchPublicResumes(params: Record<string, string>) {
  const filters = new Filters();
  filters.add(toId(params.industry), (p) => `i."Id" = ${p}`);
  filters.add(toId(params.occupation), (p) => `o."Id" = ${p}`);

  return runPage<PublicResume>(
    `r."Slug" AS slug, r."Title" AS title, u."FirstName" AS "firstName", u."LastName" AS "lastName",
     o."Name" AS occupation, i."Name" AS industry, left(r."Summary", 200) AS summary`,
    `FROM "Resumes" r
     JOIN "Users" u ON u."Id" = r."UserId"
     LEFT JOIN "Occupations" o ON o."Id" = r."OccupationId"
     LEFT JOIN "Industries" i ON i."Id" = o."IndustryId"
     WHERE r."Visibility" = 'public' AND u."IsActive"${filters.sql}`,
    'r."UpdatedAt" DESC, r."Id" DESC',
    filters.values,
    params.page
  );
}

export interface Candidate {
  id: number;
  firstName: string;
  lastName: string;
  occupation: string | null;
  grade: string | null;
  gender: string | null;
  maritalStatus: string | null;
  age: number | null;
  experienceMonths: number;
  resumes: { slug: string; title: string }[];
}

const AGE = `EXTRACT(YEAR FROM age(CURRENT_DATE, c."BirthDate"))::int`;

/** Only candidates with at least one public resume can be found. */
export function searchCandidates(params: Record<string, string>) {
  const filters = new Filters();
  filters.add(toId(params.occupation), (p) => `c."OccupationId" = ${p}`);
  filters.add(toId(params.grade), (p) => `c."GradeId" = ${p}`);
  filters.add(params.gender, (p) => `c."Gender" = ${p}`);
  filters.add(params.maritalStatus, (p) => `c."MaritalStatus" = ${p}`);
  filters.add(toCount(params.minAge), (p) => `${AGE} >= ${p}`);
  filters.add(toCount(params.maxAge), (p) => `${AGE} <= ${p}`);
  filters.add(toCount(params.minExp), (p) => `e.months >= ${p}::int * 12`);
  // "up to 5 years" includes 5 years and some months
  filters.add(toCount(params.maxExp), (p) => `e.months < (${p}::int + 1) * 12`);

  return runPage<Candidate>(
    `u."Id" AS id, u."FirstName" AS "firstName", u."LastName" AS "lastName",
     o."Name" AS occupation, g."Name" AS grade, c."Gender" AS gender,
     c."MaritalStatus" AS "maritalStatus", ${AGE} AS age, e.months AS "experienceMonths",
     (SELECT json_agg(json_build_object('slug', r."Slug", 'title', r."Title") ORDER BY r."Id")
      FROM "Resumes" r WHERE r."UserId" = u."Id" AND r."Visibility" = 'public') AS resumes`,
    `FROM "Users" u
     JOIN "Candidates" c ON c."UserId" = u."Id"
     LEFT JOIN "Occupations" o ON o."Id" = c."OccupationId"
     LEFT JOIN "Grades" g ON g."Id" = c."GradeId"
     CROSS JOIN LATERAL (SELECT candidate_experience_months(u."Id") AS months) e
     WHERE u."IsActive" AND u."Role" = 'candidate'
       AND EXISTS (SELECT 1 FROM "Resumes" r WHERE r."UserId" = u."Id" AND r."Visibility" = 'public')
       ${filters.sql}`,
    'u."LastName", u."FirstName", u."Id"',
    filters.values,
    params.page
  );
}
