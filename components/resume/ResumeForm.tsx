"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, OccupationOptions } from "@/components/ui/Field";
import { callApi, messageOf } from "@/lib/api";
import { VISIBILITIES, type DictItem, type Occupation, type ResumeData, type Visibility } from "@/lib/types";
import CertificatesSection from "./CertificatesSection";
import EducationSection from "./EducationSection";
import ExperienceSection from "./ExperienceSection";
import LanguagesSection from "./LanguagesSection";
import SkillsSection from "./SkillsSection";

const inputClass =
  "w-full px-4 py-3 border-2 border-[var(--border)] rounded-xl focus:outline-none focus:border-[var(--accent)] bg-white";
const labelClass = "block text-sm font-medium text-[var(--txt2)] mb-2";
const cardClass = "bg-white border-2 border-[var(--border)] rounded-3xl p-8";

interface Props {
  /** Present when editing; absent when building a new resume. */
  resumeId?: number;
  initial: ResumeData;
  occupations: Occupation[];
  languages: DictItem[];
  languageLevels: DictItem[];
  skillLevels: DictItem[];
}

export default function ResumeForm({
  resumeId,
  initial,
  occupations,
  languages,
  languageLevels,
  skillLevels,
}: Props) {
  const router = useRouter();
  const [resume, setResume] = useState(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof ResumeData>(key: K) => (value: ResumeData[K]) =>
    setResume((prev) => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    setError("");
    setSaving(true);
    const result = resumeId
      ? await callApi(`/api/resumes/${resumeId}`, "PUT", resume)
      : await callApi("/api/resumes", "POST", resume);
    setSaving(false);

    if (result.success) {
      router.push("/my-resumes");
      router.refresh();
    } else {
      setError(messageOf(result));
    }
  };

  return (
    <div className="space-y-6">
      <div className={cardClass}>
        <h2 className="font-serif text-2xl mb-6">Resume Details</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <label className="block md:col-span-2">
            <span className={labelClass}>Title</span>
            <input
              type="text"
              value={resume.title}
              onChange={(e) => set("title")(e.target.value)}
              maxLength={150}
              placeholder="e.g., QA Lead resume"
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Occupation</span>
            <select
              value={resume.occupationId ?? ""}
              onChange={(e) => set("occupationId")(e.target.value ? Number(e.target.value) : null)}
              className={inputClass}
            >
              <option value="">Not specified</option>
              <OccupationOptions occupations={occupations} />
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>Who can see this resume</span>
            <select
              value={resume.visibility}
              onChange={(e) => set("visibility")(e.target.value as Visibility)}
              className={inputClass}
            >
              {VISIBILITIES.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-xs text-[var(--txt3)] mt-4">
          Your name, email, phone and address come from your account and are shown to everyone who can see the
          resume.{" "}
          <Link href="/account/settings" className="underline underline-offset-2 hover:text-[var(--amber)]">
            Edit them in Settings
          </Link>
        </p>
      </div>

      <div className={cardClass}>
        <h2 className="font-serif text-2xl mb-6">Professional Summary</h2>
        <textarea
          aria-label="Professional summary"
          value={resume.summary}
          onChange={(e) => set("summary")(e.target.value)}
          placeholder="Write a brief summary about yourself..."
          rows={6}
          maxLength={5000}
          className={`${inputClass} resize-none`}
        />
      </div>

      <ExperienceSection experience={resume.experience} setExperience={set("experience")} />
      <EducationSection education={resume.education} setEducation={set("education")} />
      <SkillsSection skillLevels={skillLevels} skills={resume.skills} setSkills={set("skills")} />
      <CertificatesSection certificates={resume.certificates} setCertificates={set("certificates")} />
      <LanguagesSection
        availableLanguages={languages}
        availableLevels={languageLevels}
        languages={resume.languages}
        setLanguages={set("languages")}
      />

      <div className={cardClass}>
        <h2 className="font-serif text-2xl mb-6">Hobbies & Interests</h2>
        <textarea
          aria-label="Hobbies and interests"
          value={resume.hobbies}
          onChange={(e) => set("hobbies")(e.target.value)}
          placeholder="Your hobbies and interests..."
          rows={4}
          maxLength={2000}
          className={`${inputClass} resize-none`}
        />
      </div>

      {error && <Alert kind="error">{error}</Alert>}

      <div className="flex justify-end gap-4">
        <button
          onClick={() => router.push("/my-resumes")}
          className="px-8 py-3 border-2 border-[var(--border)] rounded-xl font-semibold hover:bg-[var(--bg2)] transition-all"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className={`px-8 py-3 rounded-xl font-semibold text-white transition-all ${
            saving ? "bg-gray-400 cursor-not-allowed" : "bg-[var(--accent)] hover:opacity-85"
          }`}
        >
          {saving ? "Saving..." : "Save Resume"}
        </button>
      </div>
    </div>
  );
}
