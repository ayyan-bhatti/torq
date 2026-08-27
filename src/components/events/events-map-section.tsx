"use client";

import dynamic from "next/dynamic";
import { PageSpinner } from "@/components/ui/spinner";
import type { MapEvent } from "@/components/events/events-map";

const EventsMap = dynamic(() => import("@/components/events/events-map").then((m) => m.EventsMap), {
  ssr: false,
  loading: () => <PageSpinner />,
});

export function EventsMapSection({ events }: { events: MapEvent[] }) {
  return (
    <div className="h-72 overflow-hidden rounded-2xl border border-border sm:h-96">
      <EventsMap events={events} />
    </div>
  );
}
