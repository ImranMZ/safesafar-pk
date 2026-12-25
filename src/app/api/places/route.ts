import { NextResponse } from "next/server";
import { searchLocalPlaces } from "@/lib/places";

export const runtime = "nodejs";

type PlaceResult = {
  id: string;
  label: string;
  detail: string;
  lat: number;
  lng: number;
  source: "nominatim" | "photon" | "synthetic-fallback" | "public-reference" | "preset";
};

const PK_BOUNDS = { minLat: 23, maxLat: 38, minLng: 60, maxLng: 78 };
const inPakistan = (lat: number, lng: number) =>
  Number.isFinite(lat) && Number.isFinite(lng) && lat >= PK_BOUNDS.minLat && lat <= PK_BOUNDS.maxLat && lng >= PK_BOUNDS.minLng && lng <= PK_BOUNDS.maxLng;

const cache = new Map<string, { expiresAt: number; results: PlaceResult[] }>();
const requestTimes = new Map<string, number[]>();
let lastNominatimAt = 0;

function clientKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

function allow(client: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (requestTimes.get(client) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    requestTimes.set(client, recent);
    return false;
  }
  recent.push(now);
  requestTimes.set(client, recent);
  if (requestTimes.size > 1500) {
    for (const [key, times] of requestTimes) {
      if (!times.length || now - times[times.length - 1] > windowMs) requestTimes.delete(key);
    }
  }
  return true;
}

function localResults(query: string): PlaceResult[] {
  return searchLocalPlaces(query, 8).map((place) => ({
    id: place.id,
    label: place.label,
    detail: place.detail,
    lat: place.lat,
    lng: place.lng,
    source: place.kind === "poi" || place.kind === "district" ? (place.source as PlaceResult["source"]) : "synthetic-fallback",
  }));
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 120) {
    return NextResponse.json(
      { error: "Enter a place name between 2 and 120 characters." },
      { status: 400 },
    );
  }
  if (!allow(clientKey(request), 30, 60_000)) {
    return NextResponse.json(
      { error: "Too many place searches. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  const cacheKey = query.toLocaleLowerCase("en");
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json({ results: cached.results, source: cached.results[0]?.source ?? "cache" });
  }

  const local = localResults(query);
  const remote: PlaceResult[] = [];

  // Provider 1: Nominatim (OpenStreetMap). Keep to the public usage policy.
  try {
    const wait = Math.max(0, 1100 - (Date.now() - lastNominatimAt));
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastNominatimAt = Date.now();
    const params = new URLSearchParams({
      q: query,
      format: "jsonv2",
      addressdetails: "1",
      limit: "6",
      countrycodes: "pk",
    });
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
      headers: {
        Accept: "application/json",
        "User-Agent": "SafeSafar/1.0 (synthetic demonstration workspace)",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (response.ok) {
      const payload: unknown = await response.json();
      if (Array.isArray(payload)) {
        for (const item of payload) {
          if (!item || typeof item !== "object") continue;
          const row = item as { place_id?: unknown; display_name?: unknown; lat?: unknown; lon?: unknown };
          if (typeof row.place_id !== "number" || typeof row.display_name !== "string") continue;
          const lat = Number(row.lat);
          const lng = Number(row.lon);
          if (!inPakistan(lat, lng)) continue;
          const parts = row.display_name.split(",").map((part) => part.trim());
          remote.push({
            id: `osm-${row.place_id}`,
            label: parts.slice(0, 2).join(", ") || row.display_name,
            detail: parts.slice(2).join(", ") || "OpenStreetMap result · Pakistan",
            lat,
            lng,
            source: "nominatim",
          });
          if (remote.length >= 5) break;
        }
      }
    }
  } catch {
    // fall through to Photon
  }

  // Provider 2: Photon (OpenStreetMap-based) limited to Pakistan.
  if (remote.length === 0) {
    try {
      const params = new URLSearchParams({ q: query, limit: "10", lang: "en" });
      const response = await fetch(`https://photon.komoot.io/api/?${params}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(7000),
      });
      if (response.ok) {
        const payload: unknown = await response.json();
        const features =
          payload && typeof payload === "object" && "features" in payload && Array.isArray(payload.features)
            ? payload.features
            : [];
        for (const feature of features) {
          if (!feature || typeof feature !== "object") continue;
          const props = "properties" in feature && feature.properties && typeof feature.properties === "object"
            ? (feature.properties as Record<string, unknown>)
            : {};
          const geometry = "geometry" in feature && feature.geometry && typeof feature.geometry === "object"
            ? (feature.geometry as { coordinates?: unknown })
            : {};
          const coords = Array.isArray(geometry.coordinates) ? geometry.coordinates : [];
          const lng = Number(coords[0]);
          const lat = Number(coords[1]);
          if (!inPakistan(lat, lng)) continue;
          const country = typeof props.country === "string" ? props.country : "";
          if (country && !country.toLowerCase().includes("pakistan")) continue;
          const label = [props.name, props.city, props.state].filter((part): part is string => typeof part === "string" && part.length > 0).join(", ");
          if (!label) continue;
          remote.push({
            id: `photon-${String(props.osm_id ?? remote.length)}-${remote.length}`,
            label: label.split(", ").slice(0, 2).join(", "),
            detail: [typeof props.street === "string" ? props.street : "", typeof props.city === "string" ? props.city : "", "Pakistan"].filter(Boolean).join(", "),
            lat,
            lng,
            source: "photon",
          });
          if (remote.length >= 5) break;
        }
      }
    } catch {
      // fall through to synthetic fallback
    }
  }

  const seen = new Set<string>();
  const results = [...local, ...remote].filter((place) => {
    const key = `${place.label.toLocaleLowerCase("en")}|${place.lat.toFixed(3)}|${place.lng.toFixed(3)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 8);

  if (results.length > 0) {
    cache.set(cacheKey, { expiresAt: Date.now() + 10 * 60_000, results });
  }
  return NextResponse.json(
    { results, source: results[0]?.source ?? "none" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
