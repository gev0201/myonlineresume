"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PATTERN = /^(0[1-9]|1[0-2])\.((?:19|20)\d{2})$/;
const FIRST_YEAR = 1940;

interface Props {
  label: string;
  /** MM.YYYY, or empty. */
  value: string;
  onChange: (value: string) => void;
  /** Earliest selectable month, MM.YYYY. */
  min?: string;
  /** How many years after the current one can be selected. Without it, no future months. */
  futureYears?: number;
  hint?: string;
}

const parse = (value: string | undefined) => {
  const match = PATTERN.exec(value ?? "");
  return match ? { month: Number(match[1]), year: Number(match[2]) } : null;
};

/** Comparable number for a month. */
const order = (date: { month: number; year: number }) => date.year * 12 + date.month;

/** Keeps digits only and inserts the dot: "052020" becomes "05.2020". */
function format(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 6);
  return digits.length > 2 || (digits.length === 2 && text.endsWith("."))
    ? `${digits.slice(0, 2)}.${digits.slice(2)}`
    : digits;
}

export default function MonthPicker({ label, value, onChange, min, futureYears, hint }: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(() => new Date().getFullYear());

  const now = new Date();
  const currentYear = now.getFullYear();
  const lastYear = currentYear + (futureYears ?? 0);
  const last = futureYears === undefined ? { month: now.getMonth() + 1, year: currentYear } : { month: 12, year: lastYear };
  const first = parse(min) ?? { month: 1, year: FIRST_YEAR };
  const selected = parse(value);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        button.current?.focus();
      } else if (root.current?.contains(e.target as Node)) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const clampYear = (y: number) => Math.min(Math.max(y, first.year), lastYear);

  const toggle = () => {
    if (!open) setYear(clampYear(selected?.year ?? currentYear));
    setOpen(!open);
  };

  const choose = (next: string) => {
    onChange(next);
    setOpen(false);
    button.current?.focus();
  };

  let error = "";
  if (value && !selected) error = value.length < 7 ? "" : "Use MM.YYYY, e.g. 05.2020";
  else if (selected && min && order(selected) < order(first)) error = "The end date is before the start date";
  else if (selected && order(selected) > order(last)) error = "This date is too far in the future";

  const years = Array.from({ length: lastYear - first.year + 1 }, (_, i) => lastYear - i);
  const arrowClass = "p-1.5 rounded-lg hover:bg-[var(--bg2)] transition-colors disabled:text-gray-300 disabled:hover:bg-transparent";

  return (
    <div ref={root} className="relative">
      <label htmlFor={id} className="block text-sm font-medium text-[var(--txt2)] mb-2">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(format(e.target.value))}
          placeholder="MM.YYYY"
          aria-invalid={error !== ""}
          className={`w-full pl-4 pr-11 py-2 border-2 rounded-xl focus:outline-none ${
            error ? "border-red-500" : "border-[var(--border)] focus:border-[var(--accent)]"
          }`}
        />
        <button
          ref={button}
          type="button"
          onClick={toggle}
          aria-label={`Choose ${label}`}
          aria-expanded={open}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--txt3)] hover:text-[var(--txt)] transition-colors"
        >
          <Calendar size={18} />
        </button>
      </div>
      {error ? (
        <p className="text-xs text-red-500 mt-1">{error}</p>
      ) : (
        hint && <p className="text-xs text-[var(--txt3)] mt-1">{hint}</p>
      )}

      {open && (
        <div
          role="dialog"
          aria-label={label}
          className="absolute z-20 top-[4.75rem] left-0 w-64 max-w-full bg-white border border-[var(--border)] rounded-2xl shadow-lg p-3"
        >
          <div className="flex items-center justify-between mb-2">
            <button type="button" aria-label="Previous year" disabled={year <= first.year} onClick={() => setYear(year - 1)} className={arrowClass}>
              <ChevronLeft size={18} />
            </button>
            <select
              aria-label="Year"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="px-2 py-1 text-sm font-semibold bg-white border border-[var(--border)] rounded-lg focus:outline-none focus:border-[var(--accent)]"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <button type="button" aria-label="Next year" disabled={year >= lastYear} onClick={() => setYear(year + 1)} className={arrowClass}>
              <ChevronRight size={18} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {MONTHS.map((name, i) => {
              const date = { month: i + 1, year };
              const isSelected = selected !== null && order(selected) === order(date);
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${name} ${year}`}
                  disabled={order(date) < order(first) || order(date) > order(last)}
                  onClick={() => choose(`${String(i + 1).padStart(2, "0")}.${year}`)}
                  className={`py-2 text-sm rounded-lg transition-colors disabled:text-gray-300 disabled:cursor-not-allowed ${
                    isSelected ? "bg-[var(--accent)] text-white" : "enabled:hover:bg-[var(--bg2)]"
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>

          {value && (
            <button
              type="button"
              onClick={() => choose("")}
              className="w-full mt-2 py-1.5 text-sm text-[var(--txt2)] hover:text-[var(--txt)] rounded-lg hover:bg-[var(--bg2)] transition-colors"
            >
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
}
