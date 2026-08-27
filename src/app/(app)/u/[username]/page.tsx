import type { Metadata } from "next";
import { VerifiedBadge } from "@/components/ui/verified-badge";
import { cache } from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Camera, Car as CarIcon, Heart, MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";
import { FollowButton } from "@/components/follow-button";
import { StartConversationButton } from "@/components/messages/start-conversation-button";
import { cn } from "@/lib/utils";
import { pluralize } from "@/lib/site";

const getProfile = cache(async (username: string) =>
  prisma.user.findUnique({
    // Handles are stored lowercase, so /u/Ayyan resolves the same as /u/ayyan.
    where: { username: username.toLowerCase() },
    include: {
      _count: { select: { posts: true, followers: true, following: true } },
      posts: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          imageUrls: true,
          repostOf: { select: { id: true, imageUrls: true } },
          _count: { select: { likes: true, comments: true } },
        },
      },
      cars: { orderBy: { createdAt: "desc" } },
    },
  })
);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfile(username);
  if (!profile) return { title: `@${username}` };

  const description =
    profile.bio ??
    `${pluralize(profile._count.posts, "post")} · ${pluralize(profile._count.followers, "follower")} on Torq.`;

  return {
    title: `@${profile.username}`,
    description,
    openGraph: {
      type: "profile",
      title: `@${profile.username}`,
      description,
      url: `/u/${profile.username}`,
    },
    twitter: { card: "summary_large_image", title: `@${profile.username}`, description },
  };
}

export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { username } = await params;
  const { tab } = await searchParams;
  const activeTab = tab === "garage" ? "garage" : "posts";
  const viewer = await getCurrentUser();

  const profile = await getProfile(username);
  if (!profile) notFound();

  const isOwnProfile = viewer?.id === profile.id;
  const isFollowing = viewer
    ? Boolean(
        await prisma.follow.findUnique({
          where: { followerId_followingId: { followerId: viewer.id, followingId: profile.id } },
        })
      )
    : false;

  const staffBadge = profile.role === "owner" ? "Owner" : profile.role === "admin" ? "Admin" : null;

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 md:px-8 md:py-14">
      {/* Masthead */}
      <header className="mb-12">
        <span className="label mb-4 block">Profile</span>

        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-5">
            <Avatar src={profile.avatarUrl} username={profile.username} size="xl" />
            <div className="min-w-0 pb-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="flex items-center gap-2 font-display text-headline font-semibold tracking-tight">
                  @{profile.username}
                  {profile.verified && <VerifiedBadge size="lg" />}
                </h1>
                {staffBadge && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-accent">
                    <ShieldCheck className="h-3 w-3" />
                    {staffBadge}
                  </span>
                )}
              </div>
              {profile.fullName && (
                <p className="mt-1.5 text-[15px] font-medium text-foreground">{profile.fullName}</p>
              )}
              {profile.location && (
                <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
                  <MapPin className="h-3.5 w-3.5" /> {profile.location}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 gap-2">
            {isOwnProfile ? (
              <Link
                href="/settings"
                className="inline-flex h-10 items-center rounded-full border border-border px-5 text-sm font-medium transition-colors hover:border-border-strong hover:bg-white/5"
              >
                Edit profile
              </Link>
            ) : (
              <>
                <FollowButton
                  targetUserId={profile.id}
                  initialFollowing={isFollowing}
                  isAuthenticated={Boolean(viewer)}
                />
                <StartConversationButton targetUserId={profile.id} isAuthenticated={Boolean(viewer)} />
              </>
            )}
          </div>
        </div>

        {profile.bio && (
          <p className="mt-6 max-w-2xl whitespace-pre-wrap text-[15px] leading-relaxed text-muted">
            {profile.bio}
          </p>
        )}

        {/* Stat strip */}
        <dl className="mt-8 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-border bg-border">
          <Stat label="Posts" value={profile._count.posts} />
          <Stat
            label="Followers"
            value={profile._count.followers}
            href={`/u/${profile.username}/followers`}
          />
          <Stat
            label="Following"
            value={profile._count.following}
            href={`/u/${profile.username}/following`}
          />
        </dl>
      </header>

      {/* Tabs */}
      <div className="mb-8 flex gap-6 border-b border-border">
        <TabLink href={`/u/${profile.username}`} active={activeTab === "posts"} label="Posts" />
        <TabLink
          href={`/u/${profile.username}?tab=garage`}
          active={activeTab === "garage"}
          label="Garage"
        />
      </div>

      {activeTab === "posts" ? (
        profile.posts.length === 0 ? (
          <EmptyState icon={Camera} title="No posts yet" />
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
            {profile.posts.map((post, i) => {
              // A repost shows the original's imagery and links to it.
              const cover = post.imageUrls[0] ?? post.repostOf?.imageUrls[0];
              const href = `/post/${post.repostOf?.id ?? post.id}`;

              return (
                <Link
                  key={post.id}
                  href={href}
                  className="frame group relative aspect-square overflow-hidden rounded-xl bg-surface"
                >
                  {cover && (
                    <Image
                      src={cover}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="(max-width: 640px) 50vw, 300px"
                      priority={i < 6}
                    />
                  )}
                  <div className="absolute inset-0 flex items-end justify-start bg-gradient-to-t from-black/70 via-transparent to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <div className="flex items-center gap-3 text-xs text-white">
                      <span className="flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5" /> {post._count.likes}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageCircle className="h-3.5 w-3.5" /> {post._count.comments}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )
      ) : profile.cars.length === 0 ? (
        <EmptyState icon={CarIcon} title="No cars in the garage yet" />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {profile.cars.map((car) => (
            <Link
              key={car.id}
              href={`/cars/${car.id}`}
              className="hover-lift frame group overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <div className="relative aspect-video bg-surface-elevated">
                {car.coverImageUrl && (
                  <Image
                    src={car.coverImageUrl}
                    alt={`${car.make} ${car.model}`}
                    fill
                    className="object-cover"
                    sizes="(max-width: 640px) 100vw, 400px"
                  />
                )}
              </div>
              <div className="p-5">
                <span className="label">{car.year}</span>
                <p className="mt-1.5 font-display text-title font-semibold transition-colors group-hover:text-accent">
                  {car.make} {car.model}
                </p>
                {car.trim && <p className="mt-1 text-sm text-muted">{car.trim}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, href }: { label: string; value: number; href?: string }) {
  const content = (
    <>
      <dt className="label">{label}</dt>
      <dd className="numeric mt-1.5 text-2xl font-semibold text-foreground">{value}</dd>
    </>
  );

  const className = "flex flex-col bg-background px-5 py-4 transition-colors";

  return href ? (
    <Link href={href} className={cn(className, "hover:bg-surface")}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}

function TabLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "relative -mb-px border-b-2 pb-3 text-sm font-medium transition-colors",
        active ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground"
      )}
    >
      {label}
    </Link>
  );
}
