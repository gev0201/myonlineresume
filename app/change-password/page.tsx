import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ChangePasswordSection from "@/components/account/ChangePasswordSection";
import PageShell from "@/components/layout/PageShell";
import { Alert } from "@/components/ui/Field";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Set New Password — MyOnlineResume.am" };

export default async function ChangePasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.mustChangePassword) redirect("/account/settings");

  return (
    <PageShell title="Set a new password">
      <div className="space-y-6">
        <Alert kind="warning">
          You signed in with a temporary password, which can be used only once. Please set a new permanent
          password to continue.
        </Alert>
        <ChangePasswordSection mandatory />
      </div>
    </PageShell>
  );
}
