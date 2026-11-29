"use client";

import { useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Alert, fieldClass } from "@/components/ui/Field";
import {
  JOB_OPTIONS,
  MAX_KEYWORDS,
  MAX_KEYWORD_LENGTH,
  parseKeywords,
  toQuery,
  validateSearch,
  type JobOption,
  type JobSearch,
} from "@/lib/jobs/search";

export default function JobSearchForm({ initial }: { initial: JobSearch }) {
  const router = useRouter();
  const [isSearching, startSearch] = useTransition();
  const [keywords, setKeywords] = useState(initial.keywords);
  const [options, setOptions] = useState<JobOption[]>(initial.options);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  const full = keywords.length >= MAX_KEYWORDS;
  const allSelected = options.length === JOB_OPTIONS.length;

  /** Adds the typed text as keywords; returns the new list, or null when it exceeds the limit. */
  const commitDraft = (): string[] | null => {
    const next = parseKeywords([...keywords, draft]);
    if (next.length > MAX_KEYWORDS) {
      setError(`You can search for up to ${MAX_KEYWORDS} keywords at once.`);
      return null;
    }
    setKeywords(next);
    setDraft("");
    setError("");
    return next;
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "," || e.key === ";" || (e.key === "Enter" && draft.trim())) {
      e.preventDefault();
      commitDraft();
    } else if (e.key === "Backspace" && !draft) {
      setKeywords(keywords.slice(0, -1));
    }
  };

  const toggle = (option: JobOption) => {
    setError("");
    setOptions(options.includes(option) ? options.filter((o) => o !== option) : [...options, option]);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next = commitDraft();
    if (!next) return;
    const search = { keywords: next, options };
    const problem = validateSearch(search);
    if (problem) {
      setError(problem);
      return;
    }
    startSearch(() => router.push(`/jobs?${new URLSearchParams(toQuery(search))}`));
  };

  const optionClass = (active: boolean) =>
    `flex items-center gap-2 px-4 py-2.5 border-2 rounded-xl text-sm font-medium cursor-pointer transition-all ${
      active ? "border-[var(--accent)] bg-[var(--bg2)]" : "border-[var(--border)] hover:bg-[var(--bg2)]"
    }`;

  return (
    <form onSubmit={handleSubmit} className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 mb-6 space-y-6">
      {error && <Alert kind="error">{error}</Alert>}

      <div>
        <label htmlFor="job-keyword" className="block text-xs font-medium text-[var(--txt2)] mb-1.5 uppercase tracking-wide">
          Job title or keywords ({keywords.length}/{MAX_KEYWORDS})
        </label>
        {keywords.length > 0 && (
          <ul className="flex flex-wrap gap-2 mb-3">
            {keywords.map((keyword) => (
              <li key={keyword} className="flex items-center gap-2 bg-[var(--bg2)] border-2 border-[var(--border)] rounded-xl px-3 py-1.5 text-sm max-w-full">
                <span className="break-all">{keyword}</span>
                <button
                  type="button"
                  aria-label={`Remove ${keyword}`}
                  onClick={() => { setKeywords(keywords.filter((k) => k !== keyword)); setError(""); }}
                  className="text-[var(--txt3)] hover:text-red-500 transition-colors"
                >
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <input
          id="job-keyword"
          value={draft}
          onChange={(e) => { setDraft(e.target.value); setError(""); }}
          onKeyDown={handleKeyDown}
          disabled={full}
          maxLength={MAX_KEYWORD_LENGTH * 2}
          placeholder={full ? "Maximum reached" : "e.g., QA engineer"}
          autoComplete="off"
          className={fieldClass()}
        />
        <p className="text-xs text-[var(--txt3)] mt-1">
          Press Enter or comma to add another keyword. Jobs matching any of them are shown.
        </p>
      </div>

      <fieldset>
        <legend className="text-xs font-medium text-[var(--txt2)] mb-1.5 uppercase tracking-wide">
          Where (select at least one)
        </legend>
        <div className="flex flex-wrap gap-3">
          {JOB_OPTIONS.map((o) => (
            <label key={o.value} className={optionClass(options.includes(o.value))}>
              <input type="checkbox" checked={options.includes(o.value)} onChange={() => toggle(o.value)} />
              {o.label}
            </label>
          ))}
          <label className={optionClass(allSelected)}>
            <input
              type="checkbox"
              checked={allSelected}
              onChange={() => { setError(""); setOptions(allSelected ? [] : JOB_OPTIONS.map((o) => o.value)); }}
            />
            All options
          </label>
        </div>
      </fieldset>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSearching}
          className={`flex items-center gap-2 px-8 py-3 rounded-xl font-semibold text-white transition-all ${
            isSearching ? "bg-gray-400 cursor-not-allowed" : "bg-[var(--accent)] hover:opacity-85"
          }`}
        >
          <Search size={18} />
          {isSearching ? "Searching..." : "Search"}
        </button>
      </div>
    </form>
  );
}
