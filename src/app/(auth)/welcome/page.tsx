import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUserPendingOnboarding } from "@/lib/auth";
import { WelcomeForm } from "./welcome-form";

export const metadata: Metadata = { title: "Finish setting up" };

export default async function WelcomePage() {
  // Deliberately not requireUser(): that would bounce back here forever.
  const user = await requireUserPendingOnboarding();

  // Already chose a username — nothing left to do here.
  if (user.onboardedAt) redirect("/feed");

  return (
    <div>
      <div className="mb-8">
        <p className="label mb-3 text-accent">Almost there</p>
        <h1 className="mb-2 font-display text-2xl font-semibold tracking-tight">
          Set up your profile
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          Your account is ready. Choose how you&apos;ll show up on Torq — you can change
          both of these later in settings.
        </p>
      </div>

      <WelcomeForm suggestedName={user.fullName ?? ""} />
    </div>
  );
}
