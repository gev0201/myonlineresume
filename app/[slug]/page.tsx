import { notFound } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import DownloadPdfLink from '@/components/resume/DownloadPdfLink';
import { getResume, getResumeContent } from '@/lib/resumeView';

export default async function ResumePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = await getResume(slug);
  if (!found) notFound();

  const { resume, isOwner, isSignedIn } = found;
  const { experience, education, skills, certificates, languages } = await getResumeContent(resume);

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
              <div className="flex flex-wrap justify-center gap-3">
                {isOwner && (
                  <Link
                    href={`/my-resumes/${resume.Id}`}
                    className="inline-block bg-[var(--accent)] text-white px-6 py-2.5 rounded-xl hover:opacity-85 transition-all text-sm font-semibold"
                  >
                    ✏️ Edit Resume
                  </Link>
                )}
                {isSignedIn && <DownloadPdfLink slug={slug} title={resume.Title} />}
              </div>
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
                {skills.map((skill, index) => (
                    <div
                      key={index}
                      className="bg-[var(--bg2)] px-4 py-2 rounded-xl border-2 border-[var(--border)]"
                    >
                      <span className="font-medium">{skill.name}</span>
                      <span className="text-[var(--txt2)] text-sm ml-2">
                        ({skill.level})
                      </span>
                    </div>
                ))}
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
