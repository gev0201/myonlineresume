export type Role = "candidate" | "recruiter";
export type Visibility = "private" | "link" | "public";

export interface DictItem {
  id: number;
  name: string;
}

export interface Occupation extends DictItem {
  industryId: number;
  industry: string;
}

export interface Experience {
  Role: string;
  StartFrom: string;
  Till: string | null;
  Company: string;
  Number: number;
  Responsibilities: string[];
}

export interface Education {
  From: string;
  Till: string;
  Place: string;
  Occupation: string;
  EducInstitution: string;
}

/** Skill name mapped to a SkillsLevelDict id; each object holds one entry. */
export type Skill = Record<string, number>;

export interface ResumeLanguage {
  LanguageId: number;
  LevelId: number;
}

export interface ResumeData {
  title: string;
  occupationId: number | null;
  visibility: Visibility;
  summary: string;
  experience: Experience[];
  education: Education[];
  skills: Skill[];
  certificates: string[];
  languages: ResumeLanguage[];
  hobbies: string;
}

export const MAX_RESUMES = 3;

export const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

export const MARITAL_STATUSES = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married" },
  { value: "divorced", label: "Divorced" },
  { value: "widowed", label: "Widowed" },
];

export const VISIBILITIES: { value: Visibility; label: string }[] = [
  { value: "private", label: "Private — only me" },
  { value: "link", label: "Anyone with the link" },
  { value: "public", label: "Public — listed and visible to recruiters" },
];

export const labelOf = (options: { value: string; label: string }[], value: string | null) =>
  options.find((o) => o.value === value)?.label ?? null;
