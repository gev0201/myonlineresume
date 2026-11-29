import { connection } from "next/server";
import pool from "./db";
import type { DictItem, Occupation } from "./types";

async function list<T>(sql: string): Promise<T[]> {
  await connection(); // always read at request time, never during the build
  return (await pool.query(sql)).rows;
}

export const getOccupations = () =>
  list<Occupation>(
    `SELECT o."Id" AS id, o."Name" AS name, i."Id" AS "industryId", i."Name" AS industry
     FROM "Occupations" o JOIN "Industries" i ON i."Id" = o."IndustryId"
     ORDER BY i."Name" = 'Other', i."Name", o."Name"`
  );

export const getIndustries = () =>
  list<DictItem>(`SELECT "Id" AS id, "Name" AS name FROM "Industries" ORDER BY "Name" = 'Other', "Name"`);

export const getGrades = () =>
  list<DictItem>('SELECT "Id" AS id, "Name" AS name FROM "Grades" ORDER BY "Id"');

export const getLanguages = () =>
  list<DictItem>('SELECT "Id" AS id, "Language" AS name FROM "LanguageDicts" ORDER BY "Id"');

export const getLanguageLevels = () =>
  list<DictItem>('SELECT "Id" AS id, "Level" AS name FROM "LanguageLevelDict" ORDER BY "Id"');

export const getSkillLevels = () =>
  list<DictItem>('SELECT "Id" AS id, "Level" AS name FROM "SkillsLevelDict" ORDER BY "Id"');
