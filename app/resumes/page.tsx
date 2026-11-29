import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/layout/PageShell";
import { EmptyState, FilterForm, OccupationFilter, Pagination, SelectFilter } from "@/components/search/Filters";
import { getIndustries, getOccupations } from "@/lib/dictionaries";
import { readParams, searchPublicResumes, type SearchParams } from "@/lib/search";

export const metadata: Metadata = { title: "Public Resumes — MyOnlineResume.am" };

export default async function PublicResumesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await readParams(searchParams);
  const [industries, occupations, results] = await Promise.all([
    getIndustries(),
    getOccupations(),
    searchPublicResumes(params),
  ]);

  return (
    <PageShell title="Public Resumes" subtitle="Browse resumes that candidates have chosen to share">
      <FilterForm action="/resumes">
        <SelectFilter
          label="Industry / Field"
          name="industry"
          value={params.industry}
          options={industries.map((i) => ({ value: i.id, label: i.name }))}
        />
        <OccupationFilter value={params.occupation} occupations={occupations} />
      </FilterForm>

      {results.rows.length === 0 ? (
        <EmptyState>No public resumes match your search.</EmptyState>
      ) : (
        <div className="grid sm:grid-cols-2 gap-6">
          {results.rows.map((r) => (
            <Link
              key={r.slug}
              href={`/${r.slug}`}
              className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 hover:border-[var(--amber)] hover:shadow-xl transition-all"
            >
              <h2 className="font-semibold text-xl">{r.firstName} {r.lastName}</h2>
              <p className="text-[var(--accent)] font-medium mb-1">{r.title}</p>
              <p className="text-sm text-[var(--txt3)] mb-3">
                {[r.occupation, r.industry].filter(Boolean).join(" • ")}
              </p>
              {r.summary && <p className="text-sm text-[var(--txt2)] leading-relaxed line-clamp-3">{r.summary}</p>}
            </Link>
          ))}
        </div>
      )}
      <Pagination action="/resumes" params={params} page={results.page} total={results.total} />
    </PageShell>
  );
}
