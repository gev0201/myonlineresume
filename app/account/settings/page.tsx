import type { Metadata } from "next";
import ChangePasswordSection from "@/components/account/ChangePasswordSection";
import DeleteAccountSection from "@/components/account/DeleteAccountSection";
import SettingsForm from "@/components/account/SettingsForm";
import PageShell from "@/components/layout/PageShell";
import { getAccount } from "@/lib/accounts";
import { requireUser } from "@/lib/auth";
import { splitPhone } from "@/lib/countryCodes";
import { getGrades, getOccupations } from "@/lib/dictionaries";

export const metadata: Metadata = { title: "Settings — MyOnlineResume.am" };

export default async function SettingsPage() {
  const user = await requireUser();
  const [account, occupations, grades] = await Promise.all([
    getAccount(user.id),
    getOccupations(),
    getGrades(),
  ]);
  const phone = splitPhone(account.phone);

  return (
    <PageShell title="Settings" subtitle="Update your account information">
      <div className="space-y-6">
        <SettingsForm
          role={user.role}
          initial={{
            firstName: account.firstName,
            lastName: account.lastName,
            email: account.email,
            countryCode: phone.code,
            phoneNumber: phone.number,
            username: account.username,
            address: account.address,
            occupationId: String(account.occupationId ?? ""),
            gradeId: String(account.gradeId ?? ""),
            company: account.company,
            birthDate: account.birthDate,
            gender: account.gender,
            maritalStatus: account.maritalStatus,
          }}
          occupations={occupations}
          grades={grades}
        />
        <ChangePasswordSection />
        <DeleteAccountSection role={user.role} email={account.email} />
      </div>
    </PageShell>
  );
}
