"use client";

import { useActionState } from "react";
import { Input, Textarea, Label, FieldError } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { createBuildLogEntryAction, type BuildLogActionState } from "@/lib/actions/car-actions";

const initialState: BuildLogActionState = {};

export function BuildLogForm({ carId }: { carId: string }) {
  const [state, formAction] = useActionState(createBuildLogEntryAction, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="carId" value={carId} />

      <div>
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" required placeholder="Installed coilovers" />
        <FieldError>{state.fieldErrors?.title}</FieldError>
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" rows={4} placeholder="What did you do, and why?" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="mileage">Mileage</Label>
          <Input id="mileage" name="mileage" type="number" min={0} placeholder="45000" />
        </div>
        <div>
          <Label htmlFor="cost">Cost ($)</Label>
          <Input id="cost" name="cost" type="number" min={0} step="0.01" placeholder="1200" />
        </div>
      </div>

      <div>
        <Label htmlFor="images">Photos</Label>
        <input
          id="images"
          name="images"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-surface-elevated file:px-4 file:py-2 file:text-sm file:font-medium file:text-foreground"
        />
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}

      <SubmitButton size="lg" className="w-full" pendingText="Saving…">
        Add to build log
      </SubmitButton>
    </form>
  );
}
