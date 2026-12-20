"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { MapView, type MapLine, type MapMarker, type MapTone } from "@/components/map/map-view";
import { PlaceSearch } from "@/components/place-search";
import { Icon, type IconName } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  InlineNote,
  PageHeader,
  ProgressBar,
  SelectInput,
  SuccessCheck,
  SyntheticBadge,
  SyntheticNotice,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { RIDE_MODE_LABELS, RIDE_STATUS_LABELS } from "@/lib/catalog";
import { pointAlongRoute, routeBounds, toLatLngs } from "@/lib/geo";
import { formatDateTime, formatDistanceMeters, formatMinutes, nowIso, timeAgo } from "@/lib/format";
import { presetPlace, type PlaceOption } from "@/lib/places";
import type { RideMode, RideSession, RideStatus } from "@/lib/demo/types";

const MODES: { key: RideMode; label: string; icon: IconName }[] = [
  { key: "driving", label: "Drive", icon: "car" },
  { key: "walking", label: "Walk", icon: "walk" },
  { key: "cycling", label: "Cycle", icon: "bike" },
];

const STATUS_TONE: Record<RideStatus, "teal" | "leaf" | "marigold" | "rose"> = {
  active: "teal",
  arrived: "leaf",
  overdue: "marigold",
  cancelled: "rose",
};

function illustrativeGeometry(from: { lat: number; lng: number }, to: { lat: number; lng: number }): [number, number][] {
  const midLng = (from.lng + to.lng) / 2 + (to.lat - from.lat) * 0.22;
  const midLat = (from.lat + to.lat) / 2 - (to.lng - from.lng) * 0.22;
  return [
    [from.lng, from.lat],
    [(from.lng * 0.72 + midLng * 0.28), (from.lat * 0.72 + midLat * 0.28)],
    [midLng, midLat],
    [(to.lng * 0.72 + midLng * 0.28), (to.lat * 0.72 + midLat * 0.28)],
    [to.lng, to.lat],
  ];
}

function rideGeometry(ride: RideSession): { coords: [number, number][]; illustrative: boolean } {
  if (ride.route && ride.route.length >= 2) return { coords: ride.route, illustrative: false };
  // Seeded or unavailable geometry: an obvious illustrative line around Lahore.
  return {
    coords: illustrativeGeometry({ lat: 31.5006, lng: 74.3138 }, { lat: 31.545, lng: 74.392 }),
    illustrative: true,
  };
}

export function RideSafetyClient() {
  const searchParams = useSearchParams();
  const { state, startRide, updateRide, addRideCheckIn } = useDemo();
  const requestedId = searchParams.get("id");

  const [origin, setOrigin] = useState<PlaceOption | null>(null);
  const [destination, setDestination] = useState<PlaceOption | null>(null);
  const [mode, setMode] = useState<RideMode>("driving");
  const [expectedMinutes, setExpectedMinutes] = useState(25);
  const [savedRouteId, setSavedRouteId] = useState("");
  const [geometryOverride, setGeometryOverride] = useState<SavedOverride | null>(null);
  const [starting, setStarting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [geometryNote, setGeometryNote] = useState<string | null>(null);
  const [running, setRunning] = useState(true);
  const [viewRideId, setViewRideId] = useState<string | null>(requestedId);
  const [celebrated, setCelebrated] = useState<string | null>(null);

  type SavedOverride = {
    distance: number;
    duration: number;
    geometry: [number, number][];
    mode: RideMode;
    label: string;
  };

  const activeRide = useMemo(() => state.rides.find((ride) => ride.status === "active") ?? null, [state.rides]);
  const savedRoutes = useMemo(() => state.savedItems.filter((item) => item.item_type === "route" && item.payload.route), [state.savedItems]);

  // Follow requested id once on mount.
  useEffect(() => {
    if (requestedId && state.rides.some((ride) => ride.id === requestedId)) {
      setViewRideId(requestedId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const displayedRide = useMemo(() => {
    if (viewRideId) {
      const found = state.rides.find((ride) => ride.id === viewRideId);
      if (found) return found;
    }
    if (activeRide) return activeRide;
    return state.rides[0] ?? null;
  }, [viewRideId, state.rides, activeRide]);

  const displayedIsActive = Boolean(displayedRide && activeRide && displayedRide.id === activeRide.id);

  // Simulated progress timer for the active session.
  useEffect(() => {
    if (!activeRide || !running) return;
    const timer = window.setInterval(() => {
      const next = Math.min(100, Math.round((activeRide.progress + 2.5) * 10) / 10);
      if (next >= 100) {
        updateRide(
          activeRide.id,
          { progress: 100, status: "arrived", ended_at: nowIso() },
          "Arrived safely at destination (simulated) — Safe Arrival complete.",
        );
        setRunning(false);
        setCelebrated(activeRide.id);
      } else {
        updateRide(activeRide.id, { progress: next });
      }
    }, 1500);
    return () => window.clearInterval(timer);
  }, [activeRide, running, updateRide]);

  const chooseSavedRoute = (id: string) => {
    setSavedRouteId(id);
    setFormError(null);
    if (!id) {
      setGeometryOverride(null);
      return;
    }
    const item = savedRoutes.find((entry) => entry.id === id);
    const route = item?.payload.route;
    if (!item || !route) return;
    const from: PlaceOption = {
      id: `saved-origin-${item.id}`,
      label: route.origin.label,
      detail: "Origin from a saved demo route",
      lat: route.origin.coordinates[1],
      lng: route.origin.coordinates[0],
      source: "saved-route",
    };
    const to: PlaceOption = {
      id: `saved-dest-${item.id}`,
      label: route.destination.label,
      detail: "Destination from a saved demo route",
      lat: route.destination.coordinates[1],
      lng: route.destination.coordinates[0],
      source: "saved-route",
    };
    setOrigin(from);
    setDestination(to);
    setMode(route.mode);
    setExpectedMinutes(Math.max(1, Math.round(route.duration / 60)));
    setGeometryOverride({ distance: route.distance, duration: route.duration, geometry: route.geometry, mode: route.mode, label: item.title });
  };

  const handleStart = async () => {
    if (!origin || !destination) {
      setFormError("Choose both a start and a destination.");
      return;
    }
    if (origin.lat === destination.lat && origin.lng === destination.lng) {
      setFormError("Choose two different places for the monitored ride.");
      return;
    }
    setStarting(true);
    setFormError(null);
    setGeometryNote(null);

    let geometry: [number, number][];
    let distanceM: number | null = null;
    let note = "";
    let usedSaved = false;

    if (geometryOverride) {
      geometry = geometryOverride.geometry;
      distanceM = geometryOverride.distance;
      note = `Session start uses saved demo route geometry (${geometryOverride.label}); OpenStreetMap routing was not called.`;
      usedSaved = true;
    } else {
      try {
        const response = await fetch("/api/routes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ origin: [origin.lng, origin.lat], destination: [destination.lng, destination.lat], mode }),
        });
        const payload = (await response.json()) as {
          routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
          error?: string;
        };
        if (!response.ok || !payload.routes?.[0]) throw new Error(payload.error ?? "Routing unavailable");
        geometry = payload.routes[0].geometry.coordinates;
        distanceM = payload.routes[0].distance;
        note = "Session start uses OpenStreetMap route geometry. Progress, check-ins, and location are simulated.";
      } catch {
        geometry = illustrativeGeometry(origin, destination);
        note = "OpenStreetMap routing was unavailable, so an illustrative straight-line demo geometry is used. This is not a real route; progress is simulated.";
      }
    }

    const id = startRide({
      origin_label: origin.label,
      destination_label: destination.label,
      mode,
      expected_minutes: Math.max(1, expectedMinutes || 25),
      route: geometry,
      distance_m: distanceM,
    });
    if (usedSaved && note) addRideCheckIn(id, note);
    else if (note) addRideCheckIn(id, note);
    setGeometryNote(note);
    setViewRideId(id);
    setRunning(true);
    setStarting(false);
    setSavedRouteId("");
    setGeometryOverride(null);
  };

  const confirmArrival = () => {
    if (!activeRide) return;
    updateRide(activeRide.id, { progress: 100, status: "arrived", ended_at: nowIso() }, "Arrived safely — confirmed in the simulated session.");
    setRunning(false);
    setCelebrated(activeRide.id);
  };

  const cancelRide = () => {
    if (!activeRide) return;
    updateRide(activeRide.id, { status: "cancelled", ended_at: nowIso() }, "Session cancelled in the simulated workspace. No one was notified.");
    setRunning(false);
  };

  const flagDelay = () => {
    if (!activeRide) return;
    addRideCheckIn(activeRide.id, "Delay flagged in the demo. In a real product this could alert trusted contacts — nothing is sent here.");
  };

  const previewContactNote = () => {
    if (!activeRide) return;
    const count = state.contacts.length;
    addRideCheckIn(activeRide.id, `Check-in preview prepared for ${count} trusted contact${count === 1 ? "" : "s"} (simulated — not sent).`);
  };

  // Map data for the displayed ride.
  const displayedGeometry = useMemo(() => (displayedRide ? rideGeometry(displayedRide) : null), [displayedRide]);
  const progress = displayedRide?.progress ?? 0;
  const position = displayedRide && displayedGeometry ? pointAlongRoute(displayedGeometry.coords, progress / 100) : null;

  const lines = useMemo<MapLine[]>(() => {
    if (!displayedRide || !displayedGeometry) return [];
    return [
      {
        id: `ride-line-${displayedRide.id}-${displayedGeometry.illustrative ? "demo" : "osm"}`,
        positions: toLatLngs(displayedGeometry.coords),
        color: "#0e4d3a",
        weight: 5,
        opacity: displayedRide.status === "active" ? 0.9 : 0.65,
        dashArray: displayedGeometry.illustrative ? "6 8" : undefined,
        className: displayedGeometry.illustrative ? "" : "route-line--primary",
      },
    ];
  }, [displayedRide, displayedGeometry]);

  const markers = useMemo<MapMarker[]>(() => {
    if (!displayedRide || !displayedGeometry) return [];
    const list: MapMarker[] = [];
    const start = displayedGeometry.coords[0];
    const end = displayedGeometry.coords[displayedGeometry.coords.length - 1];
    list.push({
      id: "ride-start",
      lat: start[1],
      lng: start[0],
      glyph: "A",
      tone: "emerald",
      zIndexOffset: 500,
      popup: { title: displayedRide.origin_label, meta: "Simulated ride start", body: displayedRide.id, note: "Synthetic session — no device location is used." },
    });
    list.push({
      id: "ride-end",
      lat: end[1],
      lng: end[0],
      glyph: "B",
      tone: "rose",
      zIndexOffset: 500,
      popup: { title: displayedRide.destination_label, meta: "Simulated ride destination", body: displayedRide.id, note: "Synthetic session — no device location is used." },
    });
    if (position) {
      const tone: MapTone = displayedRide.status === "arrived" ? "leaf" : displayedRide.status === "cancelled" ? "ink" : displayedRide.status === "overdue" ? "marigold" : "teal";
      list.push({
        id: `ride-position-${displayedRide.id}`,
        lat: position.lat,
        lng: position.lng,
        glyph: displayedRide.status === "arrived" ? "✓" : "S",
        tone,
        kind: "dot",
        pulse: displayedRide.status === "active",
        zIndexOffset: 900,
        popup: {
          title: displayedRide.status === "arrived" ? "Arrived safely (simulated)" : `Simulated position · ${Math.round(progress)}%`,
          meta: displayedRide.id,
          body: `${displayedRide.origin_label} → ${displayedRide.destination_label}`,
          note: "Illustrative marker only. No device or GPS location is read.",
        },
      });
    }
    return list;
  }, [displayedRide, displayedGeometry, position, progress]);

  const bounds = useMemo<[[number, number], [number, number]] | null>(() => {
    if (!displayedGeometry) return null;
    const b = routeBounds(displayedGeometry.coords);
    return b ? [[b[0][0] - 0.01, b[0][1] - 0.01], [b[1][0] + 0.01, b[1][1] + 0.01]] : null;
  }, [displayedGeometry]);

  const center: [number, number] =
    displayedGeometry ? [displayedGeometry.coords[0][1], displayedGeometry.coords[0][0]] : [31.5204, 74.3587];

  const history = [...state.rides].sort((a, b) => b.started_at.localeCompare(a.started_at));

  const quickDemo = () => {
    setOrigin(presetPlace("lhr"));
    setDestination(presetPlace("shk"));
    setMode("driving");
    setExpectedMinutes(40);
    setGeometryOverride(null);
    setSavedRouteId("");
    setFormError(null);
  };

  return (
    <div>
      <PageHeader
        kicker="Safe Arrival · Simulated ride monitoring"
        title="Ride safety"
        urdu="محفوظ آمد"
        description="Start a simulated monitored ride, watch progress along the route, and practise reassuring check-ins. No GPS is read, no message is sent, and no contact is alerted."
        icon="shield"
        actions={<Button href="/sos" size="sm" variant="secondary" icon="phone">SOS preview</Button>}
      />
      <SyntheticNotice className="mb-5" />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        {/* Left: active session or start form */}
        <div className="space-y-5">
          {activeRide ? (
            <Card className="overflow-hidden border-emerald/25">
              <div className="relative bg-gradient-to-br from-emerald to-[#0a3a2c] p-5 text-paper">
                <div className="jaali pointer-events-none absolute inset-0 opacity-[0.16]" aria-hidden="true" />
                <div className="relative flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-marigold">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-marigold opacity-70" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-marigold" />
                      </span>
                      Safe Arrival session · simulated
                    </p>
                    <h2 className="mt-2 font-display text-2xl font-semibold leading-tight tracking-[-0.02em]">
                      {activeRide.origin_label} <span className="text-marigold">→</span> {activeRide.destination_label}
                    </h2>
                    <p className="mt-1 text-xs text-paper/70">
                      {activeRide.id} · {RIDE_MODE_LABELS[activeRide.mode]} · expected {formatMinutes(activeRide.expected_minutes)} · started {timeAgo(activeRide.started_at)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRunning((v) => !v);
                      addRideCheckIn(activeRide.id, running ? "Simulated progress paused by the user." : "Simulated progress resumed by the user.");
                    }}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-paper/25 bg-white/10 px-3.5 text-xs font-semibold text-paper transition hover:bg-white/15"
                  >
                    <Icon name={running ? "pause" : "play"} className="h-3.5 w-3.5" />
                    {running ? "Pause simulation" : "Resume simulation"}
                  </button>
                </div>
                <div className="relative mt-5">
                  <div className="mb-1.5 flex items-end justify-between">
                    <span className="font-display text-4xl font-semibold tracking-[-0.03em]">{Math.round(activeRide.progress)}%</span>
                    <span className="text-xs text-paper/70">
                      {activeRide.progress >= 100 ? "Arrived" : `about ${formatMinutes(Math.max(1, activeRide.expected_minutes * (1 - activeRide.progress / 100)))} of simulated travel left`}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-pill bg-white/15">
                    <div className="h-full rounded-pill bg-marigold transition-[width] duration-700 ease-out" style={{ width: `${activeRide.progress}%` }} />
                  </div>
                  <div className="mt-2 flex justify-between text-[10px] font-semibold uppercase tracking-wider text-paper/55">
                    <span>Start</span>
                    <span>Simulated progress — not live location</span>
                    <span>Destination</span>
                  </div>
                </div>
              </div>
              <div className="space-y-3 p-5">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Button icon="check" onClick={confirmArrival} disabled={activeRide.progress >= 100}>I&apos;ve arrived safely</Button>
                  <Button variant="secondary" icon="shield" onClick={previewContactNote}>Preview contact check-in</Button>
                  <Button variant="secondary" icon="clock" onClick={flagDelay}>Flag a delay</Button>
                  <Button variant="ghost" icon="x" onClick={cancelRide} className="text-rose hover:bg-rose-soft">Cancel session</Button>
                </div>
                <InlineNote tone="marigold" icon="info">
                  Progress advances automatically every 1.5 seconds as a simulation. Nothing leaves this browser and no trusted
                  contact is messaged. <Link href="/sos" className="font-semibold underline underline-offset-2">See the SOS sharing preview</Link>.
                </InlineNote>
              </div>
            </Card>
          ) : (
            <Card className="p-5">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <p className="safar-kicker mb-1">Start a session</p>
                  <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">Plan a monitored ride</h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">
                    Choose two places and we&apos;ll draw a route, then simulate your progress and check-ins along it.
                  </p>
                </div>
                <Badge tone="teal" dot>Simulated</Badge>
              </div>

              {savedRoutes.length > 0 && (
                <Field label="Prefill from a saved route (optional)" htmlFor="ride-saved" className="mb-3.5" hint="Saved route geometry is reused directly; no routing request is made.">
                  <SelectInput id="ride-saved" value={savedRouteId} onChange={(event) => chooseSavedRoute(event.target.value)}>
                    <option value="">Don&apos;t use a saved route</option>
                    {savedRoutes.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
              )}

              <div className="space-y-3">
                <PlaceSearch
                  label="Start (A)"
                  value={origin}
                  onSelect={(place) => {
                    setOrigin(place);
                    setGeometryOverride(null);
                    setSavedRouteId("");
                    setFormError(null);
                  }}
                  placeholder="Search start place in Pakistan…"
                />
                <PlaceSearch
                  label="Destination (B)"
                  value={destination}
                  onSelect={(place) => {
                    setDestination(place);
                    setGeometryOverride(null);
                    setSavedRouteId("");
                    setFormError(null);
                  }}
                  placeholder="Search destination in Pakistan…"
                  tone="rose"
                />
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="safar-label">Travel mode</p>
                  <div className="grid grid-cols-3 gap-2">
                    {MODES.map((item) => {
                      const active = mode === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setMode(item.key);
                            setGeometryOverride(null);
                            setSavedRouteId("");
                          }}
                          className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                            active ? "border-emerald bg-emerald text-paper" : "border-line bg-white/70 text-inkSoft hover:border-emerald/30"
                          }`}
                        >
                          <Icon name={item.icon} className={`h-4 w-4 ${active ? "text-marigold" : "text-inkMuted"}`} />
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <Field label="Expected minutes" htmlFor="ride-expected">
                  <SelectInput id="ride-expected" value={String(expectedMinutes)} onChange={(event) => setExpectedMinutes(Number(event.target.value))}>
                    {[10, 15, 20, 25, 30, 40, 60, 90, 120].map((minutes) => (
                      <option key={minutes} value={minutes}>
                        {formatMinutes(minutes)}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
              </div>

              {formError && (
                <p className="mt-3 flex items-center gap-2 rounded-xl border border-rose/25 bg-rose-soft/70 px-3 py-2 text-[13px] font-medium text-rose-deep" role="alert">
                  <Icon name="alert" className="h-4 w-4 shrink-0" /> {formError}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button icon="play" loading={starting} onClick={() => void handleStart()} disabled={starting}>
                  {starting ? "Starting…" : "Start simulated session"}
                </Button>
                <Button variant="ghost" icon="sparkles" onClick={quickDemo}>Use quick demo places</Button>
              </div>
              {geometryNote && (
                <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-inkSoft" role="status">
                  <Icon name="info" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" /> {geometryNote}
                </p>
              )}
              <InlineNote tone="teal" icon="shield" className="mt-4">
                This is a practice simulation for a future Safe Arrival feature. It does not monitor a real journey, read
                your location, or contact anyone.
              </InlineNote>
            </Card>
          )}

          {celebrated && !activeRide && (
            <Card className="flex items-center gap-4 border-leaf/25 bg-leaf-soft/50 p-4">
              <SuccessCheck className="h-12 w-12 shrink-0" label="Arrived safely" />
              <div className="flex-1">
                <p className="font-display text-lg font-semibold text-ink">Arrived safely (simulated)</p>
                <p className="text-xs leading-relaxed text-inkSoft">
                  The demo session <strong>{celebrated}</strong> is complete. No one was actually notified.
                </p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setCelebrated(null)}>Dismiss</Button>
            </Card>
          )}

          {/* Check-in timeline for displayed ride */}
          {displayedRide && (
            <Card className="p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-ink">Check-in timeline</h2>
                  <p className="text-xs text-inkMuted">
                    {displayedRide.id} · {displayedRide.origin_label} → {displayedRide.destination_label}
                  </p>
                </div>
                <Badge tone={STATUS_TONE[displayedRide.status]} dot>{RIDE_STATUS_LABELS[displayedRide.status]}</Badge>
              </div>
              <ol className="relative space-y-3 border-l-2 border-line/80 pl-4">
                {displayedRide.check_ins.map((checkIn, index) => (
                  <li key={`${checkIn.at}-${index}`} className="relative">
                    <span className={`absolute -left-[22px] top-1 h-2.5 w-2.5 rounded-full border-2 border-paper ${index === displayedRide.check_ins.length - 1 ? "bg-marigold" : "bg-emerald"}`} aria-hidden="true" />
                    <p className="text-[13px] font-medium leading-snug text-ink">{checkIn.note}</p>
                    <p className="mt-0.5 text-[11px] text-inkMuted">{formatDateTime(checkIn.at)}</p>
                  </li>
                ))}
              </ol>
            </Card>
          )}
        </div>

        {/* Right: map + history */}
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="relative">
              <div className="h-[360px] w-full sm:h-[430px]">
                {displayedRide && displayedGeometry ? (
                  <MapView
                    center={center}
                    zoom={12}
                    bounds={bounds}
                    boundsKey={`${displayedRide.id}-${displayedRide.route ? "r" : "i"}`}
                    viewKey={`ride-${displayedRide.id}-${displayedGeometry.illustrative ? "i" : "r"}`}
                    markers={markers}
                    lines={lines}
                    className="h-full w-full"
                  />
                ) : (
                  <div className="jaali grid h-full place-items-center bg-sand/60">
                    <EmptyState icon="map" title="No session selected" description="Start a simulated ride or pick one from history." />
                  </div>
                )}
              </div>
              {displayedRide && (
                <div className="pointer-events-none absolute left-3 top-3 z-[600] flex flex-wrap items-center gap-1.5">
                  <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-soft">
                    <Icon name="shield" className="h-3.5 w-3.5 text-emerald" />
                    {displayedRide.id} · {displayedIsActive ? "active simulation" : "history view"}
                  </span>
                  {(displayedGeometry?.illustrative ?? false) && (
                    <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-marigold/40 bg-marigold-soft px-2.5 py-1 text-[11px] font-semibold text-marigold-deep shadow-soft">
                      Illustrative geometry
                    </span>
                  )}
                </div>
              )}
              {!displayedIsActive && activeRide && (
                <button
                  type="button"
                  onClick={() => setViewRideId(activeRide.id)}
                  className="absolute right-3 top-3 z-[600] inline-flex items-center gap-1.5 rounded-pill border border-emerald bg-emerald px-3 py-1.5 text-[11px] font-semibold text-paper shadow-soft"
                >
                  <Icon name="play" className="h-3 w-3" /> Back to active session
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-3 text-[11px] text-inkMuted">
              <span>Map tiles © OpenStreetMap contributors &amp; CARTO · Marker position is calculated from simulated progress, never from a device.</span>
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Session history</h2>
                <p className="text-xs text-inkMuted">Simulated rides stored only in this browser</p>
              </div>
              <SyntheticBadge />
            </div>
            {history.length === 0 ? (
              <EmptyState icon="shield" title="No simulated sessions yet" description="Start one on the left to see it here." />
            ) : (
              <ul className="space-y-2.5">
                {history.map((ride) => {
                  const isViewing = displayedRide?.id === ride.id;
                  return (
                    <li key={ride.id}>
                      <button
                        type="button"
                        onClick={() => setViewRideId(ride.id)}
                        className={`flex w-full items-center gap-3 rounded-tile border p-3.5 text-left transition ${
                          isViewing ? "border-emerald bg-emerald-soft/60" : "border-line bg-white/65 hover:border-emerald/30"
                        }`}
                      >
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                          ride.status === "arrived" ? "bg-leaf-soft text-leaf" : ride.status === "active" ? "bg-teal-soft text-teal" : ride.status === "cancelled" ? "bg-rose-soft text-rose-deep" : "bg-marigold-soft text-marigold-deep"
                        }`}>
                          <Icon name={ride.mode === "walking" ? "walk" : ride.mode === "cycling" ? "bike" : "car"} className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-ink">
                            {ride.origin_label} → {ride.destination_label}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-inkMuted">
                            {ride.id} · {formatDateTime(ride.started_at)} · {ride.distance_m ? formatDistanceMeters(ride.distance_m) : `${ride.expected_minutes} min expected`}
                          </span>
                          <span className="mt-1.5 flex items-center gap-2">
                            <Badge tone={STATUS_TONE[ride.status]} dot>{RIDE_STATUS_LABELS[ride.status]}</Badge>
                            {ride.status === "active" && <ProgressBar value={ride.progress} className="h-1.5 w-24" label="Simulated progress" />}
                          </span>
                        </span>
                        <Icon name="chevronRight" className="h-4 w-4 shrink-0 text-inkMuted" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-3 text-[11px] leading-relaxed text-inkMuted">
              A seeded completed ride is included so the history view is never empty. All entries are synthetic and can be
              reset from{" "}
              <Link href="/settings" className="font-semibold text-teal hover:underline">Settings</Link>.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
