"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { ensureLeafletIcons } from "@/components/events/leaflet-setup";

const DEFAULT_CENTER: [number, number] = [39.8283, -98.5795];

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export function LocationPicker() {
  const [position, setPosition] = useState<[number, number] | null>(null);

  useEffect(() => {
    ensureLeafletIcons();
  }, []);

  return (
    <div>
      <div className="h-64 w-full overflow-hidden rounded-xl border border-border">
        <MapContainer center={DEFAULT_CENTER} zoom={4} scrollWheelZoom className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onPick={(lat, lng) => setPosition([lat, lng])} />
          {position && <Marker position={position} />}
        </MapContainer>
      </div>
      <p className="mt-1.5 text-xs text-muted">
        {position ? `Pinned at ${position[0].toFixed(4)}, ${position[1].toFixed(4)}` : "Click the map to drop a pin (optional)"}
      </p>
      <input type="hidden" name="lat" value={position?.[0] ?? ""} />
      <input type="hidden" name="lng" value={position?.[1] ?? ""} />
    </div>
  );
}
