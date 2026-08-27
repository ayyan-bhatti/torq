import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/app/(auth)/login/login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div>
      <h1 className="mb-1 font-display text-3xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mb-8 text-sm text-muted">Log in to keep building.</p>
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
