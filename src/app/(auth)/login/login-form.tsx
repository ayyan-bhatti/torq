"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { logInAction, type AuthActionState } from "@/lib/actions/auth-actions";
import { Input, Label, FieldError } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { GoogleButton, AuthDivider } from "@/components/auth/google-button";

const initialState: AuthActionState = {};

export function LoginForm() {
  const [state, formAction] = useActionState(logInAction, initialState);
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "";

  // Surfaced by /auth/callback when the OAuth round trip fails or is cancelled.
  const callbackError = searchParams.get("error");

  return (
    <div className="space-y-6">
      {callbackError && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive">
          {callbackError}
        </p>
      )}

      <GoogleButton next={next || undefined} />
      <AuthDivider />

      <form action={formAction} className="space-y-5" noValidate>
        <input type="hidden" name="next" value={next} />

        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
          <FieldError>{state.fieldErrors?.email}</FieldError>
        </div>

        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
          />
          <FieldError>{state.fieldErrors?.password}</FieldError>
        </div>

        {state.error && <p className="text-sm text-destructive">{state.error}</p>}

        <SubmitButton className="w-full" size="lg" pendingText="Logging in…">
          Log in
        </SubmitButton>

        <p className="text-center text-sm text-muted">
          New to Torq?{" "}
          <Link href="/signup" className="font-medium text-foreground hover:text-accent">
            Create an account
          </Link>
        </p>
      </form>
    </div>
  );
}
