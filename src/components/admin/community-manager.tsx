"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import {
  createCommunityAction,
  deleteCommunityAction,
  updateCommunityAction,
} from "@/lib/actions/admin-actions";

interface Community {
  id: string;
  name: string;
  tag: string;
  description: string | null;
  _count: { members: number; posts: number };
}

export function CommunityManager({ communities }: { communities: Community[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted">
          {communities.length} {communities.length === 1 ? "community" : "communities"}
        </p>
        <Button size="sm" onClick={() => setCreating((v) => !v)}>
          {creating ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {creating ? "Cancel" : "New community"}
        </Button>
      </div>

      {creating && (
        <CommunityForm
          onDone={() => setCreating(false)}
          onCancel={() => setCreating(false)}
        />
      )}

      <ul className="flex flex-col divide-y divide-border border-y border-border">
        {communities.map((community) =>
          editingId === community.id ? (
            <li key={community.id} className="py-4">
              <CommunityForm
                community={community}
                onDone={() => setEditingId(null)}
                onCancel={() => setEditingId(null)}
              />
            </li>
          ) : (
            <li key={community.id} className="flex flex-wrap items-center gap-4 py-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-accent">
                    {community.tag}
                  </span>
                  <p className="truncate font-display text-sm font-semibold">{community.name}</p>
                </div>
                {community.description && (
                  <p className="mt-1 truncate text-xs text-muted">{community.description}</p>
                )}
                <p className="numeric mt-1 text-xs text-dim">
                  {community._count.members} members · {community._count.posts} posts
                </p>
              </div>

              <div className="flex items-center gap-1">
                <IconButton
                  label="Edit community"
                  onClick={() => setEditingId(community.id)}
                  icon={<Pencil className="h-4 w-4" />}
                />
                <DeleteCommunityButton community={community} />
              </div>
            </li>
          )
        )}
      </ul>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  icon,
  destructive = false,
  pending = false,
}: {
  label: string;
  onClick: () => void;
  icon: React.ReactNode;
  destructive?: boolean;
  pending?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-label={label}
      title={label}
      className={
        destructive
          ? "flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-dim transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
          : "flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-dim transition-colors hover:bg-white/5 hover:text-foreground disabled:opacity-50"
      }
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
    </button>
  );
}

function DeleteCommunityButton({ community }: { community: Community }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <IconButton
      label="Delete community"
      destructive
      pending={isPending}
      icon={<Trash2 className="h-4 w-4" />}
      onClick={() => {
        const message =
          community._count.posts > 0
            ? `Delete "${community.name}"? Its ${community._count.posts} posts stay up but are no longer grouped here.`
            : `Delete "${community.name}"?`;
        if (!confirm(message)) return;

        startTransition(async () => {
          await deleteCommunityAction(community.id);
          router.refresh();
        });
      }}
    />
  );
}

function CommunityForm({
  community,
  onDone,
  onCancel,
}: {
  community?: Community;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(community?.name ?? "");
  const [tag, setTag] = useState(community?.tag ?? "");
  const [description, setDescription] = useState(community?.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      try {
        if (community) {
          await updateCommunityAction({ communityId: community.id, name, tag, description });
        } else {
          await createCommunityAction({ name, tag, description });
        }
        router.refresh();
        onDone();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't save the community.");
      }
    });
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5"
    >
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <div>
          <Label htmlFor="community-name">Name</Label>
          <Input
            id="community-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="JDM Legends"
            maxLength={60}
            required
          />
        </div>
        <div>
          <Label htmlFor="community-tag">Tag</Label>
          <Input
            id="community-tag"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder="JDM"
            maxLength={24}
            required
          />
        </div>
      </div>

      <div>
        <Label htmlFor="community-description">Description</Label>
        <Textarea
          id="community-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What belongs in this community?"
          rows={2}
          maxLength={500}
        />
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending || !name.trim() || !tag.trim()}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {community ? "Save" : "Create"}
        </Button>
      </div>
    </form>
  );
}
