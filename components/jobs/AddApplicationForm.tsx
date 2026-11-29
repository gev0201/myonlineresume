"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Alert, Field, fieldClass } from "@/components/ui/Field";
import { callApi, messageOf } from "@/lib/api";

const EMPTY = { title: "", url: "", company: "", location: "" };

/** Records an application made on a site without live results, such as Staff.am. */
export default function AddApplicationForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const bind = (name: keyof typeof EMPTY) => ({
    name,
    value: values[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setValues({ ...values, [name]: e.target.value });
      setError("");
    },
    className: fieldClass(),
  });

  const close = () => {
    setOpen(false);
    setValues(EMPTY);
    setError("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const result = await callApi("/api/applications", "POST", values);
    setSaving(false);
    if (result.success) {
      close();
      router.refresh();
    } else {
      setError(messageOf(result));
    }
  };

  if (!open) {
    return (
      <div className="flex justify-end mb-6">
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[var(--accent)] text-white rounded-xl hover:opacity-85 transition-all text-sm font-semibold"
        >
          <Plus size={18} />
          Add a job
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 mb-6 space-y-4">
      <h2 className="font-serif text-2xl">Add a job you applied to</h2>
      {error && <Alert kind="error">{error}</Alert>}
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Job title">
          <input {...bind("title")} maxLength={190} placeholder="e.g., QA engineer" required />
        </Field>
        <Field label="Link to the job">
          <input {...bind("url")} type="url" maxLength={600} placeholder="https://staff.am/..." required />
        </Field>
        <Field label="Company (optional)">
          <input {...bind("company")} maxLength={190} />
        </Field>
        <Field label="Location (optional)">
          <input {...bind("location")} maxLength={190} placeholder="e.g., Yerevan" />
        </Field>
      </div>
      <div className="flex justify-end gap-4">
        <button
          type="button"
          onClick={close}
          className="px-6 py-2.5 border-2 border-[var(--border)] rounded-xl text-sm font-semibold hover:bg-[var(--bg2)] transition-all"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className={`px-6 py-2.5 rounded-xl text-sm font-semibold text-white transition-all ${
            saving ? "bg-gray-400 cursor-not-allowed" : "bg-[var(--accent)] hover:opacity-85"
          }`}
        >
          {saving ? "Saving..." : "Add to list"}
        </button>
      </div>
    </form>
  );
}
