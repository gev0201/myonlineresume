import type { Metadata } from "next";
import JobCard from "@/components/jobs/JobCard";
import JobSearchForm from "@/components/jobs/JobSearchForm";
import SiteLinks from "@/components/jobs/SiteLinks";
import PageShell from "@/components/layout/PageShell";
import { EmptyState, Pagination } from "@/components/search/Filters";
import { Alert } from "@/components/ui/Field";
import { requireUser } from "@/lib/auth";
import { listApplications } from "@/lib/jobs/applications";
import { JOB_OPTIONS, parseKeywords, toQuery, validateSearch, type JobSearch } from "@/lib/jobs/search";
import { findJobs } from "@/lib/jobs/sources";
import { PAGE_SIZE, type SearchParams } from "@/lib/search";

export const metadata: Metadata = { title: "Search Job — MyOnlineResume.am" };

const all = (value: string | string[] | undefined) => (value === undefined ? [] : [value].flat());

async function Results({ search, page, userId }: { search: JobSearch; page: number; userId: number }) {
  const [{ jobs, unavailable }, applications] = await Promise.all([findJobs(search), listApplications(userId)]);
  const appliedAt = new Map(applications.map((a) => [a.url, a.appliedAt]));
  const pages = Math.max(1, Math.ceil(jobs.length / PAGE_SIZE));
  const current = Math.min(Math.max(1, page), pages);

  return (
    <>
      <h2 className="font-serif text-2xl mb-4">
        {jobs.length} {jobs.length === 1 ? "vacancy" : "vacancies"} found
      </h2>
      {unavailable.length > 0 && (
        <div className="mb-4">
          <Alert kind="warning">Some sources did not respond: {unavailable.join(", ")}. Results may be incomplete.</Alert>
        </div>
      )}
      {jobs.length === 0 ? (
        <EmptyState>No live vacancies match your search. Try the job sites below or another keyword.</EmptyState>
      ) : (
        <div className="space-y-6">
          {jobs.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map((job) => (
            <JobCard
              key={job.url}
              job={job}
              excerpt={job.excerpt}
              postedAt={job.postedAt ? new Date(job.postedAt) : undefined}
              appliedAt={appliedAt.get(job.url) ?? null}
            />
          ))}
        </div>
      )}
      <Pagination action="/jobs" params={toQuery(search)} page={current} total={jobs.length} />
    </>
  );
}

export default async function JobsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser("candidate");
  const params = await searchParams;
  const selected = all(params.option);
  const search: JobSearch = {
    keywords: parseKeywords(all(params.keyword)),
    options: JOB_OPTIONS.map((o) => o.value).filter((o) => selected.includes(o)),
  };
  const started = params.keyword !== undefined || params.option !== undefined;
  const problem = started ? validateSearch(search) : null;
  const valid = started && !problem;

  return (
    <PageShell title="Search Job" subtitle="Find vacancies in Armenia and worldwide">
      {/* The key resets the form when the URL changes, e.g. with the back button */}
      <JobSearchForm key={JSON.stringify(search)} initial={search} />
      {problem && <Alert kind="error">{problem}</Alert>}
      {valid && <Results search={search} page={Number(all(params.page)[0]) || 1} userId={user.id} />}
      <SiteLinks search={valid ? search : null} />
    </PageShell>
  );
}
