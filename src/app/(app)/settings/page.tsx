import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ProfileForm } from "@/app/(app)/settings/profile-form";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();

  return (
    <div className="mx-auto max-w-xl px-5 py-10 md:py-14">
      <PageHeader label="Account" title="Edit profile" />
      <ProfileForm user={user} />
    </div>
  );
}
