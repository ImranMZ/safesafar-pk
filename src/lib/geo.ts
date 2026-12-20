export type LatLng = { lat: number; lng: number };

export function isPakistanCoordinate(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= 23 && lat <= 38 && lng >= 60 && lng <= 78;
}

/** Great-circle distance in kilometres. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Approximate distance (km) from a point to a GeoJSON-style [lng, lat] line.
 * Used only to display illustrative synthetic scenarios near a planned route.
 */
export function distancePointToRouteKm(point: LatLng, line: [number, number][]): number {
  if (!line.length) return Number.POSITIVE_INFINITY;
  const scaleX = 111.32 * Math.cos((point.lat * Math.PI) / 180);
  const scaleY = 110.57;
  if (line.length === 1) {
    return Math.hypot((point.lng - line[0][0]) * scaleX, (point.lat - line[0][1]) * scaleY);
  }
  let best = Number.POSITIVE_INFINITY;
  for (let i = 1; i < line.length; i += 1) {
    const ax = (line[i - 1][0] - point.lng) * scaleX;
    const ay = (line[i - 1][1] - point.lat) * scaleY;
    const bx = (line[i][0] - point.lng) * scaleX;
    const by = (line[i][1] - point.lat) * scaleY;
    const dx = bx - ax;
    const dy = by - ay;
    const denom = dx * dx + dy * dy;
    const t = denom === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / denom));
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return best;
}

/** Convert GeoJSON [lng, lat] coordinates into Leaflet [lat, lng] positions. */
export function toLatLngs(coords: [number, number][]): [number, number][] {
  return coords.map(([lng, lat]) => [lat, lng]);
}

export function routeBounds(coords: [number, number][]): [[number, number], [number, number]] | null {
  if (!coords.length) return null;
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  for (const [lng, lat] of coords) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }
  return [
    [minLat, minLng],
    [maxLat, maxLng],
  ];
}

/** Interpolate a position along a GeoJSON [lng, lat] line for the ride simulator. */
export function pointAlongRoute(coords: [number, number][], fraction: number): LatLng | null {
  if (!coords.length) return null;
  if (coords.length === 1) return { lat: coords[0][1], lng: coords[0][0] };
  const clamped = Math.max(0, Math.min(1, fraction));
  const lengths: number[] = [];
  let total = 0;
  for (let i = 1; i < coords.length; i += 1) {
    const a = { lat: coords[i - 1][1], lng: coords[i - 1][0] };
    const b = { lat: coords[i][1], lng: coords[i][0] };
    const d = distanceKm(a, b);
    lengths.push(d);
    total += d;
  }
  if (total === 0) return { lat: coords[0][1], lng: coords[0][0] };
  let target = clamped * total;
  for (let i = 0; i < lengths.length; i += 1) {
    if (target <= lengths[i] || i === lengths.length - 1) {
      const t = lengths[i] === 0 ? 0 : Math.min(1, target / lengths[i]);
      return {
        lat: coords[i][1] + (coords[i + 1][1] - coords[i][1]) * t,
        lng: coords[i][0] + (coords[i + 1][0] - coords[i][0]) * t,
      };
    }
    target -= lengths[i];
  }
  return null;
}
