import { NextResponse } from "next/server";

export const runtime = "nodejs";

type RouteMode = "driving" | "walking" | "cycling";

const profiles: Record<RouteMode, { service: string; profile: string }> = {
  driving: { service: "routed-car", profile: "driving" },
  walking: { service: "routed-foot", profile: "driving" },
  cycling: { service: "routed-bike", profile: "driving" },
};

const requestTimes = new Map<string, number[]>();

function clientKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

function allow(client: string, limit: number): boolean {
  const now = Date.now();
  const recent = (requestTimes.get(client) ?? []).filter((time) => now - time < 60_000);
  if (recent.length >= limit) return false;
  recent.push(now);
  requestTimes.set(client, recent);
  return true;
}

const isCoordinate = (value: unknown): value is [number, number] =>
  Array.isArray(value) &&
  value.length === 2 &&
  value.every((part) => typeof part === "number" && Number.isFinite(part)) &&
  value[0] >= 60 &&
  value[0] <= 78 &&
  value[1] >= 23 &&
  value[1] <= 38;

export async function POST(request: Request) {
  if (!allow(clientKey(request), 12)) {
    return NextResponse.json(
      { error: "Too many route requests. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  let body: { origin?: unknown; destination?: unknown; mode?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!isCoordinate(body.origin) || !isCoordinate(body.destination)) {
    return NextResponse.json(
      { error: "Choose valid start and destination points in Pakistan." },
      { status: 400 },
    );
  }
  if (body.mode !== "driving" && body.mode !== "walking" && body.mode !== "cycling") {
    return NextResponse.json({ error: "Choose a supported travel mode." }, { status: 400 });
  }

  const [fromLng, fromLat] = body.origin;
  const [toLng, toLat] = body.destination;
  const provider = profiles[body.mode];
  const url = new URL(
    `https://routing.openstreetmap.de/${provider.service}/route/v1/${provider.profile}/${fromLng},${fromLat};${toLng},${toLat}`,
  );
  url.search = new URLSearchParams({
    alternatives: "true",
    geometries: "geojson",
    overview: "full",
    steps: "false",
  }).toString();

  try {
    const response = await fetch(url, {
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "User-Agent": "SafeSafar/1.0 (synthetic demonstration workspace)",
      },
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return NextResponse.json(
          { error: "The community routing service is rate limited. Please try again shortly." },
          { status: 429, headers: { "Retry-After": response.headers.get("Retry-After") || "30" } },
        );
      }
      return NextResponse.json(
        { error: "The OpenStreetMap routing service could not calculate this route. Please adjust the points or try again." },
        { status: 502 },
      );
    }

    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || !("code" in data) || data.code !== "Ok") {
      return NextResponse.json({ error: "The routing provider returned an invalid response." }, { status: 502 });
    }

    const rawRoutes = "routes" in data && Array.isArray(data.routes) ? data.routes : [];
    const routes = rawRoutes.slice(0, 3).flatMap((route) => {
      if (!route || typeof route !== "object") return [];
      const item = route as {
        distance?: unknown;
        duration?: unknown;
        geometry?: { type?: unknown; coordinates?: unknown };
      };
      if (
        typeof item.distance !== "number" ||
        !Number.isFinite(item.distance) ||
        typeof item.duration !== "number" ||
        !Number.isFinite(item.duration) ||
        item.geometry?.type !== "LineString" ||
        !Array.isArray(item.geometry.coordinates) ||
        !item.geometry.coordinates.every(
          (point) =>
            Array.isArray(point) &&
            point.length === 2 &&
            point.every((part) => typeof part === "number" && Number.isFinite(part)),
        )
      ) {
        return [];
      }
      return [
        {
          distance: item.distance,
          duration: item.duration,
          geometry: { type: "LineString" as const, coordinates: item.geometry.coordinates as [number, number][] },
        },
      ];
    });

    if (routes.length === 0) {
      return NextResponse.json({ error: "The routing provider returned no usable route geometry." }, { status: 502 });
    }

    return NextResponse.json(
      { routes, mode: body.mode, attribution: "Routing: OpenStreetMap contributors / routing.openstreetmap.de" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (cause) {
    const timedOut = cause instanceof Error && (cause.name === "TimeoutError" || cause.name === "AbortError");
    return NextResponse.json(
      {
        error: timedOut
          ? "The OpenStreetMap routing service timed out. Please try again."
          : "The routing service could not be reached. Check your connection and try again.",
      },
      { status: timedOut ? 504 : 502 },
    );
  }
}
