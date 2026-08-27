import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MailCheck } from "lucide-react";
import { VerifyForm } from "./verify-form";

export const metadata: Metadata = { title: "Confirm your account" };

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;

  // The code is bound to an address, so there is nothing to confirm without one.
  if (!email) redirect("/signup");

  return (
    <div>
      <div className="mb-8 text-center">
        <MailCheck className="mx-auto mb-4 h-9 w-9 text-accent" strokeWidth={1.5} />
        <h1 className="mb-2 font-display text-2xl font-semibold tracking-tight">Check your email</h1>
        <p className="text-sm leading-relaxed text-muted">
          We sent a 6-digit code to{" "}
          <span className="font-medium text-foreground">{email}</span>. Enter it below to finish
          setting up your account.
        </p>
      </div>

      <VerifyForm email={email} />
    </div>
  );
}
