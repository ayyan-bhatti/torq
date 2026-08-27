"use client";

import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

const LENGTH = 6;

/**
 * Six linked single-character boxes that behave like one field: typing advances,
 * backspace retreats, and pasting a whole code fills every box at once.
 *
 * The real value is mirrored into a hidden input so the surrounding <form>
 * submits a plain string and the Server Action needs no special handling.
 */
export function CodeInput({ name = "code", invalid = false }: { name?: string; invalid?: boolean }) {
  const [digits, setDigits] = useState<string[]>(() => Array(LENGTH).fill(""));
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  function focusAt(index: number) {
    inputs.current[Math.max(0, Math.min(LENGTH - 1, index))]?.focus();
  }

  function setAt(index: number, value: string) {
    setDigits((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }

  function onChange(index: number, raw: string) {
    const digit = raw.replace(/\D/g, "").slice(-1);
    if (!digit) return setAt(index, "");
    setAt(index, digit);
    if (index < LENGTH - 1) focusAt(index + 1);
  }

  function onKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      // Clear this box first; only step back once it is already empty, so a
      // single backspace never wipes two digits.
      if (digits[index]) return setAt(index, "");
      e.preventDefault();
      setAt(index - 1, "");
      focusAt(index - 1);
    }
    if (e.key === "ArrowLeft") { e.preventDefault(); focusAt(index - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); focusAt(index + 1); }
  }

  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, LENGTH);
    if (!pasted) return;
    e.preventDefault();
    const next = Array(LENGTH).fill("");
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setDigits(next);
    focusAt(pasted.length >= LENGTH ? LENGTH - 1 : pasted.length);
  }

  return (
    <>
      <input type="hidden" name={name} value={digits.join("")} />
      <div className="flex justify-between gap-2" role="group" aria-label="Confirmation code">
        {digits.map((digit, i) => (
          <input
            key={i}
            ref={(el) => { inputs.current[i] = el; }}
            value={digit}
            onChange={(e) => onChange(i, e.target.value)}
            onKeyDown={(e) => onKeyDown(i, e)}
            onPaste={onPaste}
            onFocus={(e) => e.target.select()}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`Digit ${i + 1}`}
            className={cn(
              "numeric h-14 w-full min-w-0 rounded-xl border bg-surface text-center text-xl font-semibold text-foreground transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
              invalid ? "border-destructive" : "border-border focus-visible:border-accent",
              digit && !invalid && "border-border-strong"
            )}
          />
        ))}
      </div>
    </>
  );
}
