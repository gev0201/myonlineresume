"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { callApi, messageOf } from "@/lib/api";

export default function DeleteResumeButton({ id, title }: { id: number; title: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleDelete = async () => {
    setBusy(true);
    const result = await callApi(`/api/resumes/${id}`, "DELETE");
    setBusy(false);
    if (result.success) router.refresh();
    else setError(messageOf(result));
  };

  if (!confirming) {
    return (
      <button
        onClick={() => setConfirming(true)}
        aria-label={`Delete ${title}`}
        title="Delete resume"
        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
      >
        <Trash2 size={18} />
      </button>
    );
  }

  return (
    <span className="flex items-center gap-2 text-sm">
      <span className="text-[var(--txt2)]">{error || "Delete permanently?"}</span>
      <button
        onClick={handleDelete}
        disabled={busy}
        className="px-3 py-1.5 bg-red-600 text-white rounded-lg font-semibold hover:opacity-85 transition-all"
      >
        Delete
      </button>
      <button
        onClick={() => { setConfirming(false); setError(""); }}
        className="px-3 py-1.5 border-2 border-[var(--border)] rounded-lg font-semibold hover:bg-[var(--bg2)] transition-all"
      >
        Cancel
      </button>
    </span>
  );
}
