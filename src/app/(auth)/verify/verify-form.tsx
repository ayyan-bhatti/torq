"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import { verifyCodeAction, resendCodeAction, type AuthActionState } from "@/lib/actions/auth-actions";
import { CodeInput } from "@/components/auth/code-input";
import { FieldError } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

const initialState: AuthActionState = {};

/** Comfortably above the 1-per-second floor Supabase enforces on resends. */
const RESEND_COOLDOWN_SECONDS = 30;

/**
 * Resend control. The cooldown starts from the click rather than from an
 * effect watching the action result: the request having been *sent* is what
 * should gate the next one, and starting it here keeps the state change in an
 * event handler where it belongs.
 */
function ResendButton({ onSent, disabledFor }: { onSent: () => void; disabledFor: number }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      onClick={onSent}
      disabled={pending || disabledFor > 0}
      className="cursor-pointer text-sm text-muted transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:text-dim disabled:hover:text-dim"
    >
      {pending
        ? "Sending…"
        : disabledFor > 0
          ? `Resend code in ${disabledFor}s`
          : "Didn't get it? Resend code"}
    </button>
  );
}

export function VerifyForm({ email }: { email: string }) {
  const [state, formAction] = useActionState(verifyCodeAction, initialState);
  const [resendState, resendAction] = useActionState(resendCodeAction, initialState);
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (cooldownUntil === null) return;

    const tick = () => {
      const left = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) setCooldownUntil(null);
    };

    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [cooldownUntil]);

  function startCooldown() {
    setCooldownUntil(Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
    setRemaining(RESEND_COOLDOWN_SECONDS);
  }

  const codeError = state.fieldErrors?.code;

  return (
    <div className="space-y-6">
      <form action={formAction} className="space-y-5" noValidate>
        <input type="hidden" name="email" value={email} />

        <div>
          <CodeInput invalid={Boolean(codeError)} />
          <FieldError>{codeError}</FieldError>
        </div>

        {state.error && <p className="text-sm text-destructive">{state.error}</p>}

        <SubmitButton className="w-full" size="lg" pendingText="Confirming…">
          Confirm account
        </SubmitButton>
      </form>

      <div className="space-y-3 text-center">
        <form action={resendAction}>
          <input type="hidden" name="email" value={email} />
          <ResendButton onSent={startCooldown} disabledFor={remaining} />
        </form>

        {resendState.error && <p className="text-sm text-destructive">{resendState.error}</p>}
        {!resendState.error && remaining > 0 && (
          <p className="text-xs text-dim">A new code is on its way.</p>
        )}

        <p className="text-sm text-muted">
          Wrong address?{" "}
          <Link href="/signup" className="font-medium text-foreground hover:text-accent">
            Start over
          </Link>
        </p>
      </div>
    </div>
  );
}
