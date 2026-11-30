import { Download } from "lucide-react";

/** Needs a signed-in user; the server checks whether the resume may be seen. */
export default function DownloadPdfLink({ slug, title }: { slug: string; title: string }) {
  return (
    <a
      href={`/${slug}/pdf`}
      download
      aria-label={`Download ${title} as PDF`}
      className="inline-flex items-center gap-2 px-4 py-2 border-2 border-[var(--border)] rounded-xl text-sm font-semibold hover:bg-[var(--bg2)] transition-all"
    >
      <Download size={16} /> PDF
    </a>
  );
}
