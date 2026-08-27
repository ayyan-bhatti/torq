"use client";

import { useActionState } from "react";
import { completeOnboardingAction, type AuthActionState } from "@/lib/actions/auth-actions";
import { Input, Label, FieldError } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

const initialState: AuthActionState = {};

export function WelcomeForm({ suggestedName }: { suggestedName: string }) {
  const [state, formAction] = useActionState(completeOnboardingAction, initialState);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <div>
        <Label htmlFor="fullName">Your name</Label>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="name"
          required
          maxLength={50}
          defaultValue={suggestedName}
          placeholder="Alex Rivera"
        />
        <FieldError>{state.fieldErrors?.fullName}</FieldError>
      </div>

      <div>
        <Label htmlFor="username">Pick a username</Label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-dim">@</span>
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
        <p className="mt-1.5 text-xs text-dim">
          Letters, numbers and underscores. This is how people find you.
        </p>
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}

      <SubmitButton className="w-full" size="lg" pendingText="Setting up…">
        Finish setup
      </SubmitButton>
    </form>
  );
}
