// Job search rules shared by the form (browser) and the search (server)

export const MAX_KEYWORDS = 6;
export const MAX_KEYWORD_LENGTH = 60;

export const JOB_OPTIONS = [
  { value: "armenia", label: "Armenia" },
  { value: "remote", label: "Remote" },
  { value: "onsite", label: "On-site" },
  { value: "worldwide", label: "Worldwide remote" },
] as const;

export type JobOption = (typeof JOB_OPTIONS)[number]["value"];

export interface JobSearch {
  keywords: string[];
  options: JobOption[];
}

/** Job boards with live results. Application links must point to one of these hosts. */
export const SOURCE_HOSTS = {
  Himalayas: "himalayas.app",
  Jobicy: "jobicy.com",
  "Remote OK": "remoteok.com",
  Arbeitnow: "arbeitnow.com",
} as const;

export type JobSource = keyof typeof SOURCE_HOSTS;

export interface ExternalJob {
  url: string;
  title: string;
  company: string;
  location: string;
  /** A job board, or the host name of a job the candidate added. */
  source: string;
}

/** Parses an https link; null when it is invalid or too long to store. */
export function parseLink(value: unknown): URL | null {
  try {
    const url = new URL(String(value).trim());
    const valid = url.protocol === "https:" && !url.username && !url.password && !url.port;
    return valid && url.hostname.includes(".") && url.href.length <= 600 ? url : null;
  } catch {
    return null;
  }
}

/** Normalises a job link, or returns null when it does not belong to its source. */
export function checkJobUrl(value: unknown, source: JobSource): string | null {
  const url = parseLink(value);
  const allowed = SOURCE_HOSTS[source];
  return url && (url.hostname === allowed || url.hostname.endsWith(`.${allowed}`)) ? url.href : null;
}

/** Splits text at commas, trims, removes duplicates. */
export function parseKeywords(values: string[]): string[] {
  const unique = new Map<string, string>();
  for (const part of values.flatMap((v) => v.split(/[,;\n]/))) {
    const keyword = part.replace(/\s+/g, " ").trim();
    if (keyword) unique.set(keyword.toLowerCase(), keyword);
  }
  return [...unique.values()];
}

export function validateSearch({ keywords, options }: JobSearch): string | null {
  if (keywords.length === 0) return "Please enter at least one job title or keyword.";
  if (keywords.length > MAX_KEYWORDS) return `You can search for up to ${MAX_KEYWORDS} keywords at once.`;
  if (keywords.some((k) => k.length > MAX_KEYWORD_LENGTH)) {
    return `A keyword can have at most ${MAX_KEYWORD_LENGTH} characters.`;
  }
  if (keywords.some((k) => words(k).length === 0)) return "A keyword must contain letters or numbers.";
  if (options.length === 0) return "Please select at least one option.";
  return null;
}

export const toQuery = ({ keywords, options }: JobSearch): [string, string][] => [
  ...keywords.map((k): [string, string] => ["keyword", k]),
  ...options.map((o): [string, string] => ["option", o]),
];

export const words = (text: string): string[] =>
  text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu) ?? [];

/** True when every word of the keyword occurs in the text ("engineer" also matches "engineers"). */
export function matchesKeyword(keyword: string, text: string): boolean {
  const available = words(text);
  return words(keyword).every((w) =>
    available.some((a) => a === w || (w.length >= 4 && a.startsWith(w)))
  );
}
