"use client";

import { useActionState, useRef, useState } from "react";
import { updateProfileAction, type SettingsActionState } from "@/app/(app)/settings/actions";
import { Input, Textarea, Label, FieldError } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { Avatar } from "@/components/ui/avatar";
import type { User } from "@prisma/client";

const initialState: SettingsActionState = {};

export function ProfileForm({ user }: { user: User }) {
  const [state, formAction] = useActionState(updateProfileAction, initialState);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function onAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) setPreview(URL.createObjectURL(file));
  }

  return (
    <form action={formAction} className="space-y-6" noValidate>
      <div className="flex items-center gap-4">
        <Avatar src={preview ?? user.avatarUrl} username={user.username} size="xl" />
        <div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-white/5"
          >
            Change photo
          </button>
          <input
            ref={fileInputRef}
            type="file"
            name="avatar"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={onAvatarChange}
          />
          <p className="mt-1.5 text-xs text-muted">JPEG, PNG, WEBP, or GIF. Max 8MB.</p>
        </div>
      </div>

      <div>
        <Label htmlFor="fullName">Name</Label>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="name"
          required
          maxLength={50}
          defaultValue={user.fullName ?? ""}
          placeholder="Alex Rivera"
        />
        <FieldError>{state.fieldErrors?.fullName}</FieldError>
      </div>

      <div>
        <Label htmlFor="username">Username</Label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-dim">@</span>
          <Input id="username" name="username" defaultValue={user.username} required className="pl-7" />
        </div>
        <FieldError>{state.fieldErrors?.username}</FieldError>
      </div>

      <div>
        <Label htmlFor="bio">Bio</Label>
        <Textarea id="bio" name="bio" rows={3} maxLength={280} defaultValue={user.bio ?? ""} placeholder="Tell the community about your build…" />
        <FieldError>{state.fieldErrors?.bio}</FieldError>
      </div>

      <div>
        <Label htmlFor="location">Location</Label>
        <Input id="location" name="location" defaultValue={user.location ?? ""} placeholder="City, State" />
        <FieldError>{state.fieldErrors?.location}</FieldError>
      </div>

      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.success && <p className="text-sm text-success">Profile updated.</p>}

      <SubmitButton pendingText="Saving…">Save changes</SubmitButton>
    </form>
  );
}
