import type { Metadata } from "next";
import AddApplicationForm from "@/components/jobs/AddApplicationForm";
import JobCard from "@/components/jobs/JobCard";
import PageShell from "@/components/layout/PageShell";
import { EmptyState, Pagination } from "@/components/search/Filters";
import { requireUser } from "@/lib/auth";
import { listApplications } from "@/lib/jobs/applications";
import { PAGE_SIZE, readParams, type SearchParams } from "@/lib/search";

export const metadata: Metadata = { title: "Applied By Me — MyOnlineResume.am" };

export default async function AppliedPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser("candidate");
  const applications = await listApplications(user.id);
  const pages = Math.max(1, Math.ceil(applications.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number((await readParams(searchParams)).page) || 1), pages);

  return (
    <PageShell title="Applied By Me" subtitle="Jobs you have marked as applied">
      <AddApplicationForm />
      {applications.length === 0 ? (
        <EmptyState>You have not marked any job as applied yet.</EmptyState>
      ) : (
        <div className="space-y-6">
          {applications.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((a) => (
            <JobCard key={a.url} job={a} appliedAt={a.appliedAt} />
          ))}
        </div>
      )}
      <Pagination action="/applied" params={{}} page={page} total={applications.length} />
    </PageShell>
  );
}
