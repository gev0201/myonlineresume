import type { ReactNode } from "react";
import Link from "next/link";
import { Field, OccupationOptions, fieldClass } from "@/components/ui/Field";
import type { Occupation } from "@/lib/types";
import { PAGE_SIZE } from "@/lib/search";

/** Plain GET form, so filters live in the URL and work without JavaScript. */
export function FilterForm({ action, children }: { action: string; children: ReactNode }) {
  return (
    <form action={action} className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 mb-6">
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">{children}</div>
      <div className="flex justify-end gap-4 mt-6">
        <Link
          href={action}
          className="px-6 py-2.5 border-2 border-[var(--border)] rounded-xl text-sm font-semibold hover:bg-[var(--bg2)] transition-all"
        >
          Clear
        </Link>
        <button
          type="submit"
          className="px-6 py-2.5 bg-[var(--accent)] text-white rounded-xl text-sm font-semibold hover:opacity-85 transition-all"
        >
          Search
        </button>
      </div>
    </form>
  );
}

export function SelectFilter({
  label,
  name,
  value,
  options,
}: {
  label: string;
  name: string;
  value?: string;
  options: { value: string | number; label: string }[];
}) {
  return (
    <Field label={label}>
      <select key={value ?? ""} name={name} defaultValue={value ?? ""} className={fieldClass()}>
        <option value="">Any</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function OccupationFilter({ value, occupations }: { value?: string; occupations: Occupation[] }) {
  return (
    <Field label="Occupation / Profession">
      <select key={value ?? ""} name="occupation" defaultValue={value ?? ""} className={fieldClass()}>
        <option value="">Any</option>
        <OccupationOptions occupations={occupations} />
      </select>
    </Field>
  );
}

export function RangeFilter({
  label,
  minName,
  maxName,
  params,
}: {
  label: string;
  minName: string;
  maxName: string;
  params: Record<string, string>;
}) {
  return (
    <fieldset>
      <legend className="text-xs font-medium text-[var(--txt2)] mb-1.5 uppercase tracking-wide">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        {[minName, maxName].map((name, i) => (
          <input
            key={`${name}-${params[name] ?? ""}`}
            type="number"
            min={0}
            max={100}
            name={name}
            aria-label={`${label} ${i === 0 ? "from" : "to"}`}
            defaultValue={params[name] ?? ""}
            placeholder={i === 0 ? "From" : "To"}
            className={fieldClass()}
          />
        ))}
      </div>
    </fieldset>
  );
}

export function Pagination({
  action,
  params,
  page,
  total,
}: {
  action: string;
  params: Record<string, string> | [string, string][];
  page: number;
  total: number;
}) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) return null;
  const href = (p: number) => {
    const query = new URLSearchParams(params);
    query.set("page", String(p));
    return `${action}?${query}`;
  };
  const linkClass =
    "px-6 py-2.5 border-2 border-[var(--border)] bg-white rounded-xl text-sm font-semibold hover:bg-[var(--bg2)] transition-all";
  return (
    <div className="flex items-center justify-center gap-4 mt-8">
      {page > 1 && <Link href={href(page - 1)} className={linkClass}>Previous</Link>}
      <span className="text-sm text-[var(--txt2)]">Page {page} of {pages}</span>
      {page < pages && <Link href={href(page + 1)} className={linkClass}>Next</Link>}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 text-center text-[var(--txt2)]">
      {children}
    </div>
  );
}
