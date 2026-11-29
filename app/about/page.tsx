import type { Metadata } from "next";
import PageShell from "@/components/layout/PageShell";

export const metadata: Metadata = { title: "About Project — MyOnlineResume.am" };

const cardClass = "bg-white border-2 border-[var(--border)] rounded-3xl p-8";

export default function AboutPage() {
  return (
    <PageShell title="About Project" subtitle="What MyOnlineResume.am is and who it is for">
      <div className="space-y-6">
        <div className={cardClass}>
          <h2 className="font-serif text-2xl mb-4">Our mission</h2>
          <p className="text-[var(--txt2)] leading-relaxed">
            MyOnlineResume.am helps job seekers present their experience clearly and helps recruiters find the
            right people for their teams.
          </p>
        </div>
        <div className={cardClass}>
          <h2 className="font-serif text-2xl mb-4">Background</h2>
          <p className="text-[var(--txt2)] leading-relaxed">
            Candidates build and manage up to three resumes, decide who can see each one, search for open jobs
            and keep track of their applications. Recruiters search candidates by occupation, seniority and
            experience.
          </p>
        </div>
        <div className={cardClass}>
          <h2 className="font-serif text-2xl mb-4">Contact</h2>
          <div className="flex items-center gap-4 text-sm text-[var(--txt)]">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[var(--amber)] to-[#d4944f] flex items-center justify-center text-xl flex-shrink-0 shadow-md">
              ✉️
            </div>
            <a href="mailto:hello@myonlineresume.am" className="hover:text-[var(--amber)] transition-colors">
              hello@myonlineresume.am
            </a>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
