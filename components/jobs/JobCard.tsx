import type { ExternalJob } from "@/lib/jobs/search";
import ApplyButton from "./ApplyButton";

interface Props {
  job: ExternalJob;
  excerpt?: string;
  postedAt?: Date;
  appliedAt: Date | null;
}

const formatDate = (date: Date) => date.toLocaleDateString("en-GB");

export default function JobCard({ job, excerpt, postedAt, appliedAt }: Props) {
  return (
    <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8">
      <h2 className="font-semibold text-xl break-words">{job.title}</h2>
      <p className="text-[var(--accent)] font-medium mb-1">{job.company}</p>
      <p className="text-sm text-[var(--txt3)] mb-3">
        {[job.location, postedAt && `Posted ${formatDate(postedAt)}`].filter(Boolean).join(" • ")}
      </p>
      {excerpt && <p className="text-sm text-[var(--txt2)] leading-relaxed break-words mb-4">{excerpt}</p>}
      <div className="flex flex-wrap items-center gap-4">
        {/* The job boards require a followed link to the original posting */}
        <a
          href={job.url}
          target="_blank"
          rel="noopener"
          className="px-6 py-2.5 border-2 border-[var(--accent)] rounded-xl text-sm font-semibold hover:bg-[var(--accent)] hover:text-white transition-all"
        >
          View on {job.source}
        </a>
        <ApplyButton
          job={{ url: job.url, title: job.title, company: job.company, location: job.location, source: job.source }}
          applied={appliedAt !== null}
        />
        {appliedAt && <span className="text-sm text-green-700">Applied on {formatDate(appliedAt)}</span>}
      </div>
    </div>
  );
}
