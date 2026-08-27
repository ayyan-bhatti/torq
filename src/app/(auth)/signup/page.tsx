import type { Metadata } from "next";
import { SignupForm } from "@/app/(auth)/signup/signup-form";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <div>
      <h1 className="mb-1 font-display text-3xl font-semibold tracking-tight">Join Torq</h1>
      <p className="mb-8 text-sm text-muted">Show off your build and find your community.</p>
      <SignupForm />
    </div>
  );
}
