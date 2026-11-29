"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { callApi, messageOf } from "@/lib/api";
import type { ExternalJob } from "@/lib/jobs/search";

export default function ApplyButton({ job, applied }: { job: ExternalJob; applied: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const toggle = async () => {
    setBusy(true);
    setError("");
    const result = await callApi("/api/applications", applied ? "DELETE" : "POST", job);
    setBusy(false);
    if (result.success) router.refresh();
    else setError(messageOf(result));
  };

  return (
    <div>
      <button
        onClick={toggle}
        disabled={busy}
        className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
          applied
            ? "border-2 border-[var(--border)] hover:bg-[var(--bg2)]"
            : "bg-[var(--accent)] text-white hover:opacity-85"
        }`}
      >
        {applied ? "Remove applied mark" : "Mark as applied"}
      </button>
      {error && <p role="alert" className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}
