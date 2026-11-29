import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/layout/PageShell";
import { getAccount } from "@/lib/accounts";
import { requireUser } from "@/lib/auth";
import { GENDERS, MARITAL_STATUSES, labelOf } from "@/lib/types";

export const metadata: Metadata = { title: "Personal Info — MyOnlineResume.am" };

export default async function AccountPage() {
  const user = await requireUser();
  const account = await getAccount(user.id);

  const rows: [string, string | null][] = [
    ["Account type", account.role === "candidate" ? "Candidate" : "Recruiter"],
    ["Username", account.username],
    ["Email", account.email],
    ["Phone", account.phone],
    ["Address", account.address],
    ...(account.role === "candidate"
      ? ([
          ["Occupation", account.occupation],
          ["Grade / seniority", account.grade],
          ["Date of birth", account.birthDate],
          ["Gender", labelOf(GENDERS, account.gender)],
          ["Marital status", labelOf(MARITAL_STATUSES, account.maritalStatus)],
        ] as [string, string | null][])
      : ([["Company", account.company]] as [string, string | null][])),
  ];

  return (
    <PageShell
      title="Personal Info"
      action={
        <Link
          href="/account/settings"
          className="bg-[var(--accent)] text-white px-6 py-2.5 rounded-xl hover:opacity-85 transition-all text-sm font-semibold"
        >
          Edit in Settings
        </Link>
      }
    >
      <div className="bg-white border-2 border-[var(--border)] rounded-3xl p-8 md:p-12">
        <div className="text-center mb-8">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[var(--amber)] to-[#d4944f] flex items-center justify-center text-white text-3xl font-serif mx-auto mb-4">
            {account.firstName.charAt(0)}
            {account.lastName.charAt(0)}
          </div>
          <h2 className="font-serif text-3xl tracking-tight">{account.firstName} {account.lastName}</h2>
        </div>
        <dl className="grid md:grid-cols-2 gap-6">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-medium text-[var(--txt2)] uppercase tracking-wide">{label}</dt>
              <dd className="text-[var(--txt)] break-words">{value || "—"}</dd>
            </div>
          ))}
        </dl>
      </div>
    </PageShell>
  );
}
