"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MapView, type MapLine, type MapMarker } from "@/components/map/map-view";
import { Icon } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  Field,
  InlineNote,
  PageHeader,
  ProgressBar,
  SelectInput,
  StatCard,
  SyntheticBadge,
  SyntheticNotice,
  useSafarReducedMotion,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import {
  ASSISTANCE_CATEGORY_LABELS,
  ASSISTANCE_STATUS_LABELS,
  SHIFT_LABELS,
  VEHICLE_TYPE_GLYPHS,
  VEHICLE_TYPE_LABELS,
} from "@/lib/catalog";
import { pointAlongRoute } from "@/lib/geo";
import type { LatLng } from "@/lib/geo";
import type { PatrolUnit, PatrolVehicleType, Shift } from "@/lib/synthetic/types";

const OPEN_STATUSES = ["pending", "assigned", "en_route", "on_scene"];

/** Seconds for one full simulated loop — deterministic per unit index. */
function loopDuration(index: number): number {
  return 64 + (index % 5) * 12;
}

/** Deterministic progress (0..1) along a unit's synthetic route at a given elapsed time. */
function progressFor(index: number, elapsed: number): number {
  const value = index * 0.137 + elapsed / loopDuration(index);
  return ((value % 1) + 1) % 1;
}

function routeCoords(unit: PatrolUnit): [number, number][] {
  return unit.route.map((point) => [point.lng, point.lat] as [number, number]);
}

export default function AdminPatrolPage() {
  const universe = useUniverse();
  const { state, setUnitDuty, addNotification } = useDemo();
  const reduceMotion = useSafarReducedMotion();

  const [cityFilter, setCityFilter] = useState<string>("ALL");
  const [vehicleFilter, setVehicleFilter] = useState<"ALL" | PatrolVehicleType>("ALL");
  const [shiftFilter, setShiftFilter] = useState<"ALL" | Shift>("ALL");
  const [running, setRunning] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<string | null>(null);

  // Advance the simulation clock only while running and when motion is allowed.
  useEffect(() => {
    if (!running || reduceMotion) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.min(0.5, Math.max(0, (now - last) / 1000));
      last = now;
      setElapsed((prev) => (prev + delta) % 3600);
    }, 120);
    return () => window.clearInterval(timer);
  }, [running, reduceMotion]);

  const visibleUnits = useMemo(
    () =>
      universe.patrolUnits
        .map((unit, index) => ({ unit, index }))
        .filter(({ unit }) => cityFilter === "ALL" || unit.city_code === cityFilter)
        .filter(({ unit }) => vehicleFilter === "ALL" || unit.vehicle_type === vehicleFilter)
        .filter(({ unit }) => shiftFilter === "ALL" || unit.shift === shiftFilter),
    [universe.patrolUnits, cityFilter, vehicleFilter, shiftFilter],
  );

  const onDutyCount = universe.patrolUnits.filter((unit) => state.unitDuty[unit.id]).length;
  const standbyCount = universe.patrolUnits.length - onDutyCount;

  const visibleOnDuty = visibleUnits.filter(({ unit }) => state.unitDuty[unit.id]).length;

  const openAssistance = useMemo(
    () =>
      state.assistance.filter(
        (request) =>
          OPEN_STATUSES.includes(request.status) &&
          (cityFilter === "ALL" || request.city_code === cityFilter),
      ),
    [state.assistance, cityFilter],
  );

  const selectedUnit = universe.patrolUnits.find((unit) => unit.id === selectedUnitId) ?? null;

  const bounds = useMemo<[[number, number], [number, number]] | null>(() => {
    const scope = visibleUnits.map(({ unit }) => unit);
    if (scope.length === 0) return null;
    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLng = Infinity;
    let maxLng = -Infinity;
    for (const unit of scope) {
      for (const point of unit.route) {
        minLat = Math.min(minLat, point.lat);
        maxLat = Math.max(maxLat, point.lat);
        minLng = Math.min(minLng, point.lng);
        maxLng = Math.max(maxLng, point.lng);
      }
    }
    const padLat = Math.max(0.015, (maxLat - minLat) * 0.12);
    const padLng = Math.max(0.015, (maxLng - minLng) * 0.12);
    return [
      [minLat - padLat, minLng - padLng],
      [maxLat + padLat, maxLng + padLng],
    ];
  }, [visibleUnits]);

  const center: [number, number] = useMemo(() => {
    if (!bounds) return [30.9, 72.3];
    return [(bounds[0][0] + bounds[1][0]) / 2, (bounds[0][1] + bounds[1][1]) / 2];
  }, [bounds]);

  const positions = useMemo(() => {
    const map = new Map<string, LatLng>();
    for (const { unit, index } of visibleUnits) {
      const onDuty = Boolean(state.unitDuty[unit.id]);
      if (!onDuty) {
        map.set(unit.id, { lat: unit.base_lat, lng: unit.base_lng });
        continue;
      }
      const point = pointAlongRoute(routeCoords(unit), progressFor(index, elapsed));
      map.set(unit.id, point ?? { lat: unit.base_lat, lng: unit.base_lng });
    }
    return map;
  }, [visibleUnits, state.unitDuty, elapsed]);

  const lines = useMemo<MapLine[]>(() => {
    return visibleUnits.map(({ unit }) => {
      const onDuty = Boolean(state.unitDuty[unit.id]);
      const selected = unit.id === selectedUnitId;
      const coords = routeCoords(unit);
      if (coords.length > 1) coords.push(coords[0]);
      return {
        id: `patrol-loop-${unit.id}`,
        positions: coords.map(([lng, lat]) => [lat, lng] as [number, number]),
        color: selected ? "#0e4d3a" : onDuty ? "#0f766e" : "#8a9790",
        weight: selected ? 5 : 3,
        opacity: selected ? 0.9 : onDuty ? 0.65 : 0.45,
        dashArray: selected ? undefined : "2 8",
      };
    });
  }, [visibleUnits, state.unitDuty, selectedUnitId]);

  const markers = useMemo<MapMarker[]>(() => {
    const list: MapMarker[] = [];
    for (const { unit, index } of visibleUnits) {
      const onDuty = Boolean(state.unitDuty[unit.id]);
      const position = positions.get(unit.id) ?? { lat: unit.base_lat, lng: unit.base_lng };
      const selected = unit.id === selectedUnitId;
      const progress = onDuty ? progressFor(index, elapsed) : 0;
      list.push({
        id: `unit:${unit.id}`,
        lat: position.lat,
        lng: position.lng,
        kind: "patrol",
        vehicle: unit.vehicle_type,
        glyph: VEHICLE_TYPE_GLYPHS[unit.vehicle_type],
        tone: onDuty ? "emerald" : "ink",
        pulse: onDuty && selected,
        zIndexOffset: selected ? 900 : onDuty ? 300 : 100,
        popup: {
          title: unit.call_sign,
          meta: `Synthetic ${VEHICLE_TYPE_LABELS[unit.vehicle_type].toLowerCase()} · ${unit.city_label}`,
          body: (
            <>
              <div>
                {onDuty ? "On duty" : "Standby"} · {unit.officer_name} · {SHIFT_LABELS[unit.shift]} shift
              </div>
              <div className="mt-0.5 text-xs text-inkMuted">
                {unit.vehicle}
                {unit.corridor_code ? ` · ${unit.corridor_code}` : ""} · avg {unit.avg_speed_kmh} km/h · loop {Math.round(progress * 100)}%
              </div>
            </>
          ),
          note: `${unit.disclaimer} Position is simulated, not live GPS.`,
        },
      });
    }
    for (const request of openAssistance) {
      list.push({
        id: `asst:${request.id}`,
        lat: request.latitude,
        lng: request.longitude,
        kind: "dot",
        glyph: "!",
        tone: "rose",
        popup: {
          title: `${ASSISTANCE_CATEGORY_LABELS[request.category]} · ${request.id}`,
          meta: `Simulated assistance · ${ASSISTANCE_STATUS_LABELS[request.status]}`,
          body: (
            <>
              {request.zone}, {request.city_label}
              <div className="mt-1 text-xs text-inkMuted">{request.requester_name}</div>
            </>
          ),
          note: "Synthetic request pin. No real person or dispatch is involved.",
        },
      });
    }
    return list;
  }, [visibleUnits, state.unitDuty, positions, selectedUnitId, elapsed, openAssistance]);

  const toggleDuty = (unit: PatrolUnit) => {
    const next = !state.unitDuty[unit.id];
    setUnitDuty(unit.id, next);
    addNotification({
      title: `${unit.call_sign} ${next ? "started duty" : "went off duty"} (simulated)`,
      message: next
        ? `${unit.officer_name} is fictional. This only animates a synthetic unit on the patrol board.`
        : `${unit.call_sign} returned to standby in the browser-only patrol board.`,
      kind: "patrol",
    });
    setAnnouncement(`${unit.call_sign} is now ${next ? "on duty" : "on standby"} (simulated).`);
  };

  const motionPaused = reduceMotion || !running;
  const statusLabel = reduceMotion ? "Reduced motion — static positions" : running ? "Simulation running" : "Simulation paused";

  return (
    <div>
      <PageHeader
        kicker="Admin console · Patrol board"
        title="Patrol board"
        urdu="گشت بورڈ"
        description="Watch synthetic patrol units glide along generated loops across Punjab districts and corridors. Start or pause simulated duty, follow a unit, and see open fictional assistance requests on the same map. No real vehicle, officer, or GPS signal is involved."
        icon="map"
        actions={
          <>
            <Button href="/officer" size="sm" variant="secondary" icon="shield">
              Officer dashboard
            </Button>
            <Button href="/admin" size="sm" variant="ghost" icon="sliders">
              Console overview
            </Button>
          </>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="Patrol units, officers, vehicles, routes, speeds, and positions are entirely fictional and generated from the synthetic dataset. Movement is simulated in this browser tab only (not live GPS) and stops when reduced motion is enabled."
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Units on duty" value={onDutyCount} suffix={`/ ${universe.patrolUnits.length}`} hint="Animated along synthetic loops" icon="shield" tone="emerald" />
        <StatCard label="Standby units" value={standbyCount} hint="Stationary at their synthetic bases" icon="pause" tone="teal" delay={0.05} />
        <StatCard label="Open fictional requests" value={openAssistance.length} hint={cityFilter === "ALL" ? "Across all 12 Punjab districts" : "In the selected district"} icon="heart" tone="rose" delay={0.1} />
        <StatCard label="Simulation clock" value={Math.round(elapsed)} suffix="s" hint={statusLabel} icon="clock" tone="teal" delay={0.15} />
      </div>

      {announcement && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-leaf/25 bg-leaf-soft/70 px-3.5 py-2.5 text-[13px] font-medium text-leaf" role="status">
          <span className="flex items-center gap-2">
            <Icon name="check" className="h-4 w-4 shrink-0" /> {announcement}
          </span>
          <button type="button" onClick={() => setAnnouncement(null)} aria-label="Dismiss announcement" className="opacity-70 hover:opacity-100">
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        {/* Map */}
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="relative">
              <div className="h-[420px] w-full sm:h-[560px]">
                <MapView
                  center={center}
                  zoom={cityFilter === "ALL" ? 7 : 12}
                  bounds={bounds}
                  boundsKey={`patrol-bounds-${cityFilter}`}
                  viewKey={`patrol-view-${cityFilter}`}
                  markers={markers}
                  lines={lines}
                  className="h-full w-full"
                  onMarkerClick={(id) => {
                    if (id.startsWith("unit:")) setSelectedUnitId(id.slice(5));
                  }}
                />
              </div>
              <div className="pointer-events-none absolute left-3 top-3 z-[600] flex flex-wrap items-center gap-1.5">
                <span
                  className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-[11px] font-semibold shadow-soft ${
                    motionPaused
                      ? "border-line bg-paper/95 text-inkSoft"
                      : "border-leaf/30 bg-leaf-soft/95 text-leaf"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${motionPaused ? "bg-inkMuted" : "animate-pulse bg-leaf"}`} />
                  {statusLabel}
                </span>
                <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-soft">
                  <Icon name="shield" className="h-3.5 w-3.5 text-emerald" />
                  {visibleOnDuty} of {visibleUnits.length} moving
                </span>
                {selectedUnit && (
                  <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-emerald/30 bg-emerald px-2.5 py-1 text-[11px] font-semibold text-paper shadow-soft">
                    Following {selectedUnit.call_sign}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-3 text-[11px] text-inkMuted">
              <span>Map tiles © OpenStreetMap contributors · Loops and positions are simulated (not live)</span>
              <span className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-[4px] bg-emerald" /> On-duty unit
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-[4px] bg-[#6b7a71]" /> Standby unit
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose" /> Fictional request
                </span>
              </span>
            </div>
          </Card>

          <InlineNote tone={reduceMotion ? "marigold" : "teal"} icon={reduceMotion ? "eye" : "info"}>
            {reduceMotion ? (
              <>
                <strong>Reduced motion is on.</strong> Units are shown at fixed positions along their loops so the board stays calm and
                readable. Turn off reduced motion in <Link href="/settings" className="font-semibold underline underline-offset-2">Settings</Link>{" "}
                to watch the animation.
              </>
            ) : (
              <>
                <strong>How this animation works:</strong> every 120 ms the board interpolates each on-duty unit along its synthetic loop
                and moves its map marker. Pressing pause freezes the clock; switching a unit to standby returns it to its base. Nothing is
                requested from a server.
              </>
            )}
          </InlineNote>
        </div>

        {/* Controls + unit list */}
        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">Board controls</h2>
              <SyntheticBadge label="Browser only" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="District" htmlFor="patrol-district">
                <SelectInput
                  id="patrol-district"
                  value={cityFilter}
                  onChange={(event) => {
                    setCityFilter(event.target.value);
                    setSelectedUnitId(null);
                  }}
                >
                  <option value="ALL">All Punjab ({universe.patrolUnits.length} units)</option>
                  {universe.districts.map((district) => {
                    const count = universe.patrolUnits.filter((unit) => unit.city_code === district.code).length;
                    return (
                      <option key={district.code} value={district.code}>
                        {district.label} ({count} unit{count === 1 ? "" : "s"})
                      </option>
                    );
                  })}
                </SelectInput>
              </Field>
              <Field label="Vehicle type" htmlFor="patrol-vehicle">
                <SelectInput
                  id="patrol-vehicle"
                  value={vehicleFilter}
                  onChange={(event) => setVehicleFilter(event.target.value as "ALL" | PatrolVehicleType)}
                >
                  <option value="ALL">All vehicles</option>
                  {(Object.keys(VEHICLE_TYPE_LABELS) as PatrolVehicleType[]).map((key) => (
                    <option key={key} value={key}>
                      {VEHICLE_TYPE_LABELS[key]}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Shift" htmlFor="patrol-shift">
                <SelectInput
                  id="patrol-shift"
                  value={shiftFilter}
                  onChange={(event) => setShiftFilter(event.target.value as "ALL" | Shift)}
                >
                  <option value="ALL">All shifts</option>
                  {(Object.keys(SHIFT_LABELS) as Shift[]).map((key) => (
                    <option key={key} value={key}>
                      {SHIFT_LABELS[key]}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <div>
                <p className="safar-label">Simulation</p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={running ? "secondary" : "primary"}
                    icon={running ? "pause" : "play"}
                    onClick={() => setRunning((prev) => !prev)}
                    disabled={reduceMotion}
                    className="flex-1"
                  >
                    {running ? "Pause" : "Resume"}
                  </Button>
                  <Button size="sm" variant="ghost" icon="refresh" onClick={() => setElapsed(0)}>
                    Reset
                  </Button>
                </div>
              </div>
              </div>
{selectedUnit && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-tile border border-emerald/20 bg-emerald-soft/50 px-3.5 py-2.5 text-[12.5px]">
              <span className="text-ink">
                <strong className="font-semibold">{selectedUnit.call_sign}</strong> · {selectedUnit.officer_name} · {selectedUnit.vehicle} · {SHIFT_LABELS[selectedUnit.shift]} shift{selectedUnit.corridor_code ? ` · ${selectedUnit.corridor_code}` : ""}
              </span>
              <button
                type="button"
                onClick={() => setSelectedUnitId(null)}
                className="text-[11.5px] font-semibold text-teal hover:underline"
              >
                Clear selection
              </button>
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-line/70 px-4 py-3">
              <h2 className="font-display text-base font-semibold text-ink">
              {cityFilter === "ALL" ? "All synthetic units" : `${universe.districts.find((d) => d.code === cityFilter)?.label ?? ""} units`}
              </h2>
              <Badge tone="teal" dot>
              {visibleUnits.length} shown
              </Badge>
            </div>
            {visibleUnits.length === 0 ? (
              <div className="p-5 text-center">
              <p className="text-sm font-semibold text-ink">No synthetic units match these filters</p>
              <p className="mt-1 text-xs leading-relaxed text-inkMuted">
                Try All Punjab or clear a vehicle/shift filter to see more synthetic patrol units.
              </p>
              <Button size="sm" variant="secondary" className="mt-3" onClick={() => { setCityFilter("ALL"); setVehicleFilter("ALL"); setShiftFilter("ALL"); }}>
                Clear filters
              </Button>
              </div>
            ) : (
              <ul className="safe-scroll max-h-[640px] divide-y divide-line/60 overflow-y-auto">
              {visibleUnits.map(({ unit, index }) => {
                const onDuty = Boolean(state.unitDuty[unit.id]);
                const selected = unit.id === selectedUnitId;
                const progress = onDuty ? progressFor(index, elapsed) : 0;
                const position = positions.get(unit.id) ?? { lat: unit.base_lat, lng: unit.base_lng };
                return (
                  <li key={unit.id} className={selected ? "bg-emerald-soft/45" : ""}>
                    <div className="px-4 py-3.5">
                      <div className="flex items-start gap-3">
                        <span
                          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[11px] font-bold ${
                            onDuty ? "bg-emerald text-paper" : "bg-sand text-inkSoft"
                          }`}
                        >
                          {unit.call_sign.replace("Safar-", "S")}
                        </span>
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => setSelectedUnitId(selected ? null : unit.id)}
                            className="block text-left"
                            aria-pressed={selected}
                          >
                            <span className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[13.5px] font-semibold text-ink">{unit.call_sign}</span>
                              <Badge tone={onDuty ? "leaf" : "sand"} dot>
                                {onDuty ? "On duty" : "Standby"}
                              </Badge>
                              <span className="text-[11px] text-inkMuted">{unit.city_label}</span>
                            </span>
                            <span className="mt-0.5 block text-xs leading-snug text-inkSoft">
                              {unit.officer_name} · {VEHICLE_TYPE_LABELS[unit.vehicle_type]} · {unit.vehicle} · {SHIFT_LABELS[unit.shift]} shift
                              {unit.corridor_code ? ` · ${unit.corridor_code}` : ""}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-inkMuted">Simulated position · not live GPS</span>
                          </button>
                          <div className="mt-2 flex items-center gap-2">
                            <ProgressBar
                              value={progress * 100}
                              tone={onDuty ? "emerald" : "teal"}
                              className="h-1.5 flex-1"
                              label={`${unit.call_sign} loop progress`}
                            />
                            <span className="w-[110px] shrink-0 text-right font-mono text-[10.5px] text-inkMuted">
                              {position.lat.toFixed(3)}, {position.lng.toFixed(3)}
                            </span>
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col gap-1.5">
                          <Button
                            size="sm"
                            variant={onDuty ? "secondary" : "primary"}
                            icon={onDuty ? "pause" : "play"}
                            onClick={() => toggleDuty(unit)}
                            className="!h-8 !px-2.5 !text-[11.5px]"
                          >
                            {onDuty ? "Standby" : "On duty"}
                          </Button>
                        </div>
                      </div>
                      {selected && (
                        <div className="mt-3 rounded-xl border border-line bg-white/75 p-3 text-[11.5px] leading-relaxed text-inkSoft">
                          <p>
                            <strong className="font-semibold text-ink">Synthetic loop:</strong> {unit.route.length} waypoints around{" "}
                            {unit.city_label}, completed in about {loopDuration(index)} seconds of simulated time.
                          </p>
                          <p className="mt-1 text-inkMuted">{unit.disclaimer}</p>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
              </ul>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-2.5 text-[11px] text-inkMuted">
              <span>Duty changes are logged to the audit trail</span>
              <Link href="/admin/audit" className="font-semibold text-teal hover:underline">
              Open audit log →
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

