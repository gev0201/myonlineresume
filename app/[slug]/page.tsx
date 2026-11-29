import { cache } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import pool from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { getSkillLevels } from '@/lib/dictionaries';
import type { Education, Experience, Skill, Visibility } from '@/lib/types';

interface ResumeView {
  Id: number;
  UserId: number;
  FirstName: string;
  LastName: string;
  Email: string;
  Phone: string;
  Address: string | null;
  Title: string;
  Visibility: Visibility;
  Summary: string | null;
  Experience: Experience[];
  Education: Education[];
  Skills: Skill[];
  Certificates: string | null;
  Hobbies: string | null;
}

/** Loads a resume the visitor may see; private resumes exist only for their owner. */
const getResume = cache(async (slug: string) => {
  const user = await getCurrentUser();
  const { rows } = await pool.query<ResumeView>(
    `SELECT r."Id", r."UserId", u."FirstName", u."LastName", u."Email", u."Phone", u."Address",
            r."Title", r."Visibility", r."Summary", r."Experience", r."Education", r."Skills",
            r."Certificates", r."Hobbies"
     FROM "Resumes" r
     JOIN "Users" u ON u."Id" = r."UserId"
     WHERE r."Slug" = $1 AND u."IsActive"`,
    [slug]
  );
  const resume = rows[0];
  const isOwner = resume !== undefined && user?.id === resume.UserId;
  if (!resume || (resume.Visibility === 'private' && !isOwner)) return null;
  return { resume, isOwner };
});

async function getResumeLanguages(resumeId: number): Promise<{ Language: string; Level: string }[]> {
  const { rows } = await pool.query(
    `SELECT ld."Language", ll."Level"
     FROM "ResumeLanguages" rl
     JOIN "LanguageDicts" ld ON rl."LanguageId" = ld."Id"
     JOIN "LanguageLevelDict" ll ON rl."LevelId" = ll."Id"
     WHERE rl."ResumeId" = $1
     ORDER BY ld."Id"`,
    [resumeId]
  );
  return rows;
}

export default async function ResumePage({ params }: { params: Promise<{ slug: string }> }) {
  const found = await getResume((await params).slug);
  if (!found) notFound();

  const { resume, isOwner } = found;
  const [skillLevels, languages] = await Promise.all([
    getSkillLevels(),
    getResumeLanguages(resume.Id),
  ]);
  const experience = [...resume.Experience].sort((a, b) => a.Number - b.Number);
  const education = resume.Education;
  const skills = resume.Skills;
  const certificates = (resume.Certificates ?? '').split('\n').filter((c) => c.trim());

  return (
    <>
      <Navbar />
      <main className="min-h-[calc(100vh-73px)] bg-[var(--bg2)] py-16 px-4">
        <div className="max-w-5xl mx-auto">
          {/* Profile Header */}
          <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 md:p-12 shadow-sm mb-6">
            <div className="text-center mb-6">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[var(--amber)] to-[#d4944f] flex items-center justify-center text-white text-3xl font-serif mx-auto mb-4">
                {resume.FirstName.charAt(0)}
                {resume.LastName.charAt(0)}
              </div>
              <h1 className="font-serif text-4xl md:text-5xl tracking-tight mb-2">
                {resume.FirstName} {resume.LastName}
              </h1>
              {resume.Address && (
                <p className="text-[var(--txt2)] text-lg mb-2">📍 {resume.Address}</p>
              )}
              <div className="flex flex-wrap justify-center gap-4 text-sm text-[var(--txt2)] mb-4">
                <span>✉️ {resume.Email}</span>
                <span>📞 {resume.Phone}</span>
              </div>
              {isOwner && (
                <Link
                  href={`/my-resumes/${resume.Id}`}
                  className="inline-block bg-[var(--accent)] text-white px-6 py-2.5 rounded-xl hover:opacity-85 transition-all text-sm font-semibold"
                >
                  ✏️ Edit Resume
                </Link>
              )}
            </div>
          </div>

          {/* Professional Summary */}
          {resume.Summary && (
            <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 shadow-sm mb-6">
              <h2 className="font-serif text-2xl mb-4">Professional Summary</h2>
              <p className="text-[var(--txt2)] leading-relaxed whitespace-pre-wrap">
                {resume.Summary}
              </p>
            </div>
          )}

          {/* Work Experience */}
          {experience.length > 0 && (
            <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 shadow-sm mb-6">
              <h2 className="font-serif text-2xl mb-6">Work Experience</h2>
              <div className="space-y-6">
                {experience.map((exp, index) => (
                  <div key={index} className="border-l-4 border-[var(--amber)] pl-6 pb-6 last:pb-0">
                    <h3 className="text-xl font-semibold text-[var(--txt)] mb-1">
                      {exp.Role}
                    </h3>
                    <p className="text-[var(--accent)] font-medium mb-2">{exp.Company}</p>
                    <p className="text-sm text-[var(--txt2)] mb-3">
                      {exp.StartFrom} - {exp.Till || 'Present'}
                    </p>
                    {exp.Responsibilities && exp.Responsibilities.length > 0 && (
                      <ul className="list-disc list-inside space-y-1 text-[var(--txt2)]">
                        {exp.Responsibilities.map((resp: string, i: number) => (
                          <li key={i}>{resp}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Education */}
          {education.length > 0 && (
            <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 shadow-sm mb-6">
              <h2 className="font-serif text-2xl mb-6">Education</h2>
              <div className="space-y-6">
                {education.map((edu, index) => (
                  <div key={index} className="border-l-4 border-[var(--amber)] pl-6">
                    <h3 className="text-xl font-semibold text-[var(--txt)] mb-1">
                      {edu.Occupation}
                    </h3>
                    <p className="text-[var(--accent)] font-medium mb-2">
                      {edu.EducInstitution}
                    </p>
                    <p className="text-sm text-[var(--txt2)]">
                      📍 {edu.Place} • {edu.From} - {edu.Till}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Skills */}
          {skills.length > 0 && (
            <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 shadow-sm mb-6">
              <h2 className="font-serif text-2xl mb-6">Skills</h2>
              <div className="flex flex-wrap gap-3">
                {skills.map((skill, index) => {
                  const skillName = Object.keys(skill)[0];
                  const levelId = skill[skillName];
                  const levelName =
                    skillLevels.find((l) => l.id === levelId)?.name ?? `Level ${levelId}`;
                  return (
                    <div
                      key={index}
                      className="bg-[var(--bg2)] px-4 py-2 rounded-xl border-2 border-[var(--border)]"
                    >
                      <span className="font-medium">{skillName}</span>
                      <span className="text-[var(--txt2)] text-sm ml-2">
                        ({levelName})
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Certificates */}
          {certificates.length > 0 && (
            <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 shadow-sm mb-6">
              <h2 className="font-serif text-2xl mb-6">Certificates & Certifications</h2>
              <ul className="space-y-2">
                {certificates.map((cert: string, index: number) => (
                  <li key={index} className="flex items-start gap-3">
                    <span className="text-[var(--amber)] mt-1">🏆</span>
                    <span className="text-[var(--txt2)]">{cert}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Languages */}
          {languages.length > 0 && (
            <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 shadow-sm mb-6">
              <h2 className="font-serif text-2xl mb-6">Languages</h2>
              <div className="grid md:grid-cols-2 gap-4">
                {languages.map((lang, index) => (
                  <div
                    key={index}
                    className="flex justify-between items-center bg-[var(--bg2)] px-4 py-3 rounded-xl border-2 border-[var(--border)]"
                  >
                    <span className="font-medium text-[var(--txt)]">{lang.Language}</span>
                    <span className="text-sm text-[var(--txt2)] bg-white px-3 py-1 rounded-lg">
                      {lang.Level}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Hobbies */}
          {resume.Hobbies && (
            <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 shadow-sm mb-6">
              <h2 className="font-serif text-2xl mb-4">Hobbies & Interests</h2>
              <p className="text-[var(--txt2)] leading-relaxed whitespace-pre-wrap">
                {resume.Hobbies}
              </p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const found = await getResume((await params).slug);
  if (!found) return { title: 'Resume Not Found — MyOnlineResume.am' };

  const { resume } = found;
  return {
    title: `${resume.FirstName} ${resume.LastName} — MyOnlineResume.am`,
    description: `View the resume of ${resume.FirstName} ${resume.LastName} on MyOnlineResume.am`,
    // Only resumes the owner listed publicly may appear in search engines
    robots: resume.Visibility === 'public' ? undefined : { index: false },
  };
}
