import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Plus, Gauge, DollarSign } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { DeleteBuildLogButton } from "@/components/garage/delete-build-log-button";
import { formatRelativeTime, formatCurrency } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ carId: string }>;
}): Promise<Metadata> {
  const { carId } = await params;
  const car = await prisma.car.findUnique({ where: { id: carId }, select: { make: true, model: true, year: true } });
  return { title: car ? `${car.year} ${car.make} ${car.model}` : "Car" };
}

export default async function CarDetailPage({
  params,
}: {
  params: Promise<{ carId: string }>;
}) {
  const { carId } = await params;
  const viewer = await getCurrentUser();

  const car = await prisma.car.findUnique({
    where: { id: carId },
    include: {
      user: { select: { id: true, username: true, avatarUrl: true } },
      buildLogEntries: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!car) notFound();

  const isOwner = viewer?.id === car.user.id;
  const mods = Array.isArray(car.mods) ? (car.mods as unknown[]).filter((m): m is string => typeof m === "string") : [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:py-10">
      <div className="mb-6 overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="relative aspect-video bg-surface-elevated">
          {car.coverImageUrl && <Image src={car.coverImageUrl} alt={`${car.make} ${car.model}`} fill priority className="object-cover" />}
        </div>
        <div className="p-5">
          <div className="mb-3 flex items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-semibold tracking-tight">
                {car.year} {car.make} {car.model}
              </h1>
              {car.trim && <p className="text-sm text-muted">{car.trim}</p>}
            </div>
            {isOwner && (
              <Link href={`/garage/${car.id}/edit`} className="shrink-0 rounded-full border border-border px-4 py-2 text-sm font-medium hover:bg-white/5">
                Edit
              </Link>
            )}
          </div>

          <Link href={`/u/${car.user.username}`} className="mb-4 flex w-fit items-center gap-2">
            <Avatar src={car.user.avatarUrl} username={car.user.username} size="sm" />
            <span className="text-sm font-medium hover:underline">{car.user.username}</span>
          </Link>

          {mods.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {mods.map((mod) => (
                <Badge key={mod}>{mod}</Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold tracking-tight">Build log</h2>
        {isOwner && (
          <Link
            href={`/cars/${car.id}/log/new`}
            className="flex h-9 items-center gap-1.5 rounded-full bg-accent px-3.5 text-sm font-semibold text-accent-foreground"
          >
            <Plus className="h-4 w-4" /> Add entry
          </Link>
        )}
      </div>

      {car.buildLogEntries.length === 0 ? (
        <EmptyState icon={Plus} title="No build log entries yet" description="Log your first mod to start the timeline." />
      ) : (
        <ol className="relative space-y-6 border-l border-border pl-6">
          {car.buildLogEntries.map((entry) => (
            <li key={entry.id} className="relative">
              <span className="absolute -left-[27px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent" />
              <div className="rounded-xl border border-border bg-surface p-4">
                <div className="mb-1 flex items-start justify-between gap-3">
                  <p className="font-display font-semibold text-foreground">{entry.title}</p>
                  {isOwner && <DeleteBuildLogButton entryId={entry.id} />}
                </div>
                <p className="mb-2 text-xs text-muted">{formatRelativeTime(entry.createdAt)}</p>
                {entry.description && <p className="mb-3 text-sm leading-relaxed text-foreground">{entry.description}</p>}

                {entry.imageUrls.length > 0 && (
                  <div className="mb-3 grid grid-cols-3 gap-2">
                    {entry.imageUrls.map((url) => (
                      <div key={url} className="relative aspect-square overflow-hidden rounded-lg">
                        <Image src={url} alt={entry.title} fill className="object-cover" sizes="200px" />
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-4 text-xs text-muted">
                  {entry.mileage != null && (
                    <span className="flex items-center gap-1">
                      <Gauge className="h-3.5 w-3.5" /> {entry.mileage.toLocaleString()} mi
                    </span>
                  )}
                  {entry.cost != null && (
                    <span className="flex items-center gap-1">
                      <DollarSign className="h-3.5 w-3.5" /> {formatCurrency(entry.cost.toString())}
                    </span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
