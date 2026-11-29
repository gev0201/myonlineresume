"use client";

import { Plus, Trash2 } from "lucide-react";
import type { DictItem, ResumeLanguage } from "@/lib/types";

interface LanguagesSectionProps {
  availableLanguages: DictItem[];
  availableLevels: DictItem[];
  languages: ResumeLanguage[];
  setLanguages: (languages: ResumeLanguage[]) => void;
}

export default function LanguagesSection({
  availableLanguages,
  availableLevels,
  languages,
  setLanguages,
}: LanguagesSectionProps) {
  const unused = availableLanguages.filter((a) => !languages.some((l) => l.LanguageId === a.id));
  const canAdd = languages.length < 6 && unused.length > 0;

  const addLanguage = () => {
    if (!canAdd) return;
    setLanguages([...languages, { LanguageId: unused[0].id, LevelId: availableLevels[0].id }]);
  };

  const removeLanguage = (index: number) => {
    const updated = languages.filter((_, i) => i !== index);
    setLanguages(updated);
  };

  const updateLanguage = (index: number, field: keyof ResumeLanguage, value: number) => {
    setLanguages(languages.map((l, i) => (i === index ? { ...l, [field]: value } : l)));
  };

  return (
    <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="font-serif text-2xl">Languages</h2>
        <button
          onClick={addLanguage}
          disabled={!canAdd}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all text-sm font-semibold ${
            !canAdd
              ? "bg-gray-300 text-gray-500 cursor-not-allowed"
              : "bg-[var(--accent)] text-white hover:opacity-85"
          }`}
        >
          <Plus size={18} />
          Add Language {languages.length > 0 && `(${languages.length}/6)`}
        </button>
      </div>

      <div className="space-y-4">
        {languages.length === 0 ? (
          <p className="text-[var(--txt2)] text-center py-8">
            No languages added yet. Click &ldquo;Add Language&rdquo; to get started.
          </p>
        ) : (
          languages.map((lang, index) => (
            <div
              key={index}
              className="border-2 border-[var(--border)] rounded-2xl p-6 relative"
            >
              {/* Remove button */}
              <button
                onClick={() => removeLanguage(index)}
                className="absolute top-4 right-4 p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                title="Remove language"
              >
                <Trash2 size={18} />
              </button>

              <div className="grid md:grid-cols-2 gap-4 pr-12">
                {/* Language Select */}
                <div>
                  <label className="block text-sm font-medium text-[var(--txt2)] mb-2">
                    Language
                  </label>
                  <select
                    value={lang.LanguageId}
                    onChange={(e) =>
                      updateLanguage(index, "LanguageId", parseInt(e.target.value))
                    }
                    className="w-full px-4 py-2 border-2 border-[var(--border)] rounded-xl focus:outline-none focus:border-[var(--accent)]"
                  >
                    {availableLanguages
                      .filter((a) => a.id === lang.LanguageId || unused.includes(a))
                      .map((language) => (
                      <option key={language.id} value={language.id}>
                        {language.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Level Select */}
                <div>
                  <label className="block text-sm font-medium text-[var(--txt2)] mb-2">
                    Proficiency Level
                  </label>
                  <select
                    value={lang.LevelId}
                    onChange={(e) =>
                      updateLanguage(index, "LevelId", parseInt(e.target.value))
                    }
                    className="w-full px-4 py-2 border-2 border-[var(--border)] rounded-xl focus:outline-none focus:border-[var(--accent)]"
                  >
                    {availableLevels.map((level) => (
                      <option key={level.id} value={level.id}>
                        {level.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {languages.length >= 6 && (
        <p className="text-sm text-[var(--txt2)] mt-4 text-center">
          Maximum of 6 languages reached
        </p>
      )}
    </div>
  );
}
