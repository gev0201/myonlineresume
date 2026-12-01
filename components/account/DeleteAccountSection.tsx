"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Alert, Field, fieldClass } from "@/components/ui/Field";
import { callApi, messageOf } from "@/lib/api";
import type { Role } from "@/lib/types";

export default function DeleteAccountSection({ role, email }: { role: Role; email: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const matches = typed.trim().toLowerCase() === email.toLowerCase();
  const lost =
    role === "candidate"
      ? "your personal information, all your resumes with their links, and your list of applied jobs"
      : "your personal information and your company";

  const open = () => {
    setTyped("");
    setError("");
    dialog.current?.showModal();
  };

  const handleDelete = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!matches || busy) return;
    setBusy(true);
    setError("");
    const result = await callApi("/api/account", "DELETE", { email: typed });
    if (result.success) {
      router.replace("/sign-in?deleted=true");
      router.refresh();
    } else {
      setBusy(false);
      setError(messageOf(result));
    }
  };

  return (
    <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8">
      <h2 className="font-serif text-2xl mb-2">Delete Account</h2>
      <p className="text-sm text-[var(--txt2)] mb-6">
        Permanently deletes {lost}. This cannot be undone.
      </p>
      <button
        type="button"
        onClick={open}
        className="px-8 py-3 bg-red-600 text-white rounded-xl font-semibold text-sm hover:opacity-85 transition-all"
      >
        Delete account
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="delete-account-title"
        // Escape must not hide a deletion that is already running
        onCancel={(e) => busy && e.preventDefault()}
        className="m-auto w-[calc(100%-2rem)] max-w-md bg-white rounded-3xl p-8 backdrop:bg-black/50"
      >
        <form onSubmit={handleDelete} className="space-y-4">
          <h3 id="delete-account-title" className="font-serif text-2xl">Delete your account?</h3>
          <p className="text-sm text-[var(--txt2)]">
            This permanently deletes {lost}. To confirm, type your email address{" "}
            <strong className="break-all text-[var(--txt)]">{email}</strong>
          </p>
          {error && <Alert kind="error">{error}</Alert>}
          <Field label="Email address">
            <input
              type="text"
              name="confirmEmail"
              inputMode="email"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={email}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className={fieldClass()}
            />
          </Field>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              disabled={busy}
              className="px-6 py-3 border-2 border-[var(--border)] rounded-xl font-semibold text-sm hover:bg-[var(--bg2)] transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!matches || busy}
              className={`px-6 py-3 text-white rounded-xl font-semibold text-sm transition-all ${
                matches && !busy
                  ? "bg-red-600 hover:opacity-85 cursor-pointer"
                  : "bg-gray-400 cursor-not-allowed opacity-60"
              }`}
            >
              {busy ? "Deleting..." : "Delete"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
