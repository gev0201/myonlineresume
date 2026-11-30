import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/layout/PageShell";
import DownloadPdfLink from "@/components/resume/DownloadPdfLink";
import DeleteResumeButton from "@/components/resume/DeleteResumeButton";
import { EmptyState } from "@/components/search/Filters";
import { requireUser } from "@/lib/auth";
import { listOwnResumes } from "@/lib/resumes";
import { MAX_RESUMES, VISIBILITIES, labelOf } from "@/lib/types";

export const metadata: Metadata = { title: "My Resumes — MyOnlineResume.am" };

const buttonClass =
  "px-4 py-2 border-2 border-[var(--border)] rounded-xl text-sm font-semibold hover:bg-[var(--bg2)] transition-all";

export default async function MyResumesPage() {
  const user = await requireUser("candidate");
  const resumes = await listOwnResumes(user.id);

  return (
    <PageShell
      title="My Resumes"
      subtitle={`${resumes.length} of ${MAX_RESUMES} resumes saved`}
      action={
        resumes.length < MAX_RESUMES && (
          <Link
            href="/build-resume"
            className="bg-[var(--accent)] text-white px-6 py-2.5 rounded-xl hover:opacity-85 transition-all text-sm font-semibold"
          >
            Build Resume
          </Link>
        )
      }
    >
      {resumes.length === 0 ? (
        <EmptyState>You have no resumes yet. Build your first one to get started.</EmptyState>
      ) : (
        <div className="space-y-6">
          {resumes.map((r) => (
            <div
              key={r.id}
              className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <h2 className="font-semibold text-xl">{r.title}</h2>
                <p className="text-sm text-[var(--txt2)]">
                  {[r.occupation, labelOf(VISIBILITIES, r.visibility)].filter(Boolean).join(" • ")}
                </p>
                <p className="text-xs text-[var(--txt3)] mt-1">
                  Updated {r.updatedAt.toLocaleDateString("en-GB")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/${r.slug}`} className={buttonClass}>View</Link>
                <Link href={`/my-resumes/${r.id}`} className={buttonClass}>Edit</Link>
                <DownloadPdfLink slug={r.slug} title={r.title} />
                <DeleteResumeButton id={r.id} title={r.title} />
              </div>
            </div>
          ))}
        </div>
      )}
    </PageShell>
  );
}
