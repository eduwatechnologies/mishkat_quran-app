// Small geospatial helpers used by the Mosque Finder. No dependencies.

export type Coords = { lat: number; lng: number };

const R = 6371000; // Earth radius in metres
const toRad = (d: number) => (d * Math.PI) / 180;
const toDeg = (r: number) => (r * 180) / Math.PI;

// Great-circle distance between two points, in metres.
export function haversine(a: Coords, b: Coords): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

// Initial bearing from a to b, in degrees clockwise from true north (0-360).
export function bearing(a: Coords, b: Coords): number {
  const dLng = toRad(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(toRad(b.lat));
  const x =
    Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) -
    Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

const COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
export function compass(deg: number): string {
  return COMPASS[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}

// "450 m" or "1.2 km"
export function formatDistance(m: number | null | undefined): string {
  if (m == null || !isFinite(m)) return "";
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`;
}

// Rough travel estimates from straight-line distance (~1.3x road factor).
export function travelMinutes(m: number): { walk: number; drive: number } {
  const road = m * 1.3;
  return { walk: Math.max(1, Math.round(road / 1.4 / 60)), drive: Math.max(1, Math.round(road / 8.3 / 60)) };
}

// Universal Google Maps directions link. Opens the installed maps app when
// available, otherwise the browser; used instead of shipping a routing SDK.
export function mapsDirUrl(lat: number, lng: number, mode: "driving" | "walking" = "driving"): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=${mode}`;
}

