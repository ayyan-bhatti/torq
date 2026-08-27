"use client";

import { useActionState, useState } from "react";
import { ImagePlus } from "lucide-react";
import { Input, Textarea, Label } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { createListingAction, type ListingActionState } from "@/lib/actions/marketplace-actions";
import { LISTING_CATEGORIES } from "@/lib/validations/marketplace";

const initialState: ListingActionState = {};

export function NewListingForm() {
  const [state, formAction] = useActionState(createListingAction, initialState);
  const [previews, setPreviews] = useState<string[]>([]);

  function onFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    setPreviews(Array.from(e.target.files ?? []).map((f) => URL.createObjectURL(f)));
  }

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <Label htmlFor="images">Photos</Label>
        <label
          htmlFor="images"
          className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface p-6 text-center text-sm text-muted hover:border-border-strong"
        >
          <ImagePlus className="h-6 w-6" />
          Click to select up to 10 photos
        </label>
        <input
          id="images"
          name="images"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          required
          className="hidden"
          onChange={onFilesChange}
        />
        {previews.length > 0 && (
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
            {previews.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={src} alt="" className="aspect-square w-full rounded-lg object-cover" />
            ))}
          </div>
        )}
      </div>

      <div>
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" required placeholder="OEM 18&quot; wheels, set of 4" />
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" rows={4} placeholder="Condition, fitment, why you're selling…" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="price">Price ($)</Label>
          <Input id="price" name="price" type="number" min={0} step="0.01" required placeholder="450" />
        </div>
        <div>
          <Label htmlFor="category">Category</Label>
          <select
            id="category"
            name="category"
            required
            defaultValue=""
            className="h-11 w-full rounded-lg border border-border bg-surface px-3.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <option value="" disabled>
              Select…
            </option>
            {LISTING_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}

      <SubmitButton size="lg" className="w-full" pendingText="Publishing…">
        Publish listing
      </SubmitButton>
    </form>
  );
}
