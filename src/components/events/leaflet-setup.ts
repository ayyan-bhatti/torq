import L from "leaflet";
import marker2x from "leaflet/dist/images/marker-icon-2x.png";
import marker from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

// Leaflet's default marker icon paths break under bundlers (webpack/Turbopack)
// because they're resolved relative to a CSS file, not the JS bundle.
let configured = false;
export function ensureLeafletIcons() {
  if (configured) return;
  configured = true;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: (marker2x as unknown as { src: string }).src ?? (marker2x as unknown as string),
    iconUrl: (marker as unknown as { src: string }).src ?? (marker as unknown as string),
    shadowUrl: (markerShadow as unknown as { src: string }).src ?? (markerShadow as unknown as string),
  });
}
