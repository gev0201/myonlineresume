"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import AccountFields, { toAccountBody, type AccountValues } from "@/components/account/AccountFields";
import { Alert } from "@/components/ui/Field";
import { callApi, messageOf } from "@/lib/api";
import type { DictItem, Occupation, Role } from "@/lib/types";
import type { ValidationErrors } from "@/lib/validation";

interface Props {
  role: Role;
  initial: AccountValues;
  occupations: Occupation[];
  grades: DictItem[];
}

export default function SettingsForm({ role, initial, occupations, grades }: Props) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [status, setStatus] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    const result = await callApi("/api/account", "PUT", toAccountBody(values));
    setSaving(false);
    setErrors(result.errors ?? {});
    setStatus(
      result.success
        ? { kind: "success", text: "Settings saved." }
        : { kind: "error", text: messageOf(result) }
    );
    if (result.success) router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 space-y-4">
      <h2 className="font-serif text-2xl mb-6">Personal Information</h2>
      {status && <Alert kind={status.kind}>{status.text}</Alert>}
      <AccountFields
        role={role}
        values={values}
        errors={errors}
        occupations={occupations}
        grades={grades}
        showOptional
        onChange={(name, value) => setValues((prev) => ({ ...prev, [name]: value }))}
      />
      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className={`px-8 py-3 rounded-xl font-semibold text-white transition-all ${
            saving ? "bg-gray-400 cursor-not-allowed" : "bg-[var(--accent)] hover:opacity-85"
          }`}
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
