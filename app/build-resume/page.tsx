import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/layout/PageShell";
import ResumeForm from "@/components/resume/ResumeForm";
import { EmptyState } from "@/components/search/Filters";
import { getAccount } from "@/lib/accounts";
import { requireUser } from "@/lib/auth";
import { getLanguageLevels, getLanguages, getOccupations, getSkillLevels } from "@/lib/dictionaries";
import { listOwnResumes } from "@/lib/resumes";
import { MAX_RESUMES } from "@/lib/types";

export const metadata: Metadata = { title: "Build Resume — MyOnlineResume.am" };

export default async function BuildResumePage() {
  const user = await requireUser("candidate");
  const resumes = await listOwnResumes(user.id);

  if (resumes.length >= MAX_RESUMES) {
    return (
      <PageShell title="Build Resume">
        <EmptyState>
          You have saved {MAX_RESUMES} resumes, which is the maximum.{" "}
          <Link href="/my-resumes" className="underline underline-offset-2 hover:text-[var(--amber)]">
            Edit or delete one
          </Link>{" "}
          to continue.
        </EmptyState>
      </PageShell>
    );
  }

  const [account, occupations, languages, languageLevels, skillLevels] = await Promise.all([
    getAccount(user.id),
    getOccupations(),
    getLanguages(),
    getLanguageLevels(),
    getSkillLevels(),
  ]);

  return (
    <PageShell title="Build Resume" subtitle={`Resume ${resumes.length + 1} of ${MAX_RESUMES}`}>
      <ResumeForm
        initial={{
          title: "",
          occupationId: account.occupationId,
          visibility: "private",
          summary: "",
          experience: [],
          education: [],
          skills: [],
          certificates: [],
          languages: [],
          hobbies: "",
        }}
        occupations={occupations}
        languages={languages}
        languageLevels={languageLevels}
        skillLevels={skillLevels}
      />
    </PageShell>
  );
}
