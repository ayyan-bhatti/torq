"use client";

import { useActionState } from "react";
import { Input, Textarea, Label, FieldError } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import type { CarActionState } from "@/lib/actions/car-actions";

const initialState: CarActionState = {};

interface CarFormProps {
  action: (prev: CarActionState, formData: FormData) => Promise<CarActionState>;
  defaultValues?: {
    make: string;
    model: string;
    year: number;
    trim: string | null;
    mods: unknown;
    coverImageUrl: string | null;
  };
  submitLabel: string;
}

export function CarForm({ action, defaultValues, submitLabel }: CarFormProps) {
  const [state, formAction] = useActionState(action, initialState);
  const modsDefault = Array.isArray(defaultValues?.mods) ? (defaultValues.mods as string[]).join(", ") : "";

  return (
    <form action={formAction} className="space-y-5">
      {defaultValues?.coverImageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={defaultValues.coverImageUrl} alt="" className="aspect-video w-full rounded-xl object-cover" />
      )}

      <div>
        <Label htmlFor="coverImage">Cover photo</Label>
        <input
          id="coverImage"
          name="coverImage"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-surface-elevated file:px-4 file:py-2 file:text-sm file:font-medium file:text-foreground"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="make">Make</Label>
          <Input id="make" name="make" defaultValue={defaultValues?.make} required placeholder="Toyota" />
          <FieldError>{state.fieldErrors?.make}</FieldError>
        </div>
        <div>
          <Label htmlFor="model">Model</Label>
          <Input id="model" name="model" defaultValue={defaultValues?.model} required placeholder="Supra" />
          <FieldError>{state.fieldErrors?.model}</FieldError>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="year">Year</Label>
          <Input id="year" name="year" type="number" defaultValue={defaultValues?.year} required placeholder="1998" />
          <FieldError>{state.fieldErrors?.year}</FieldError>
        </div>
        <div>
          <Label htmlFor="trim">Trim</Label>
          <Input id="trim" name="trim" defaultValue={defaultValues?.trim ?? ""} placeholder="RZ" />
        </div>
      </div>

      <div>
        <Label htmlFor="mods">Mods</Label>
        <Textarea id="mods" name="mods" rows={3} defaultValue={modsDefault} placeholder="Comma-separated: turbo kit, coilovers, intake…" />
        <p className="mt-1.5 text-xs text-muted">Separate each mod with a comma.</p>
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}

      <SubmitButton size="lg" className="w-full" pendingText="Saving…">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}
