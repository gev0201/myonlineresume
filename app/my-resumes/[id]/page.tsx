import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageShell from "@/components/layout/PageShell";
import ResumeForm from "@/components/resume/ResumeForm";
import { requireUser } from "@/lib/auth";
import { getLanguageLevels, getLanguages, getOccupations, getSkillLevels } from "@/lib/dictionaries";
import { getOwnResume } from "@/lib/resumes";
import { toRowId } from "@/lib/validation";

export const metadata: Metadata = { title: "Edit Resume — MyOnlineResume.am" };

export default async function EditResumePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("candidate");
  const id = toRowId((await params).id);
  const resume = id && (await getOwnResume(id, user.id));
  if (!id || !resume) notFound();

  const [occupations, languages, languageLevels, skillLevels] = await Promise.all([
    getOccupations(),
    getLanguages(),
    getLanguageLevels(),
    getSkillLevels(),
  ]);

  return (
    <PageShell title="Edit Resume" subtitle={resume.title}>
      <ResumeForm
        resumeId={id}
        initial={resume}
        occupations={occupations}
        languages={languages}
        languageLevels={languageLevels}
        skillLevels={skillLevels}
      />
    </PageShell>
  );
}
