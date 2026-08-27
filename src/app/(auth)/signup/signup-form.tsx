"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signUpAction, type AuthActionState } from "@/lib/actions/auth-actions";
import { Input, Label, FieldError } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { GoogleButton, AuthDivider } from "@/components/auth/google-button";

const initialState: AuthActionState = {};

export function SignupForm() {
  const [state, formAction] = useActionState(signUpAction, initialState);

  return (
    <div className="space-y-6">
      <GoogleButton />
      <AuthDivider />

      <form action={formAction} className="space-y-5" noValidate>
        <div>
          <Label htmlFor="fullName">Your name</Label>
          <Input
            id="fullName"
            name="fullName"
            autoComplete="name"
            required
            maxLength={50}
            placeholder="Alex Rivera"
          />
          <FieldError>{state.fieldErrors?.fullName}</FieldError>
        </div>

        <div>
          <Label htmlFor="username">Username</Label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-dim">
              @
            </span>
            <Input
              id="username"
              name="username"
              autoComplete="username"
              required
              className="pl-7"
              placeholder="turbo_tuner"
            />
          </div>
          <FieldError>{state.fieldErrors?.username}</FieldError>
        </div>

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
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="At least 8 characters"
          />
          <FieldError>{state.fieldErrors?.password}</FieldError>
        </div>

        {state.error && <p className="text-sm text-destructive">{state.error}</p>}

        <SubmitButton className="w-full" size="lg" pendingText="Creating account…">
          Create account
        </SubmitButton>

        <p className="text-center text-xs leading-relaxed text-dim">
          We&apos;ll email you a 6-digit code to confirm the address.
        </p>

        <p className="text-center text-sm text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-foreground hover:text-accent">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
}
