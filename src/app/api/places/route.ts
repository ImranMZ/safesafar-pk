import { NextResponse } from "next/server";
import facilities from "@/data/synthetic/facilities.json";

export const runtime = "nodejs";

type PlaceResult = {
  id: string;
  label: string;
  detail: string;
  lat: number;
  lng: number;
  source: "nominatim" | "photon" | "synthetic-fallback";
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

function syntheticFallback(query: string): PlaceResult[] {
  const needle = query.toLocaleLowerCase("en");
  const districts: { label: string; lat: number; lng: number }[] = [
    { label: "Lahore", lat: 31.5204, lng: 74.3587 },
    { label: "Faisalabad", lat: 31.4504, lng: 73.135 },
    { label: "Rawalpindi", lat: 33.5651, lng: 73.0169 },
    { label: "Multan", lat: 30.1575, lng: 71.5249 },
    { label: "Gujranwala", lat: 32.1877, lng: 74.1945 },
    { label: "Sialkot", lat: 32.4945, lng: 74.5229 },
    { label: "Bahawalpur", lat: 29.3956, lng: 71.6836 },
    { label: "Sargodha", lat: 32.0836, lng: 72.6711 },
    { label: "Sheikhupura", lat: 31.7167, lng: 73.985 },
    { label: "Rahim Yar Khan", lat: 28.4202, lng: 70.2952 },
    { label: "Dera Ghazi Khan", lat: 30.0561, lng: 70.6348 },
    { label: "Gujrat", lat: 32.5731, lng: 74.0789 },
  ];
  const items: PlaceResult[] = [];
  for (const district of districts) {
    if (district.label.toLocaleLowerCase("en").includes(needle)) {
      items.push({
        id: `syn-district-${district.label}`,
        label: `${district.label}, Punjab`,
        detail: "Punjab district centre · map reference (demo search fallback)",
        lat: district.lat,
        lng: district.lng,
        source: "synthetic-fallback",
      });
    }
  }
  const facilityRows = facilities as Array<{
    id: string;
    name: string;
    category_label: string;
    city_label: string;
    latitude: number;
    longitude: number;
    address: string;
  }>;
  for (const row of facilityRows) {
    if (items.length >= 8) break;
    if (row.name.toLocaleLowerCase("en").includes(needle) || row.city_label.toLocaleLowerCase("en").includes(needle)) {
      items.push({
        id: row.id,
        label: row.name,
        detail: `${row.category_label} · synthetic facility · ${row.address}`,
        lat: row.latitude,
        lng: row.longitude,
        source: "synthetic-fallback",
      });
    }
  }
  return items.slice(0, 6);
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

  let results: PlaceResult[] = [];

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
          results.push({
            id: `osm-${row.place_id}`,
            label: parts.slice(0, 2).join(", ") || row.display_name,
            detail: parts.slice(2).join(", ") || "OpenStreetMap result · Pakistan",
            lat,
            lng,
            source: "nominatim",
          });
          if (results.length >= 5) break;
        }
      }
    }
  } catch {
    // fall through to Photon
  }

  // Provider 2: Photon (OpenStreetMap-based) limited to Pakistan.
  if (results.length === 0) {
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
          results.push({
            id: `photon-${String(props.osm_id ?? results.length)}-${results.length}`,
            label: label.split(", ").slice(0, 2).join(", "),
            detail: [typeof props.street === "string" ? props.street : "", typeof props.city === "string" ? props.city : "", "Pakistan"].filter(Boolean).join(", "),
            lat,
            lng,
            source: "photon",
          });
          if (results.length >= 5) break;
        }
      }
    } catch {
      // fall through to synthetic fallback
    }
  }

  if (results.length === 0) {
    results = syntheticFallback(query);
  }

  if (results.length > 0) {
    cache.set(cacheKey, { expiresAt: Date.now() + 10 * 60_000, results });
  }
  return NextResponse.json(
    { results, source: results[0]?.source ?? "none" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
