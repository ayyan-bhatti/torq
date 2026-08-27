import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ImageCarousel } from "@/components/post/image-carousel";
import { ListingStatusControl } from "@/components/marketplace/listing-status-control";
import { StartConversationButton } from "@/components/messages/start-conversation-button";
import { formatCurrency, formatRelativeTime } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ listingId: string }>;
}): Promise<Metadata> {
  const { listingId } = await params;
  const listing = await prisma.marketplaceListing.findUnique({ where: { id: listingId }, select: { title: true } });
  return { title: listing?.title ?? "Listing" };
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ listingId: string }>;
}) {
  const { listingId } = await params;
  const viewer = await getCurrentUser();

  const listing = await prisma.marketplaceListing.findUnique({
    where: { id: listingId },
    include: { user: { select: { id: true, username: true, avatarUrl: true } } },
  });
  if (!listing) notFound();

  const isOwner = viewer?.id === listing.user.id;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 md:py-10">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface md:grid md:grid-cols-2">
        <ImageCarousel images={listing.imageUrls} alt={listing.title} aspect="aspect-square" priority />

        <div className="flex flex-col p-5">
          <div className="mb-2 flex items-start justify-between gap-3">
            <h1 className="font-display text-2xl font-semibold tracking-tight">{listing.title}</h1>
            {listing.status === "sold" && <Badge variant="destructive">SOLD</Badge>}
          </div>
          <p className="mb-3 font-display text-2xl font-semibold text-accent">{formatCurrency(listing.price.toString())}</p>
          <p className="mb-4 text-xs text-muted">
            {listing.category} · Listed {formatRelativeTime(listing.createdAt)}
          </p>

          {listing.description && (
            <p className="mb-5 whitespace-pre-wrap text-sm leading-relaxed text-foreground">{listing.description}</p>
          )}

          <Link href={`/u/${listing.user.username}`} className="mb-5 flex w-fit items-center gap-2">
            <Avatar src={listing.user.avatarUrl} username={listing.user.username} size="sm" />
            <span className="text-sm font-medium hover:underline">{listing.user.username}</span>
          </Link>

          <div className="mt-auto flex gap-3">
            {isOwner ? (
              <ListingStatusControl listingId={listing.id} status={listing.status} />
            ) : (
              <StartConversationButton targetUserId={listing.user.id} isAuthenticated={Boolean(viewer)} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
