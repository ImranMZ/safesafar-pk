"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapView, type MapLine, type MapMarker } from "@/components/map/map-view";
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
  SelectInput,
  SyntheticBadge,
  SyntheticNotice,
  Tabs,
  TextArea,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { RIDE_MODE_LABELS } from "@/lib/catalog";
import { pointAlongRoute, routeBounds, toLatLngs } from "@/lib/geo";
import { formatDistanceMeters, formatMinutes } from "@/lib/format";
import { presetPlace, type PlaceOption } from "@/lib/places";
import type { RideMode } from "@/lib/demo/types";

type SourceKey = "saved" | "custom";

type Plan = {
  title: string;
  origin: string;
  destination: string;
  mode: RideMode;
  distance: number | null;
  durationMinutes: number;
  geometry: [number, number][];
  sourceLabel: string;
  notice: string | null;
  savedAsTitle: string | null;
};

const MODES: { key: RideMode; label: string; icon: IconName }[] = [
  { key: "driving", label: "Drive", icon: "car" },
  { key: "walking", label: "Walk", icon: "walk" },
  { key: "cycling", label: "Cycle", icon: "bike" },
];

const CHECKLIST = [
  { id: "route", label: "Review the route and share the plan preview with a trusted contact" },
  { id: "contacts", label: "Check that trusted contacts are fictional and up to date in this demo" },
  { id: "helplines", label: "Know the real helplines: Rescue 1122, Police 15, Edhi 115" },
  { id: "battery", label: "Charge your phone (in a real trip) before leaving" },
  { id: "arrival", label: "Agree a check-in time for arrival" },
];

function straightLineGeometry(from: { lat: number; lng: number }, to: { lat: number; lng: number }): [number, number][] {
  const points: [number, number][] = [];
  const steps = 12;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    points.push([from.lng + (to.lng - from.lng) * t, from.lat + (to.lat - from.lat) * t]);
  }
  return points;
}

export default function TripPage() {
  const router = useRouter();
  const { state, addSavedItem, startRide } = useDemo();

  const savedRoutes = useMemo(
    () => state.savedItems.filter((item) => item.item_type === "route" && item.payload.route),
    [state.savedItems],
  );

  const [source, setSource] = useState<SourceKey>(savedRoutes.length > 0 ? "saved" : "custom");
  const [savedRouteId, setSavedRouteId] = useState(savedRoutes[0]?.id ?? "");
  const [origin, setOrigin] = useState<PlaceOption | null>(() => presetPlace("lhr"));
  const [destination, setDestination] = useState<PlaceOption | null>(() => presetPlace("shk"));
  const [mode, setMode] = useState<RideMode>("driving");
  const [planning, setPlanning] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [checkInMinutes, setCheckInMinutes] = useState(20);
  const [note, setNote] = useState("");
  const autoBuilt = useRef(false);

  const buildFromSaved = useCallback(
    (id: string): Plan | null => {
      const item = state.savedItems.find((entry) => entry.id === id);
      const route = item?.payload.route;
      if (!item || !route) return null;
      return {
        title: item.title,
        origin: route.origin.label,
        destination: route.destination.label,
        mode: route.mode,
        distance: route.distance,
        durationMinutes: Math.max(1, Math.round(route.duration / 60)),
        geometry: route.geometry,
        sourceLabel: "Saved route geometry (no routing request made)",
        notice: null,
        savedAsTitle: item.title,
      };
    },
    [state.savedItems],
  );

  // Build the first saved route once on mount so the page is never empty.
  useEffect(() => {
    if (autoBuilt.current) return;
    autoBuilt.current = true;
    if (savedRoutes.length > 0) {
      const initial = buildFromSaved(savedRoutes[0].id);
      if (initial) setPlan(initial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const useSavedRoute = () => {
    setPlanError(null);
    setCopied(false);
    const built = buildFromSaved(savedRouteId);
    if (!built) {
      setPlanError("Pick a saved route first. You can save routes from the journey planner.");
      return;
    }
    setPlan(built);
  };

  const planCustomTrip = async () => {
    setPlanError(null);
    setCopied(false);
    if (!origin || !destination) {
      setPlanError("Choose both a start and a destination.");
      return;
    }
    if (origin.lat === destination.lat && origin.lng === destination.lng) {
      setPlanError("Choose two different places for the trip.");
      return;
    }
    setPlanning(true);
    const title = `${origin.label} → ${destination.label} (${mode})`;
    try {
      const response = await fetch("/api/routes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin: [origin.lng, origin.lat],
          destination: [destination.lng, destination.lat],
          mode,
        }),
      });
      const payload = (await response.json()) as {
        routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
        error?: string;
      };
      const best = payload.routes?.[0];
      if (!response.ok || !best) throw new Error(payload.error ?? "Routing did not return a route.");
      setPlan({
        title,
        origin: origin.label,
        destination: destination.label,
        mode,
        distance: best.distance,
        durationMinutes: Math.max(1, Math.round(best.duration / 60)),
        geometry: best.geometry.coordinates,
        sourceLabel: "OpenStreetMap routing (real roads)",
        notice: null,
        savedAsTitle: title,
      });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Routing unavailable";
      const approxKm = Math.max(1, Math.round(haversineKm(origin, destination)));
      setPlan({
        title,
        origin: origin.label,
        destination: destination.label,
        mode,
        distance: approxKm * 1000,
        durationMinutes: Math.max(5, Math.round((approxKm / (mode === "driving" ? 45 : mode === "cycling" ? 15 : 5)) * 60)),
        geometry: straightLineGeometry(origin, destination),
        sourceLabel: "Illustrative straight line (routing unavailable)",
        notice: `OpenStreetMap routing could not be reached (${message}). This plan uses an illustrative straight-line geometry and a rough time estimate — it is not a real route.`,
        savedAsTitle: null,
      });
    } finally {
      setPlanning(false);
    }
  };

  const toggleCheck = (id: string) => setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  const doneCount = CHECKLIST.filter((item) => checked[item.id]).length;

  const checkpoints = useMemo(() => {
    if (!plan) return [];
    const fractions = [0, 0.25, 0.5, 0.75, 1];
    const labels = ["Departure", "Quarter-way check-in", "Half-way check-in", "Three-quarter check-in", "Arrival"];
    return fractions.map((fraction, index) => {
      const point = pointAlongRoute(plan.geometry, fraction);
      return {
        label: labels[index],
        fraction,
        lat: point?.lat ?? null,
        lng: point?.lng ?? null,
        minutes: Math.round(plan.durationMinutes * fraction),
      };
    });
  }, [plan]);

  const markers = useMemo<MapMarker[]>(() => {
    if (!plan) return [];
    const list: MapMarker[] = [];
    const start = plan.geometry[0];
    const end = plan.geometry[plan.geometry.length - 1];
    if (start) {
      list.push({
        id: "trip-start",
        lat: start[1],
        lng: start[0],
        glyph: "A",
        tone: "emerald",
        zIndexOffset: 500,
        popup: { title: plan.origin, meta: "Trip start", body: plan.title, note: "Real place reference from OpenStreetMap or preset." },
      });
    }
    if (end) {
      list.push({
        id: "trip-end",
        lat: end[1],
        lng: end[0],
        glyph: "B",
        tone: "rose",
        zIndexOffset: 500,
        popup: { title: plan.destination, meta: "Trip destination", body: plan.title, note: "Real place reference from OpenStreetMap or preset." },
      });
    }
    checkpoints.slice(1, 4).forEach((point, index) => {
      if (point.lat === null || point.lng === null) return;
      list.push({
        id: `trip-check-${index}`,
        lat: point.lat,
        lng: point.lng,
        glyph: String(index + 1),
        tone: "teal",
        kind: "dot",
        popup: {
          title: point.label,
          meta: `About ${formatMinutes(Math.max(1, point.minutes))} into the simulated trip`,
          body: "An illustrative checkpoint calculated from route progress. Not a real place recommendation.",
          note: "Synthetic checkpoint — not a real stop.",
        },
      });
    });
    return list;
  }, [plan, checkpoints]);

  const lines = useMemo<MapLine[]>(() => {
    if (!plan) return [];
    return [
      {
        id: `trip-line-${plan.geometry.length}-${plan.distance ?? 0}`,
        positions: toLatLngs(plan.geometry),
        color: "#0e4d3a",
        weight: 5,
        opacity: 0.92,
        dashArray: plan.notice ? "6 8" : undefined,
        className: plan.notice ? "" : "route-line--primary",
      },
    ];
  }, [plan]);

  const bounds = useMemo<[[number, number], [number, number]] | null>(() => {
    if (!plan) return null;
    const b = routeBounds(plan.geometry);
    return b ? [[b[0][0] - 0.012, b[0][1] - 0.012], [b[1][0] + 0.012, b[1][1] + 0.012]] : null;
  }, [plan]);

  const center: [number, number] = plan?.geometry[0]
    ? [plan.geometry[0][1], plan.geometry[0][0]]
    : [31.5204, 74.3587];

  const alreadySaved = Boolean(plan?.savedAsTitle && state.savedItems.some((item) => item.title === plan.savedAsTitle));

  const savePlan = () => {
    if (!plan || !plan.savedAsTitle || alreadySaved) return;
    const route = savedRoutes.find((item) => item.title === plan.savedAsTitle)?.payload.route;
    const originCoord = plan.geometry[0];
    const destCoord = plan.geometry[plan.geometry.length - 1];
    addSavedItem({
      item_type: "route",
      title: plan.savedAsTitle,
      subtitle: `${MODES.find((m) => m.key === plan.mode)?.label ?? plan.mode} · ${plan.distance ? formatDistanceMeters(plan.distance) : `${plan.durationMinutes} min estimated`} · ${plan.sourceLabel}`,
      payload: {
        route: route ?? {
          origin: { label: plan.origin, coordinates: [originCoord[0], originCoord[1]] },
          destination: { label: plan.destination, coordinates: [destCoord[0], destCoord[1]] },
          mode: plan.mode,
          distance: plan.distance ?? 0,
          duration: plan.durationMinutes * 60,
          geometry: plan.geometry,
        },
      },
    });
  };

  const planText = useMemo(() => {
    if (!plan) return "";
    const linesText = [
      "SAFESAFAR SIMULATED TRIP PLAN — DEMO ONLY",
      "",
      `Trip: ${plan.title}`,
      `Travel mode: ${RIDE_MODE_LABELS[plan.mode]}`,
      `Estimated duration: ${formatMinutes(plan.durationMinutes)}${plan.distance ? ` · ${formatDistanceMeters(plan.distance)}` : ""}`,
      `Geometry source: ${plan.sourceLabel}`,
      `Check-in rhythm: every ${checkInMinutes} minutes (simulated habit)`,
      "",
      "Checkpoints (illustrative):",
      ...checkpoints.map((point) => `- ${point.label} (about ${formatMinutes(Math.max(1, point.minutes))} in)`),
      "",
      `Trusted contacts in demo workspace: ${state.contacts.map((c) => `${c.name} (${c.relationship})`).join("; ") || "none added"}`,
      note.trim() ? `\nNote: ${note.trim()}` : "",
      "",
      "This is a practice plan generated in the browser. Nothing is shared, monitored, tracked, or dispatched.",
      "In a real emergency in Pakistan call Rescue 1122, Police 15, or Edhi 115.",
    ];
    return linesText.join("\n");
  }, [plan, checkpoints, checkInMinutes, state.contacts, note]);

  const copyPlan = async () => {
    if (!planText) return;
    try {
      await navigator.clipboard.writeText(planText);
      setCopied(true);
      setCopyError(null);
    } catch {
      setCopied(false);
      setCopyError("Your browser blocked clipboard access. Select the plan text below and copy it manually.");
    }
  };

  const startSafeArrival = () => {
    if (!plan) return;
    if (!state.signedIn) {
      setPlanError("Sign in to the simulated workspace first, then start a Safe Arrival session.");
      return;
    }
    const id = startRide({
      origin_label: plan.origin,
      destination_label: plan.destination,
      mode: plan.mode,
      expected_minutes: plan.durationMinutes,
      route: plan.geometry,
      distance_m: plan.distance,
    });
    router.push(`/ride-safety?id=${encodeURIComponent(id)}`);
  };

  return (
    <div>
      <PageHeader
        kicker="Trip plan · Simulated itinerary"
        title="Trip plan"
        urdu="سفر کا منصوبہ"
        description="Pull together a checked route, check-in rhythm, trusted contacts, and a shareable plan preview — all rehearsed inside your browser. No live monitoring and no messages are sent."
        icon="flag"
        actions={
          <>
            <Button href="/saved" size="sm" variant="secondary" icon="bookmark">Saved items</Button>
            <Button href="/ride-safety" size="sm" variant="secondary" icon="shield">Safe Arrival</Button>
          </>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="Trip checklists, checkpoints, and the shareable summary are demo artefacts. Routing uses real OpenStreetMap geometry when available, but no real location is shared, tracked, or monitored."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        {/* Builder */}
        <div className="space-y-5">
          <Card className="p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="safar-kicker mb-1">Step 1</p>
                <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Choose the journey</h2>
              </div>
              <Badge tone="teal" dot>Browser only</Badge>
            </div>

            <Tabs<SourceKey>
              className="mb-4"
              size="sm"
              value={source}
              onChange={(next) => {
                setSource(next);
                setPlanError(null);
              }}
              items={[
                { key: "saved", label: "Saved route", count: savedRoutes.length, icon: "bookmark" },
                { key: "custom", label: "Custom places", icon: "search" },
              ]}
            />

            {source === "saved" ? (
              savedRoutes.length === 0 ? (
                <EmptyState
                  icon="bookmark"
                  title="No saved routes yet"
                  description="Plan a route in the journey planner and save it, or switch to Custom places."
                />
              ) : (
                <div>
                  <Field label="Saved route" htmlFor="trip-saved-route" hint="Saved geometry is reused directly — no routing request is made.">
                    <SelectInput
                      id="trip-saved-route"
                      value={savedRouteId}
                      onChange={(event) => setSavedRouteId(event.target.value)}
                    >
                      {savedRoutes.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                  <Button className="mt-4" icon="flag" onClick={useSavedRoute}>
                    Use this saved route
                  </Button>
                  <p className="mt-2 text-xs leading-relaxed text-inkMuted">
                    Want a different route? Open the{" "}
                    <Link href="/routes" className="font-semibold text-teal hover:underline">journey planner</Link>, plan it, and save it.
                  </p>
                </div>
              )
            ) : (
              <div className="space-y-3">
                <PlaceSearch
                  label="Start (A)"
                  value={origin}
                  onSelect={(place) => {
                    setOrigin(place);
                    setPlanError(null);
                  }}
                  placeholder="Search start place in Pakistan…"
                  compact
                />
                <PlaceSearch
                  label="Destination (B)"
                  value={destination}
                  onSelect={(place) => {
                    setDestination(place);
                    setPlanError(null);
                  }}
                  placeholder="Search destination in Pakistan…"
                  tone="rose"
                  compact
                />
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
                          onClick={() => setMode(item.key)}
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
                <Button icon="route" loading={planning} onClick={() => void planCustomTrip()} disabled={planning}>
                  {planning ? "Planning trip…" : "Build trip plan"}
                </Button>
              </div>
            )}

            {planError && (
              <p className="mt-3 flex items-start gap-2 rounded-xl border border-rose/25 bg-rose-soft/70 px-3 py-2 text-[13px] font-medium text-rose-deep" role="alert">
                <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" /> {planError}
              </p>
            )}
          </Card>

          <Card className="p-5">
            <p className="safar-kicker mb-1">Step 2</p>
            <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Check-in rhythm &amp; note</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Field label="Check-in every" htmlFor="trip-checkin">
                <SelectInput id="trip-checkin" value={String(checkInMinutes)} onChange={(event) => setCheckInMinutes(Number(event.target.value))}>
                  {[10, 15, 20, 30, 45, 60].map((minutes) => (
                    <option key={minutes} value={minutes}>{minutes} minutes</option>
                  ))}
                </SelectInput>
              </Field>
              <div className="rounded-tile border border-line bg-paper/70 px-3.5 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Trusted contacts on file</p>
                <p className="mt-1 font-display text-2xl font-semibold text-ink">{state.contacts.length}</p>
                <Link href="/sos" className="text-[11px] font-semibold text-teal hover:underline">Manage in SOS &amp; contacts →</Link>
              </div>
            </div>
            <Field label="Optional note for the plan preview" htmlFor="trip-note" className="mt-3" hint="Fictional details only — do not enter real personal information.">
              <TextArea
                id="trip-note"
                value={note}
                onChange={(event) => setNote(event.target.value.slice(0, 200))}
                placeholder="e.g. Demo trip to practise check-ins with my fictional contact."
                className="min-h-[84px]"
              />
            </Field>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="safar-kicker mb-1">Step 3</p>
                <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Pre-trip checklist</h2>
              </div>
              <Badge tone={doneCount === CHECKLIST.length ? "leaf" : "sand"}>{doneCount} / {CHECKLIST.length} done</Badge>
            </div>
            <ul className="space-y-2">
              {CHECKLIST.map((item) => {
                const isChecked = Boolean(checked[item.id]);
                return (
                  <li key={item.id}>
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-tile border p-3 text-[13px] leading-snug transition ${
                        isChecked ? "border-leaf/25 bg-leaf-soft/55 text-ink" : "border-line bg-white/65 text-inkSoft hover:border-emerald/30"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleCheck(item.id)}
                        className="mt-0.5 h-4 w-4 accent-emerald"
                      />
                      <span className={isChecked ? "line-through decoration-leaf/50" : ""}>{item.label}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed text-inkMuted">
              Checklist state stays in this tab only and resets on reload. It is a practice prompt, not safety certification.
            </p>
          </Card>
        </div>

        {/* Plan preview */}
        <div className="space-y-5">
          {!plan ? (
            <Card className="p-6">
              <EmptyState
                icon="flag"
                title="No trip plan yet"
                description="Choose a saved route or build one from custom places on the left. The plan preview, map, and shareable summary will appear here."
              />
            </Card>
          ) : (
            <>
              <Card className="overflow-hidden">
                <div className="relative">
                  <div className="h-[360px] w-full sm:h-[440px]">
                    <MapView
                      center={center}
                      zoom={11}
                      bounds={bounds}
                      boundsKey={`${plan.title}-${plan.geometry.length}`}
                      viewKey={`trip-${plan.title}-${plan.geometry.length}-${plan.sourceLabel}`}
                      markers={markers}
                      lines={lines}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="pointer-events-none absolute left-3 top-3 z-[600] flex flex-wrap items-center gap-1.5">
                    <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-soft">
                      <Icon name="flag" className="h-3.5 w-3.5 text-emerald" />
                      {formatMinutes(plan.durationMinutes)}
                      {plan.distance ? ` · ${formatDistanceMeters(plan.distance)}` : ""}
                    </span>
                    {plan.notice && (
                      <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-marigold/40 bg-marigold-soft px-2.5 py-1 text-[11px] font-semibold text-marigold-deep shadow-soft">
                        Illustrative geometry
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-3 text-[11px] text-inkMuted">
                  <span>Map tiles © OpenStreetMap contributors &amp; CARTO · {plan.sourceLabel}</span>
                  <span>Checkpoints are illustrative progress marks only</span>
                </div>
              </Card>

              {plan.notice && (
                <InlineNote tone="marigold" icon="alert">{plan.notice}</InlineNote>
              )}

              <Card className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="safar-kicker mb-0.5">Trip plan preview</p>
                    <h2 className="font-display text-2xl font-semibold leading-tight tracking-[-0.02em] text-ink">{plan.title}</h2>
                    <p className="mt-1 text-xs text-inkMuted">
                      {RIDE_MODE_LABELS[plan.mode]} · {formatMinutes(plan.durationMinutes)}
                      {plan.distance ? ` · ${formatDistanceMeters(plan.distance)}` : " · approximate estimate"} · check-ins every {checkInMinutes} min
                    </p>
                  </div>
                  <SyntheticBadge label="Simulated plan" />
                </div>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-tile border border-line bg-paper/70 p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Check-in rhythm</p>
                    <p className="mt-1 font-display text-xl font-semibold text-ink">Every {checkInMinutes} min</p>
                    <p className="mt-0.5 text-[11px] text-inkMuted">Habit prompt only</p>
                  </div>
                  <div className="rounded-tile border border-line bg-paper/70 p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Trusted contacts</p>
                    <p className="mt-1 font-display text-xl font-semibold text-ink">{state.contacts.length} on file</p>
                    <p className="mt-0.5 text-[11px] text-inkMuted">Fictional demo contacts</p>
                  </div>
                  <div className="rounded-tile border border-line bg-paper/70 p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Checklist</p>
                    <p className="mt-1 font-display text-xl font-semibold text-ink">{doneCount} / {CHECKLIST.length}</p>
                    <p className="mt-0.5 text-[11px] text-inkMuted">Practice steps ticked</p>
                  </div>
                </div>

                <div className="mt-5">
                  <p className="safar-label mb-2">Illustrative checkpoints along the route</p>
                  <ol className="relative space-y-3.5 border-l-2 border-line/80 pl-5">
                    {checkpoints.map((point, index) => (
                      <li key={point.label} className="relative">
                        <span
                          className={`absolute -left-[27px] top-0.5 grid h-4 w-4 place-items-center rounded-full border-2 border-paper ${
                            index === 0 ? "bg-emerald" : index === checkpoints.length - 1 ? "bg-rose" : "bg-marigold"
                          }`}
                          aria-hidden="true"
                        />
                        <p className="text-[13px] font-semibold text-ink">{point.label}</p>
                        <p className="text-[11px] text-inkMuted">
                          {index === 0
                            ? "Start of the planned route"
                            : index === checkpoints.length - 1
                              ? `Arrival after about ${formatMinutes(plan.durationMinutes)}`
                              : `About ${formatMinutes(Math.max(1, point.minutes))} into the trip`}
                          {point.lat !== null && point.lng !== null ? ` · ${point.lat.toFixed(3)}, ${point.lng.toFixed(3)}` : ""}
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-line/70 pt-4">
                  <Button icon="shield" onClick={startSafeArrival} disabled={planning}>Start simulated Safe Arrival</Button>
                  <Button
                    variant="secondary"
                    icon={alreadySaved ? "check" : "bookmark"}
                    onClick={savePlan}
                    disabled={!plan.savedAsTitle || alreadySaved}
                  >
                    {alreadySaved ? "Route saved" : "Save route"}
                  </Button>
                  <Button variant="secondary" icon={copied ? "check" : "copy"} onClick={() => void copyPlan()}>
                    {copied ? "Copied" : "Copy plan preview"}
                  </Button>
                </div>
                {copyError && (
                  <p className="mt-2 text-xs leading-relaxed text-marigold-deep" role="status">{copyError}</p>
                )}
                <p className="mt-3 text-[11px] leading-relaxed text-inkMuted">
                  Starting Safe Arrival creates a simulated monitoring session in this browser. No location is read, no
                  contact is messaged, and nothing is shared with anyone.
                </p>
              </Card>

              <Card className="p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-ink">Shareable plan text (preview only)</h2>
                  <SyntheticBadge label="Not sent" />
                </div>
                <pre className="max-h-[260px] overflow-auto whitespace-pre-wrap rounded-tile border border-line bg-white p-4 font-sans text-[12.5px] leading-relaxed text-inkSoft">
                  {planText}
                </pre>
                <InlineNote tone="teal" icon="lock" className="mt-3">
                  Copying puts this text on your clipboard so you can see how a plan preview reads. SafeSafar never sends it
                  anywhere and does not contact your trusted contacts.
                </InlineNote>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
