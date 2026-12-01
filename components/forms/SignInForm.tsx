"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { callApi, messageOf } from "@/lib/api";
import { MAX_FIELD } from "@/lib/validation";

export default function SignInForm() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!identifier.trim() || !password) {
      setError("Please enter your username or email and your password");
      return;
    }

    setIsSubmitting(true);
    const result = await callApi("/api/auth/login", "POST", { identifier, password });
    setIsSubmitting(false);

    if (result.success && result.redirectTo) {
      router.push(result.redirectTo);
      router.refresh();
    } else {
      setError(messageOf(result));
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      <div>
        <label className="block text-xs font-medium text-[var(--txt2)] mb-1.5 uppercase tracking-wide">
          Username or email
        </label>
        <input
          type="text"
          name="identifier"
          aria-label="Username or email"
          maxLength={MAX_FIELD}
          autoComplete="username"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="armen or armen@example.am"
          className="w-full px-4 py-3 border-2 border-[var(--border)] rounded-xl text-sm focus:outline-none focus:border-[var(--accent)] transition-colors"
        />
      </div>

      <div>
        <div className="flex justify-between items-center mb-1.5">
          <label className="block text-xs font-medium text-[var(--txt2)] uppercase tracking-wide">
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs text-[var(--txt2)] hover:text-[var(--txt)] transition-colors"
          >
            Forgot password?
          </Link>
        </div>
        <input
          type="password"
          name="password"
          aria-label="Password"
          maxLength={MAX_FIELD}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="w-full px-4 py-3 border-2 border-[var(--border)] rounded-xl text-sm focus:outline-none focus:border-[var(--accent)] transition-colors"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className={`w-full text-white text-sm font-semibold uppercase tracking-wider py-3.5 rounded-xl transition-all mt-2 ${
          isSubmitting
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-[var(--accent)] hover:opacity-85"
        }`}
      >
        {isSubmitting ? "Signing in..." : "Sign In"}
      </button>
    </form>
  );
}
