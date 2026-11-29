import Link from "next/link";
import { ExternalLink } from "lucide-react";
import type { JobSearch } from "@/lib/jobs/search";
import { JOB_SITES } from "@/lib/jobs/sites";

const linkClass =
  "flex items-center gap-1.5 px-3 py-1.5 border-2 border-[var(--border)] rounded-xl text-sm font-medium hover:border-[var(--amber)] transition-all max-w-full";

/** Links to job sites; with a search, they open the results for each keyword. */
export default function SiteLinks({ search }: { search: JobSearch | null }) {
  const sites = search
    ? JOB_SITES.filter((site) => site.options.some((o) => search.options.includes(o)))
    : JOB_SITES;

  return (
    <section className="mt-10">
      <h2 className="font-serif text-2xl mb-2">{search ? "Search on job sites" : "Job sites"}</h2>
      <p className="text-sm text-[var(--txt2)] mb-4">
        These sites open in a new tab{search && ", already searching for your keyword where the site supports it"}.{" "}
        Applied on one of them? Add the job in{" "}
        <Link href="/applied" className="underline underline-offset-2 hover:text-[var(--amber)]">
          Applied By Me
        </Link>
        .
      </p>
      <div className="grid sm:grid-cols-2 gap-4">
        {sites.map((site) => (
          <div key={site.name} className="bg-white border-2 border-[var(--border)] rounded-2xl p-6">
            <h3 className="font-semibold">{site.name}</h3>
            <p className="text-xs text-[var(--txt3)] mb-3">{site.description}</p>
            <div className="flex flex-wrap gap-2">
              {search && site.search ? (
                search.keywords.map((keyword) => (
                  <a key={keyword} href={site.search!(keyword)} target="_blank" rel="noopener" className={linkClass}>
                    <span className="break-all">{keyword}</span> <ExternalLink size={14} className="flex-shrink-0" />
                  </a>
                ))
              ) : (
                <a href={site.home} target="_blank" rel="noopener" className={linkClass}>
                  Open site <ExternalLink size={14} />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
