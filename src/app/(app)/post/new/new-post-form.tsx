"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { createPostAction, type PostActionState } from "@/lib/actions/post-actions";
import { Textarea, Label } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

const initialState: PostActionState = {};

export function NewPostForm({
  cars,
  communities,
}: {
  cars: { id: string; make: string; model: string; year: number }[];
  communities: { id: string; name: string }[];
}) {
  const [state, formAction] = useActionState(createPostAction, initialState);
  const [previews, setPreviews] = useState<string[]>([]);
  const previewUrls = useRef<string[]>([]);

  // Object URLs pin the file in memory until revoked; drop the previous batch
  // whenever a new selection replaces it, and again on unmount.
  useEffect(() => () => previewUrls.current.forEach(URL.revokeObjectURL), []);

  function onFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    previewUrls.current.forEach(URL.revokeObjectURL);

    const files = Array.from(e.target.files ?? []);
    const urls = files.map((f) => URL.createObjectURL(f));
    previewUrls.current = urls;
    setPreviews(urls);
  }

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <Label htmlFor="images">Photos</Label>
        <label
          htmlFor="images"
          className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface p-6 text-center text-sm text-muted transition-colors hover:border-border-strong"
        >
          <ImagePlus className="h-6 w-6" />
          {previews.length > 0
            ? `${previews.length} photo${previews.length === 1 ? "" : "s"} selected — click to change`
            : "Click to select up to 10 photos"}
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
        <Label htmlFor="caption">Caption</Label>
        <Textarea id="caption" name="caption" rows={4} maxLength={2200} placeholder="What's the story behind this shot?" />
      </div>

      {cars.length > 0 && (
        <div>
          <Label htmlFor="carId">Tag a car (optional)</Label>
          <select
            id="carId"
            name="carId"
            defaultValue=""
            className="h-11 w-full rounded-lg border border-border bg-surface px-3.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <option value="">None</option>
            {cars.map((car) => (
              <option key={car.id} value={car.id}>
                {car.year} {car.make} {car.model}
              </option>
            ))}
          </select>
        </div>
      )}

      {communities.length > 0 && (
        <div>
          <Label htmlFor="communityId">Post to a community (optional)</Label>
          <select
            id="communityId"
            name="communityId"
            defaultValue=""
            className="h-11 w-full rounded-lg border border-border bg-surface px-3.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <option value="">None</option>
            {communities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}

      <SubmitButton className="w-full" size="lg" pendingText="Posting…">
        Share post
      </SubmitButton>
    </form>
  );
}
