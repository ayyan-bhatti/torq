import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Calendar, MapPin } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { EventsMapSection } from "@/components/events/events-map-section";

export const metadata: Metadata = { title: "Events" };

export default async function EventsPage() {
  const events = await prisma.event.findMany({
    where: { startTime: { gte: new Date() } },
    orderBy: { startTime: "asc" },
    take: 50,
    include: { host: { select: { username: true } }, _count: { select: { attendees: true } } },
  });

  const mappable = events
    .filter((e) => e.lat != null && e.lng != null)
    .map((e) => ({ id: e.id, title: e.title, lat: e.lat as number, lng: e.lng as number, startTime: e.startTime }));

  return (
    <div className="mx-auto max-w-4xl px-5 py-10 md:px-8 md:py-14">
      <PageHeader
        label="Meets & cruises"
        title="Events"
        meta={
          <Link
            href="/events/new"
            className="flex h-10 items-center gap-1.5 rounded-full bg-accent px-4 text-sm font-semibold text-accent-foreground transition-transform hover:scale-[1.02]"
          >
            <Plus className="h-4 w-4" /> New event
          </Link>
        }
      />

      {mappable.length > 0 && (
        <div className="mb-6">
          <EventsMapSection events={mappable} />
        </div>
      )}

      {events.length === 0 ? (
        <EmptyState icon={Calendar} title="No upcoming events" description="Be the first to plan a meet." />
      ) : (
        <ul className="flex flex-col gap-3">
          {events.map((event) => (
            <li key={event.id}>
              <Link
                href={`/events/${event.id}`}
                className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 transition-colors hover:bg-surface-elevated"
              >
                <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-surface-elevated">
                  <span className="text-xs font-medium uppercase text-accent">
                    {event.startTime.toLocaleDateString(undefined, { month: "short" })}
                  </span>
                  <span className="font-display text-lg font-semibold leading-none">{event.startTime.getDate()}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display font-semibold">{event.title}</p>
                  <p className="truncate text-sm text-muted">Hosted by @{event.host.username}</p>
                  {event.location && (
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted">
                      <MapPin className="h-3 w-3 shrink-0" /> {event.location}
                    </p>
                  )}
                </div>
                <span className="shrink-0 text-xs text-muted">{event._count.attendees} going</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
