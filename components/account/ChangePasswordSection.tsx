"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, CheckCircle } from "lucide-react";

import { callApi, messageOf } from "@/lib/api";
import { MAX_FIELD, PASSWORD_HINT, validateNewPassword } from "@/lib/validation";

interface Props {
  /** Set after signing in with a temporary password: no current password is asked for. */
  mandatory?: boolean;
}

export default function ChangePasswordSection({ mandatory = false }: Props) {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const isValid =
    (mandatory || currentPassword.length >= 1) &&
    newPassword.length >= 8 &&
    newPassword === confirmPassword;

  const handleSubmit = async () => {
    setError("");
    setSuccess(false);

    const errors = validateNewPassword(newPassword, confirmPassword);
    const problem = errors.password ?? errors.confirmPassword;
    if (problem) {
      setError(problem);
      return;
    }

    setSaving(true);
    const result = await callApi("/api/auth/change-password", "POST", {
      currentPassword,
      newPassword,
      confirmPassword,
    });
    setSaving(false);

    if (!result.success) {
      setError(messageOf(result));
    } else if (mandatory && result.redirectTo) {
      router.push(result.redirectTo);
      router.refresh();
    } else {
      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  return (
    <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8">
      <h2 className="font-serif text-2xl mb-2">Change Password</h2>
      <p className="text-sm text-[var(--txt2)] mb-6">{PASSWORD_HINT}.</p>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm mb-5">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm mb-5 flex items-center gap-2">
          <CheckCircle size={16} />
          Password changed successfully!
        </div>
      )}

      <div className="space-y-4 max-w-md">
        {/* Current password */}
        {!mandatory && (
        <div>
          <label className="block text-xs font-medium text-[var(--txt2)] mb-1.5 uppercase tracking-wide">
            Current password
          </label>
          <div className="relative">
            <input
              type={showCurrent ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => { setCurrentPassword(e.target.value); setError(""); setSuccess(false); }}
              placeholder="Your current password"
              className="w-full px-4 py-3 pr-11 border-2 border-[var(--border)] rounded-xl text-sm focus:outline-none focus:border-[var(--accent)] transition-colors"
            />
            <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--txt3)] hover:text-[var(--txt)]">
              {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
        )}

        {/* New password */}
        <div>
          <label className="block text-xs font-medium text-[var(--txt2)] mb-1.5 uppercase tracking-wide">
            New password
          </label>
          <div className="relative">
            <input
              type={showNew ? "text" : "password"}
              value={newPassword}
              onChange={(e) => { setNewPassword(e.target.value); setError(""); setSuccess(false); }}
              maxLength={MAX_FIELD}
              placeholder="Min. 8 characters"
              className="w-full px-4 py-3 pr-11 border-2 border-[var(--border)] rounded-xl text-sm focus:outline-none focus:border-[var(--accent)] transition-colors"
            />
            <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--txt3)] hover:text-[var(--txt)]">
              {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {/* Confirm new password */}
        <div>
          <label className="block text-xs font-medium text-[var(--txt2)] mb-1.5 uppercase tracking-wide">
            Confirm new password
          </label>
          <div className="relative">
            <input
              type={showConfirm ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => { setConfirmPassword(e.target.value); setError(""); setSuccess(false); }}
              maxLength={MAX_FIELD}
              placeholder="Repeat new password"
              className={`w-full px-4 py-3 pr-11 border-2 rounded-xl text-sm focus:outline-none transition-colors ${
                confirmPassword && confirmPassword !== newPassword
                  ? "border-red-400 focus:border-red-400"
                  : "border-[var(--border)] focus:border-[var(--accent)]"
              }`}
            />
            <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--txt3)] hover:text-[var(--txt)]">
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {confirmPassword && confirmPassword !== newPassword && (
            <p className="text-xs text-red-500 mt-1">Passwords do not match.</p>
          )}
        </div>

        <button
          onClick={handleSubmit}
          disabled={!isValid || saving}
          className={`px-8 py-3 rounded-xl font-semibold text-white transition-all text-sm ${
            isValid && !saving
              ? "bg-[var(--accent)] hover:opacity-85 cursor-pointer"
              : "bg-gray-400 cursor-not-allowed opacity-60"
          }`}
        >
          {saving ? "Saving..." : "Update password"}
        </button>
      </div>
    </div>
  );
}
