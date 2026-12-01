"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import AccountFields, { EMPTY_ACCOUNT, toAccountBody, type AccountValues } from "@/components/account/AccountFields";
import { Alert, Field, fieldClass } from "@/components/ui/Field";
import { callApi, messageOf } from "@/lib/api";
import type { DictItem, Occupation, Role } from "@/lib/types";
import {
  MAX_FIELD,
  PASSWORD_HINT,
  usernameFrom,
  validateNewPassword,
  type ValidationErrors,
} from "@/lib/validation";

const ROLES: { value: Role; label: string }[] = [
  { value: "candidate", label: "Candidate" },
  { value: "recruiter", label: "Recruiter" },
];

interface Props {
  occupations: Occupation[];
  grades: DictItem[];
}

export default function SignUpForm({ occupations, grades }: Props) {
  const router = useRouter();
  const [role, setRole] = useState<Role>("candidate");
  const [values, setValues] = useState<AccountValues>(EMPTY_ACCOUNT);
  const [usernameEdited, setUsernameEdited] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (name: keyof AccountValues, value: string) => {
    // The username follows the email until the visitor types one
    if (name === "username") setUsernameEdited(value !== "");
    setValues((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "email" && !usernameEdited && { username: usernameFrom(value) }),
    }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError("");

    const passwordErrors = validateNewPassword(password, confirmPassword);
    setErrors(passwordErrors);
    if (Object.keys(passwordErrors).length > 0) return;

    setIsSubmitting(true);
    const result = await callApi("/api/auth/register", "POST", {
      ...toAccountBody(values),
      role,
      password,
      confirmPassword,
    });
    if (result.success && result.redirectTo) {
      router.push(result.redirectTo);
      router.refresh();
    } else {
      setIsSubmitting(false);
      setErrors(result.errors ?? {});
      setServerError(messageOf(result));
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {serverError && <Alert kind="error">{serverError}</Alert>}

      <div className="grid grid-cols-2 gap-1 bg-[var(--bg2)] p-1 rounded-xl">
        {ROLES.map((r) => (
          <button
            key={r.value}
            type="button"
            aria-pressed={role === r.value}
            onClick={() => { setRole(r.value); setErrors({}); setServerError(""); }}
            className={`text-sm font-semibold py-2.5 rounded-lg transition-all ${
              role === r.value ? "bg-[var(--accent)] text-white" : "text-[var(--txt2)] hover:text-[var(--txt)]"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <p className="text-xs text-[var(--txt3)]">
        <span className="text-red-500">*</span> Required field
      </p>

      <AccountFields
        role={role}
        values={values}
        errors={errors}
        occupations={occupations}
        grades={grades}
        onChange={handleChange}
      />

      <Field label="Password" required error={errors.password}>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Min. 8 characters"
          maxLength={MAX_FIELD}
          autoComplete="new-password"
          className={fieldClass(errors.password)}
          required
        />
      </Field>
      <p className="text-xs text-[var(--txt3)]">{PASSWORD_HINT}</p>

      <Field label="Confirm password" required error={errors.confirmPassword}>
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Repeat your password"
          maxLength={MAX_FIELD}
          autoComplete="new-password"
          className={fieldClass(errors.confirmPassword)}
          required
        />
      </Field>

      <button
        type="submit"
        disabled={isSubmitting}
        className={`w-full text-white text-sm font-semibold uppercase tracking-wider py-3.5 rounded-xl transition-all ${
          isSubmitting ? "bg-gray-400 cursor-not-allowed opacity-60" : "bg-[var(--accent)] hover:opacity-85 cursor-pointer"
        }`}
      >
        {isSubmitting ? "Creating account..." : "Create free account"}
      </button>
    </form>
  );
}
