// Live vacancies from public job APIs. Their terms require naming the source
// and linking to the original posting, which JobCard does.
import {
  checkJobUrl,
  matchesKeyword,
  type ExternalJob,
  type JobOption,
  type JobSearch,
  type JobSource,
} from "./search";

export interface FoundJob extends ExternalJob {
  postedAt: number; // milliseconds
  excerpt: string;
  remote: boolean;
  worldwide: boolean;
  armenia: boolean;
  /** Title and categories, used for matching. */
  searchText: string;
}

const HOUR = 60 * 60 * 1000;
const FAILURE_TTL = 60 * 1000;
const MAX_CACHE_ENTRIES = 500;

type Raw = Record<string, unknown>;
type Convert = (body: unknown) => (FoundJob | null)[];
interface CacheEntry {
  expires: number;
  jobs: Promise<FoundJob[]>;
  /** Last good result, served when a refresh fails. */
  previous?: FoundJob[];
}

const cache = new Map<string, CacheEntry>();

// The boards reject bursts, so each host gets one request at a time
const MAX_QUEUED = 40;
const queues = new Map<string, { tail: Promise<unknown>; size: number }>();

function enqueue<T>(host: string, task: () => Promise<T>): Promise<T> {
  const queue = queues.get(host) ?? { tail: Promise.resolve(), size: 0 };
  queues.set(host, queue);
  if (queue.size >= MAX_QUEUED) return Promise.reject(new Error(`${host} queue is full`));
  queue.size++;
  const result = queue.tail.then(task).finally(() => queue.size--);
  queue.tail = result.catch(() => undefined);
  return result;
}

async function request(url: string): Promise<unknown> {
  const call = () =>
    fetch(url, {
      headers: { "User-Agent": "MyOnlineResume.am job search", Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  let response = await call();
  if (response.status === 429) {
    const seconds = Number(response.headers.get("retry-after")) || 2;
    await new Promise((resolve) => setTimeout(resolve, Math.min(seconds, 4) * 1000));
    response = await call();
  }
  if (!response.ok) {
    // Jobicy answers 404 when nothing matches
    const body = response.status === 404 ? await response.json().catch(() => null) : null;
    if (body?.jobCount === 0) return body;
    throw new Error(`${new URL(url).hostname} responded ${response.status}`);
  }
  return response.json();
}

/** Fetches and converts one API response; results are kept in memory to respect API limits. */
function load(url: string, ttl: number, convert: Convert): Promise<FoundJob[]> {
  const hit = cache.get(url);
  if (hit && hit.expires > Date.now()) return hit.jobs;

  const previous = hit?.previous;
  const entry: CacheEntry = {
    expires: Date.now() + ttl,
    previous,
    jobs: enqueue(new URL(url).hostname, () => request(url)).then(
      (body) => (entry.previous = convert(body).filter((job) => job !== null)),
      (error) => {
        entry.expires = Date.now() + FAILURE_TTL;
        if (!previous) throw error;
        console.error("Serving earlier job results:", error);
        return previous;
      }
    ),
  };
  entry.jobs.catch(() => {
    entry.expires = Date.now() + FAILURE_TTL;
  });
  cache.delete(url);
  cache.set(url, entry);
  if (cache.size > MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value!);
  return entry.jobs;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Plain text from HTML. React escapes it again when rendering. */
function plain(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  const text = value
    .slice(0, max * 10)
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d{1,6});/g, (_, code) => String.fromCodePoint(Math.min(Number(code), 0x10ffff)))
    .replace(/&([a-z]+);/g, (match, name) => ENTITIES[name] ?? match)
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

const list = (value: unknown): Raw[] =>
  Array.isArray(value) ? value.filter((v): v is Raw => typeof v === "object" && v !== null) : [];

const texts = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];

function build(
  source: JobSource,
  raw: { url: unknown; title: unknown; company: unknown; excerpt: unknown; postedAt: number },
  location: string,
  flags: { remote: boolean; worldwide: boolean; armenia: boolean },
  categories: string[] = []
): FoundJob | null {
  const url = checkJobUrl(raw.url, source);
  const title = plain(raw.title, 190);
  if (!url || !title) return null;
  return {
    url,
    title,
    company: plain(raw.company, 190),
    location: plain(location, 190),
    source,
    excerpt: plain(raw.excerpt, 240),
    postedAt: Number.isFinite(raw.postedAt) ? raw.postedAt : 0,
    searchText: [title, ...categories].join(" "),
    ...flags,
  };
}

function himalayas(keyword: string, extra: Record<string, string>) {
  const query = new URLSearchParams({ q: keyword, sort: "relevant", ...extra });
  return load(`https://himalayas.app/jobs/api/search?${query}`, HOUR, (body) =>
    list((body as Raw)?.jobs).map((j) => {
      if (Number(j.expiryDate) * 1000 < Date.now()) return null;
      const places = texts(j.locationRestrictions);
      const armenia = places.includes("Armenia");
      const shown = places.length > 5 && armenia ? ["Armenia", ...places.filter((p) => p !== "Armenia")] : places;
      const location =
        places.length === 0
          ? "Worldwide"
          : shown.slice(0, 5).join(", ") + (places.length > 5 ? ` and ${places.length - 5} more` : "");
      return build(
        "Himalayas",
        { url: j.applicationLink, title: j.title, company: j.companyName, excerpt: j.excerpt, postedAt: Number(j.pubDate) * 1000 },
        location,
        { remote: true, worldwide: places.length === 0, armenia },
        texts(j.categories)
      );
    })
  );
}

function jobicy(keyword: string) {
  const query = new URLSearchParams({ count: "100", tag: keyword });
  return load(`https://jobicy.com/api/jobs?${query}`, HOUR, (body) =>
    list((body as Raw)?.jobs).map((j) => {
      const geo = plain(j.jobGeo, 190);
      return build(
        "Jobicy",
        { url: j.url, title: j.jobTitle, company: j.companyName, excerpt: j.jobExcerpt, postedAt: Date.parse(String(j.pubDate)) },
        geo,
        { remote: true, worldwide: /anywhere|worldwide/i.test(geo), armenia: /armenia/i.test(geo) },
        texts(j.jobIndustry)
      );
    })
  );
}

const remoteOk = () =>
  load("https://remoteok.com/api", 3 * HOUR, (body) =>
    list(body).map((j) => {
      const location = plain(j.location, 190);
      return build(
        "Remote OK",
        { url: j.url, title: j.position, company: j.company, excerpt: j.description, postedAt: Number(j.epoch) * 1000 },
        location || "Location not stated",
        { remote: true, worldwide: /anywhere|worldwide/i.test(location), armenia: /armenia/i.test(location) }
      );
    })
  );

const arbeitnow = () =>
  load("https://www.arbeitnow.com/api/job-board-api", HOUR, (body) =>
    list((body as Raw)?.data).map((j) =>
      build(
        "Arbeitnow",
        { url: j.url, title: j.title, company: j.company_name, excerpt: j.description, postedAt: Number(j.created_at) * 1000 },
        plain(j.location, 190),
        // Its "remote" jobs are tied to a city, so they never count as worldwide
        { remote: j.remote === true, worldwide: false, armenia: /armenia|yerevan/i.test(String(j.location)) }
      )
    )
  );

const OPTION_TESTS: Record<JobOption, (job: FoundJob) => boolean> = {
  armenia: (job) => job.armenia,
  remote: (job) => job.remote,
  onsite: (job) => !job.remote,
  worldwide: (job) => job.remote && job.worldwide,
};

export interface JobResults {
  jobs: FoundJob[];
  /** Sources that could not be reached. */
  unavailable: JobSource[];
}

/** Finds jobs matching any keyword and any selected option; title matches first, then newest. */
export async function findJobs({ keywords, options }: JobSearch): Promise<JobResults> {
  const wants = (...values: JobOption[]) => values.some((v) => options.includes(v));
  const requests: { source: JobSource; keyword: string; jobs: Promise<FoundJob[]> }[] = [];
  const add = (source: JobSource, keyword: string, jobs: Promise<FoundJob[]>) =>
    requests.push({ source, keyword, jobs });

  for (const keyword of keywords) {
    if (wants("remote")) add("Himalayas", keyword, himalayas(keyword, {}));
    if (wants("armenia")) {
      add("Himalayas", keyword, himalayas(keyword, { country: "AM", exclude_worldwide: "true" }));
    }
    if (wants("worldwide")) add("Himalayas", keyword, himalayas(keyword, { worldwide: "true" }));
    if (wants("armenia", "remote", "worldwide")) {
      // Jobicy needs 2 characters or more and rejects some symbols
      const tag = keyword.replace(/[^\p{L}\p{N}+#.\s-]/gu, " ").trim();
      if (tag.length >= 2) add("Jobicy", keyword, jobicy(tag));
      add("Remote OK", keyword, remoteOk());
    }
    if (wants("armenia", "remote", "onsite")) add("Arbeitnow", keyword, arbeitnow());
  }

  const settled = await Promise.allSettled(requests.map((r) => r.jobs));
  const inTitle = (job: FoundJob) => keywords.some((k) => matchesKeyword(k, job.title));
  const found = new Map<string, FoundJob>();
  const unavailable = new Set<JobSource>();

  settled.forEach((result, i) => {
    const { source, keyword } = requests[i];
    if (result.status === "rejected") {
      console.error(`Job source ${source} failed:`, result.reason);
      unavailable.add(source);
      return;
    }
    for (const job of result.value) {
      if (!matchesKeyword(keyword, job.searchText)) continue;
      if (!options.some((option) => OPTION_TESTS[option](job))) continue;
      const key = `${job.title}|${job.company}`.toLowerCase();
      if (!found.has(key)) found.set(key, job);
    }
  });

  return {
    jobs: [...found.values()].sort(
      (a, b) => Number(inTitle(b)) - Number(inTitle(a)) || b.postedAt - a.postedAt
    ),
    unavailable: [...unavailable],
  };
}
