import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Calendar } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Avatar } from "@/components/ui/avatar";
import { RsvpButton } from "@/components/events/rsvp-button";
import { EventsMapSection } from "@/components/events/events-map-section";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ eventId: string }>;
}): Promise<Metadata> {
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { title: true } });
  return { title: event?.title ?? "Event" };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const viewer = await getCurrentUser();

  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      host: { select: { id: true, username: true, avatarUrl: true } },
      attendees: {
        take: 12,
        orderBy: { createdAt: "desc" },
        include: { user: { select: { id: true, username: true, avatarUrl: true } } },
      },
      _count: { select: { attendees: true } },
    },
  });
  if (!event) notFound();

  const isGoing = viewer ? event.attendees.some((a) => a.user.id === viewer.id) : false;

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 md:py-10">
      <div className="mb-6 rounded-2xl border border-border bg-surface p-5">
        <h1 className="mb-3 font-display text-2xl font-semibold tracking-tight">{event.title}</h1>

        <div className="mb-4 flex flex-wrap items-center gap-4 text-sm text-muted">
          <span className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4" />
            {event.startTime.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
          </span>
          {event.location && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4" /> {event.location}
            </span>
          )}
        </div>

        <Link href={`/u/${event.host.username}`} className="mb-4 flex w-fit items-center gap-2">
          <Avatar src={event.host.avatarUrl} username={event.host.username} size="sm" />
          <span className="text-sm">
            Hosted by <span className="font-medium hover:underline">@{event.host.username}</span>
          </span>
        </Link>

        {event.description && <p className="mb-5 whitespace-pre-wrap text-sm leading-relaxed">{event.description}</p>}

        <RsvpButton eventId={event.id} initialGoing={isGoing} isAuthenticated={Boolean(viewer)} />
      </div>

      {event.lat != null && event.lng != null && (
        <div className="mb-6">
          <EventsMapSection events={[{ id: event.id, title: event.title, lat: event.lat, lng: event.lng, startTime: event.startTime }]} />
        </div>
      )}

      <div>
        <h2 className="mb-3 font-display text-lg font-semibold">{event._count.attendees} going</h2>
        {event.attendees.length === 0 ? (
          <p className="text-sm text-muted">No one has RSVP&apos;d yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-3">
            {event.attendees.map((a) => (
              <li key={a.user.id}>
                <Link href={`/u/${a.user.username}`} className="flex items-center gap-2 rounded-full border border-border py-1.5 pl-1.5 pr-3">
                  <Avatar src={a.user.avatarUrl} username={a.user.username} size="sm" />
                  <span className="text-sm font-medium">@{a.user.username}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
