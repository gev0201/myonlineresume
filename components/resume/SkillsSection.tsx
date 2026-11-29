"use client";

import { Plus, Trash2 } from "lucide-react";
import type { DictItem, Skill } from "@/lib/types";

interface Props {
  skillLevels: DictItem[];
  skills: Skill[];
  setSkills: (skills: Skill[]) => void;
}

export default function SkillsSection({ skillLevels, skills, setSkills }: Props) {
  const addSkill = () => {
    setSkills([...skills, { "": skillLevels[0].id }]);
  };

  const removeSkill = (index: number) => {
    setSkills(skills.filter((_, i) => i !== index));
  };

  const updateSkill = (index: number, name: string, levelId: number) => {
    setSkills(skills.map((s, i) => (i === index ? { [name]: levelId } : s)));
  };

  return (
    <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="font-serif text-2xl">Skills</h2>
        <button
          onClick={addSkill}
          className="flex items-center gap-2 px-4 py-2 bg-[var(--accent)] text-white rounded-xl hover:opacity-85 transition-all text-sm font-semibold"
        >
          <Plus size={18} />
          Add Skill
        </button>
      </div>

      <div className="space-y-4">
        {skills.length === 0 ? (
          <p className="text-[var(--txt2)] text-center py-8">
            No skills added yet. Click &ldquo;Add Skill&rdquo; to get started.
          </p>
        ) : (
          skills.map((skill, index) => {
            const skillName = Object.keys(skill)[0];
            const levelId = skill[skillName];

            return (
              <div key={index} className="flex gap-3 items-start">
                <div className="flex-1">
                  <input
                    type="text"
                    value={skillName}
                    onChange={(e) => updateSkill(index, e.target.value, levelId)}
                    placeholder="e.g., Selenium, JUnit, Postman"
                    className="w-full px-4 py-2 border-2 border-[var(--border)] rounded-xl focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="w-48">
                  <select
                    value={levelId}
                    onChange={(e) =>
                      updateSkill(index, skillName, parseInt(e.target.value))
                    }
                    className="w-full px-4 py-2 border-2 border-[var(--border)] rounded-xl focus:outline-none focus:border-[var(--accent)] bg-white"
                  >
                    {skillLevels.map((level) => (
                      <option key={level.id} value={level.id}>
                        {level.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() => removeSkill(index)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  title="Remove skill"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
