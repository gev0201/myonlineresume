import { cache } from "react";
import pool from "./db";
import { getCurrentUser } from "./auth";
import { getSkillLevels } from "./dictionaries";
import type { Education, Experience, Skill, Visibility } from "./types";

interface ResumeRow {
  Id: number;
  UserId: number;
  FirstName: string;
  LastName: string;
  Email: string;
  Phone: string;
  Address: string | null;
  Title: string;
  Visibility: Visibility;
  Summary: string | null;
  Experience: Experience[];
  Education: Education[];
  Skills: Skill[];
  Certificates: string | null;
  Hobbies: string | null;
}

/** Loads a resume the visitor may see; private resumes exist only for their owner. */
export const getResume = cache(async (slug: string) => {
  const user = await getCurrentUser();
  const { rows } = await pool.query<ResumeRow>(
    `SELECT r."Id", r."UserId", u."FirstName", u."LastName", u."Email", u."Phone", u."Address",
            r."Title", r."Visibility", r."Summary", r."Experience", r."Education", r."Skills",
            r."Certificates", r."Hobbies"
     FROM "Resumes" r
     JOIN "Users" u ON u."Id" = r."UserId"
     WHERE r."Slug" = $1 AND u."IsActive"`,
    [slug]
  );
  const resume = rows[0];
  const isOwner = resume !== undefined && user?.id === resume.UserId;
  if (!resume || (resume.Visibility === "private" && !isOwner)) return null;
  return { resume, isOwner, isSignedIn: user !== null };
});

export interface ResumeContent {
  experience: Experience[];
  education: Education[];
  skills: { name: string; level: string }[];
  certificates: string[];
  languages: { Language: string; Level: string }[];
}

/** The lists of a resume, ready to display. */
export async function getResumeContent(resume: ResumeRow): Promise<ResumeContent> {
  const [skillLevels, languages] = await Promise.all([
    getSkillLevels(),
    pool.query<{ Language: string; Level: string }>(
      `SELECT ld."Language", ll."Level"
       FROM "ResumeLanguages" rl
       JOIN "LanguageDicts" ld ON rl."LanguageId" = ld."Id"
       JOIN "LanguageLevelDict" ll ON rl."LevelId" = ll."Id"
       WHERE rl."ResumeId" = $1
       ORDER BY ld."Id"`,
      [resume.Id]
    ),
  ]);

  return {
    experience: [...resume.Experience].sort((a, b) => a.Number - b.Number),
    education: resume.Education,
    skills: resume.Skills.flatMap((skill) =>
      Object.entries(skill).map(([name, levelId]) => ({
        name,
        level: skillLevels.find((l) => l.id === levelId)?.name ?? `Level ${levelId}`,
      }))
    ),
    certificates: (resume.Certificates ?? "").split("\n").filter((c) => c.trim()),
    languages: languages.rows,
  };
}

export type { ResumeRow };
