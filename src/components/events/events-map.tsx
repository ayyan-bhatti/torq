"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import Link from "next/link";
import "leaflet/dist/leaflet.css";
import { ensureLeafletIcons } from "@/components/events/leaflet-setup";

export interface MapEvent {
  id: string;
  title: string;
  lat: number;
  lng: number;
  startTime: string | Date;
}

const DEFAULT_CENTER: [number, number] = [39.8283, -98.5795]; // continental US center

export function EventsMap({ events }: { events: MapEvent[] }) {
  useEffect(() => {
    ensureLeafletIcons();
  }, []);

  const center: [number, number] = events[0] ? [events[0].lat, events[0].lng] : DEFAULT_CENTER;

  return (
    <MapContainer
      center={center}
      zoom={events.length > 0 ? 6 : 4}
      scrollWheelZoom={false}
      className="h-full w-full rounded-2xl"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {events.map((event) => (
        <Marker key={event.id} position={[event.lat, event.lng]}>
          <Popup>
            <Link href={`/events/${event.id}`} className="font-medium text-accent">
              {event.title}
            </Link>
            <br />
            <span className="text-xs">{new Date(event.startTime).toLocaleDateString()}</span>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
