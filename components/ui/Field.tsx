import type { ReactNode } from "react";
import type { Occupation } from "@/lib/types";

export const fieldClass = (error?: string) =>
  `w-full px-4 py-3 border-2 rounded-xl text-sm bg-white focus:outline-none transition-colors ${
    error
      ? "border-red-500 focus:border-red-500"
      : "border-[var(--border)] focus:border-[var(--accent)]"
  }`;

export function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  /** Marks the label with a star. */
  required?: boolean;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-[var(--txt2)] mb-1.5 uppercase tracking-wide">
        {label}
        {required && <span aria-hidden="true" className="text-red-500"> *</span>}
      </span>
      {children}
      {error && <span className="block text-xs text-red-500 mt-1">{error}</span>}
    </label>
  );
}

/** Occupation options grouped by industry, for use inside a select. */
export function OccupationOptions({ occupations }: { occupations: Occupation[] }) {
  const industries = [...new Set(occupations.map((o) => o.industry))];
  return industries.map((industry) => (
    <optgroup key={industry} label={industry}>
      {occupations
        .filter((o) => o.industry === industry)
        .map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
    </optgroup>
  ));
}

export function Alert({ kind, children }: { kind: "error" | "success" | "warning"; children: ReactNode }) {
  const colors = {
    error: "bg-red-50 border-red-200 text-red-700",
    success: "bg-green-50 border-green-200 text-green-700",
    warning: "bg-amber-50 border-amber-200 text-amber-800",
  }[kind];
  return <div role="alert" className={`border px-4 py-3 rounded-xl text-sm ${colors}`}>{children}</div>;
}
