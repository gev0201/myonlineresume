import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/layout/PageShell";
import DownloadPdfLink from "@/components/resume/DownloadPdfLink";
import { EmptyState, FilterForm, OccupationFilter, Pagination, RangeFilter, SelectFilter } from "@/components/search/Filters";
import { requireUser } from "@/lib/auth";
import { getGrades, getOccupations } from "@/lib/dictionaries";
import { readParams, searchCandidates, type Candidate, type SearchParams } from "@/lib/search";
import { GENDERS, MARITAL_STATUSES, labelOf } from "@/lib/types";

export const metadata: Metadata = { title: "Find Candidate — MyOnlineResume.am" };

function experienceLabel(months: number): string {
  if (months < 12) return months === 0 ? "No experience listed" : "Less than 1 year of experience";
  const years = Math.floor(months / 12);
  return `${years} year${years === 1 ? "" : "s"} of experience`;
}

const details = (c: Candidate) =>
  [
    experienceLabel(c.experienceMonths),
    c.age !== null && `Age ${c.age}`,
    labelOf(GENDERS, c.gender),
    labelOf(MARITAL_STATUSES, c.maritalStatus),
  ]
    .filter(Boolean)
    .join(" • ");

export default async function CandidatesPage({ searchParams }: { searchParams: SearchParams }) {
  await requireUser("recruiter");
  const params = await readParams(searchParams);
  const [occupations, grades, results] = await Promise.all([
    getOccupations(),
    getGrades(),
    searchCandidates(params),
  ]);

  return (
    <PageShell title="Find Candidate" subtitle={`${results.total} candidate${results.total === 1 ? "" : "s"} found`}>
      <FilterForm action="/candidates">
        <OccupationFilter value={params.occupation} occupations={occupations} />
        <SelectFilter
          label="Grade / Seniority"
          name="grade"
          value={params.grade}
          options={grades.map((g) => ({ value: g.id, label: g.name }))}
        />
        <RangeFilter label="Years of experience" minName="minExp" maxName="maxExp" params={params} />
        <RangeFilter label="Age" minName="minAge" maxName="maxAge" params={params} />
        <SelectFilter label="Gender" name="gender" value={params.gender} options={GENDERS} />
        <SelectFilter label="Marital status" name="maritalStatus" value={params.maritalStatus} options={MARITAL_STATUSES} />
      </FilterForm>

      {results.rows.length === 0 ? (
        <EmptyState>No candidates match your search.</EmptyState>
      ) : (
        <div className="grid sm:grid-cols-2 gap-6">
          {results.rows.map((c) => (
            <div key={c.id} className="bg-white border-2 border-[var(--border)] rounded-3xl p-8">
              <h2 className="font-semibold text-xl">{c.firstName} {c.lastName}</h2>
              <p className="text-[var(--accent)] font-medium mb-1">
                {[c.occupation, c.grade].filter(Boolean).join(" • ")}
              </p>
              <p className="text-sm text-[var(--txt2)] mb-4">{details(c)}</p>
              <div className="flex flex-wrap gap-2">
                {c.resumes.map((r) => (
                  <span key={r.slug} className="flex flex-wrap gap-2">
                  <Link
                    href={`/${r.slug}`}
                    className="px-4 py-2 border-2 border-[var(--border)] rounded-xl text-sm font-semibold hover:bg-[var(--bg2)] transition-all"
                  >
                    {r.title}
                  </Link>
                  <DownloadPdfLink slug={r.slug} title={r.title} />
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination action="/candidates" params={params} page={results.page} total={results.total} />
    </PageShell>
  );
}
