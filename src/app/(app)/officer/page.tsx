"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MapView, type MapLine, type MapMarker } from "@/components/map/map-view";
import { RoleGate } from "@/components/role-gate";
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
  StatCard,
  SyntheticBadge,
  SyntheticNotice,
  Tabs,
  Toggle,
  useSafarReducedMotion,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import {
  ASSISTANCE_CATEGORY_LABELS,
  ASSISTANCE_STATUS_LABELS,
  ASSISTANCE_STATUS_TONE,
  ROLE_LABELS,
  SHIFT_LABELS,
  VEHICLE_TYPE_LABELS,
} from "@/lib/catalog";
import { pointAlongRoute } from "@/lib/geo";
import { formatDateTime, makeId, nowIso, timeAgo } from "@/lib/format";
import type { AssistanceCategory, AssistanceRequest, AssistanceStatus } from "@/lib/demo/types";
import type { PatrolUnit } from "@/lib/synthetic/types";

const CATEGORY_ICON: Record<AssistanceCategory, IconName> = {
  medical: "heart",
  police: "shield",
  rescue: "alert",
  fire: "fire",
  safety_escort: "users",
  other: "help",
};

const OPEN_STATUSES: AssistanceStatus[] = ["pending", "assigned", "en_route", "on_scene"];

const NEXT_STEP: Partial<Record<AssistanceStatus, { next: AssistanceStatus; label: string; icon: IconName; note: string }>> = {
  assigned: { next: "en_route", label: "Mark en route", icon: "car", note: "Synthetic unit marked en route to the demo location." },
  en_route: { next: "on_scene", label: "Mark on scene", icon: "pin", note: "Synthetic unit marked on scene at the demo location." },
  on_scene: { next: "resolved", label: "Mark resolved", icon: "check", note: "Resolved in the simulated workspace. No real dispatch occurred." },
};

type ScopeKey = "district" | "assigned" | "all";

type Ping = {
  id: string;
  at: string;
  label: string;
  lat: number;
  lng: number;
  fraction: number;
};

export default function OfficerPage() {
  return (
    <RoleGate allow={["officer", "admin"]} feature="Officer dashboard">
      <OfficerDashboard />
    </RoleGate>
  );
}

function OfficerDashboard() {
  const universe = useUniverse();
  const { state, setUnitDuty, updateAssistance, addAudit, addNotification } = useDemo();
  const reduceMotion = useSafarReducedMotion();

  const myUnit: PatrolUnit =
    universe.patrolUnits.find((unit) => unit.city_code === state.profile.city_code) ?? universe.patrolUnits[0];
  const onDuty = Boolean(state.unitDuty[myUnit.id]);

  const [scope, setScope] = useState<ScopeKey>("district");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pingUnit, setPingUnit] = useState<string>(myUnit.id);
  const [pings, setPings] = useState<Ping[]>([]);
  const [unitChoices, setUnitChoices] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const unitByDistrict = useMemo(() => {
    const unitsByCode = new Map<string, PatrolUnit[]>();
    for (const unit of universe.patrolUnits) {
      const list = unitsByCode.get(unit.city_code) ?? [];
      list.push(unit);
      unitsByCode.set(unit.city_code, list);
    }
    return universe.districts
      .map((district) => ({ district, units: unitsByCode.get(district.code) ?? [] }))
      .filter((group) => group.units.length > 0);
  }, [universe.patrolUnits, universe.districts]);

  const pingUnitObj = universe.patrolUnits.find((unit) => unit.id === pingUnit) ?? myUnit;

  const districtRequests = useMemo(
    () => state.assistance.filter((request) => request.city_code === state.profile.city_code),
    [state.assistance, state.profile.city_code],
  );
  const assignedToMe = useMemo(
    () => state.assistance.filter((request) => request.assigned_unit === myUnit.call_sign),
    [state.assistance, myUnit.call_sign],
  );
  const openRequests = useMemo(
    () => state.assistance.filter((request) => OPEN_STATUSES.includes(request.status)),
    [state.assistance],
  );

  const scoped = useMemo(() => {
    const base = scope === "district" ? districtRequests : scope === "assigned" ? assignedToMe : state.assistance;
    return [...base].sort((a, b) => {
      const rank = (status: AssistanceStatus) => (OPEN_STATUSES.includes(status) ? 0 : 1);
      return rank(a.status) - rank(b.status) || b.created_at.localeCompare(a.created_at);
    });
  }, [scope, districtRequests, assignedToMe, state.assistance]);

  const selected: AssistanceRequest | null = scoped.find((request) => request.id === selectedId) ?? scoped[0] ?? null;

  const shiftActivity = useMemo(
    () =>
      state.audit
        .filter(
          (entry) =>
            entry.action.startsWith("patrol.") ||
            entry.action.startsWith("officer.") ||
            entry.action.startsWith("assistance."),
        )
        .slice(0, 7),
    [state.audit],
  );

  const unitDutyCount = universe.patrolUnits.filter((unit) => state.unitDuty[unit.id]).length;

  const toggleDuty = (value: boolean) => {
    setUnitDuty(myUnit.id, value);
    addNotification({
      title: value ? `${myUnit.call_sign} on duty (simulated)` : `${myUnit.call_sign} off duty (simulated)`,
      message: value
        ? "The synthetic patrol unit was marked on duty in the browser workspace. No real officer or vehicle was mobilised."
        : "The synthetic patrol unit was marked off duty. No real officer or vehicle was affected.",
      kind: "patrol",
    });
    setMessage({
      tone: "ok",
      text: value
        ? `${myUnit.call_sign} is now marked on duty (simulated).`
        : `${myUnit.call_sign} is now marked off duty (simulated).`,
    });
  };

  const sendPing = () => {
    if (!onDuty && pingUnit === myUnit.id) {
      setMessage({ tone: "error", text: "Go on duty first before sending simulated location pings for your own unit." });
      return;
    }
    const coords = pingUnitObj.route.map((point) => [point.lng, point.lat] as [number, number]);
    const fraction = ((pings.length * 0.19 + 0.08) % 1 + 1) % 1;
    const point = pointAlongRoute(coords, fraction) ?? { lat: pingUnitObj.base_lat, lng: pingUnitObj.base_lng };
    const seq = pings.length + 1;
    const ping: Ping = {
      id: makeId("SS-PING"),
      at: nowIso(),
      label: `Ping #${seq} · ${pingUnitObj.call_sign}`,
      lat: point.lat,
      lng: point.lng,
      fraction,
    };
    setPings((prev) => [ping, ...prev]);
    addAudit({
      actor: state.profile.name,
      action: "officer.location_ping",
      target: pingUnitObj.call_sign,
      note: `Simulated location ping #${seq} at ${point.lat.toFixed(4)}, ${point.lng.toFixed(4)} along the synthetic patrol route. No GPS was read.`,
    });
    addNotification({
      title: `Simulated ping #${seq} recorded`,
      message: `${pingUnitObj.call_sign} · ${point.lat.toFixed(4)}, ${point.lng.toFixed(4)} on a synthetic route. No real location was read or shared.`,
      kind: "patrol",
    });
    setMessage({
      tone: "ok",
      text: `Simulated ping #${seq} recorded for ${pingUnitObj.call_sign} at ${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}. No real location was read or shared.`,
    });
  };

  const assignUnit = (request: AssistanceRequest) => {
    const unitCallSign =
      unitChoices[request.id] ??
      (state.profile.role === "officer" ? myUnit.call_sign : universe.patrolUnits[0].call_sign);
    updateAssistance(request.id, "assigned", {
      unit: unitCallSign,
      actor: `${state.profile.name} (simulated ${ROLE_LABELS[state.profile.role].toLowerCase()})`,
      note: `Assigned to synthetic unit ${unitCallSign} for demonstration. No real dispatch occurred.`,
    });
    setSelectedId(request.id);
    setMessage({ tone: "ok", text: `${request.id} assigned to ${unitCallSign} (simulated).` });
  };

  const advance = (request: AssistanceRequest) => {
    const step = NEXT_STEP[request.status];
    if (!step) return;
    updateAssistance(request.id, step.next, {
      actor: `${state.profile.name} (simulated ${ROLE_LABELS[state.profile.role].toLowerCase()})`,
      note: step.note,
    });
    setMessage({ tone: "ok", text: `${request.id}: ${step.label.toLowerCase()} (simulated).` });
  };

  const lines = useMemo<MapLine[]>(() => {
    const coords = [...pingUnitObj.route.map((p) => [p.lat, p.lng] as [number, number])];
    if (coords.length > 1) coords.push(coords[0]);
    return [
      {
        id: `officer-route-${pingUnitObj.id}`,
        positions: coords,
        color: onDuty || pingUnit !== myUnit.id ? "#0f766e" : "#6b7a71",
        weight: 4,
        opacity: 0.8,
        dashArray: "2 8",
      },
    ];
  }, [pingUnitObj, onDuty, pingUnit, myUnit.id]);

  const markers = useMemo<MapMarker[]>(() => {
    const list: MapMarker[] = [];
    const unitPosition = pings[0]
      ? { lat: pings[0].lat, lng: pings[0].lng }
      : { lat: pingUnitObj.route[0]?.lat ?? pingUnitObj.base_lat, lng: pingUnitObj.route[0]?.lng ?? pingUnitObj.base_lng };
    list.push({
      id: `officer-unit-${pingUnitObj.id}`,
      lat: unitPosition.lat,
      lng: unitPosition.lng,
      kind: "patrol",
      vehicle: pingUnitObj.vehicle_type,
      glyph: pingUnitObj.call_sign.replace("Safar-", "S"),
      tone: pingUnit !== myUnit.id || onDuty ? "emerald" : "ink",
      pulse: (pingUnit === myUnit.id && onDuty) || pingUnit !== myUnit.id,
      zIndexOffset: 800,
      popup: {
        title: pingUnitObj.call_sign,
        meta: `Synthetic patrol unit · ${pingUnitObj.city_label}`,
        body: (
          <>
            {unitDutyLabel(state.unitDuty[pingUnitObj.id])} · {VEHICLE_TYPE_LABELS[pingUnitObj.vehicle_type]} · {pingUnitObj.vehicle} · {SHIFT_LABELS[pingUnitObj.shift]} shift
            {pingUnitObj.corridor_code ? ` · ${pingUnitObj.corridor_code}` : ""}
            <div className="mt-1 text-xs text-inkMuted">
              Simulated location only. Not live GPS. No vehicle or officer is tracked.
            </div>
          </>
        ),
        note: pingUnitObj.disclaimer,
      },
    });
    for (const ping of pings) {
      list.push({
        id: ping.id,
        lat: ping.lat,
        lng: ping.lng,
        kind: "dot",
        glyph: "•",
        tone: "marigold",
        pulse: true,
        zIndexOffset: 600,
        popup: {
          title: ping.label,
          meta: `Simulated ping · ${timeAgo(ping.at)}`,
          body: "A browser-only demonstration ping along a synthetic route.",
          note: "No GPS was read and nothing was shared.",
        },
      });
    }
    for (const request of scoped) {
      if (!OPEN_STATUSES.includes(request.status)) continue;
      const active = selected?.id === request.id;
      list.push({
        id: request.id,
        lat: request.latitude,
        lng: request.longitude,
        glyph: "!",
        tone: request.status === "pending" ? "marigold" : active ? "rose" : "teal",
        pulse: active,
        zIndexOffset: active ? 900 : 300,
        popup: {
          title: `${ASSISTANCE_CATEGORY_LABELS[request.category]} · ${request.id}`,
          meta: `Simulated assistance · ${ASSISTANCE_STATUS_LABELS[request.status]}`,
          body: (
            <>
              {request.zone}, {request.city_label}
              <div className="mt-1 text-xs text-inkMuted">{request.requester_name}</div>
            </>
          ),
          note: "Synthetic map pin. No real request or dispatch exists.",
        },
      });
    }
    return list;
  }, [pingUnitObj, pings, scoped, selected, onDuty, pingUnit, myUnit.id, state.unitDuty]);

  const center: [number, number] = [pingUnitObj.base_lat, pingUnitObj.base_lng];

  return (
    <div>
      <PageHeader
        kicker="Officer dashboard · Simulated duty workspace"
        title="Officer dashboard"
        urdu="افسر ڈیش بورڈ"
        description="Rehearse a duty shift: toggle a synthetic unit on or off duty, record demo location pings along its generated route, and move fictional assistance requests from pending to resolved. Nothing here is connected to a real officer, vehicle, or dispatch centre."
        icon="shield"
        actions={
          <>
            <Button href="/admin/reports" size="sm" variant="secondary" icon="clipboard">
              Moderation queue
            </Button>
            <Button href="/admin/patrol" size="sm" variant="secondary" icon="map">
              Patrol board
            </Button>
          </>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="Duty status, location pings, and assistance handling are entirely fictional and stored in this browser only. For any real emergency in Pakistan call Rescue 1122, Police 15, or Edhi 115."
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Your simulated duty"
          value={onDuty ? 1 : 0}
          suffix={onDuty ? "on duty" : "off duty"}
          hint={`${myUnit.call_sign} · ${myUnit.city_label}`}
          icon="shield"
          tone={onDuty ? "emerald" : "marigold"}
        />
        <StatCard
          label="Pending in your district"
          value={districtRequests.filter((request) => request.status === "pending").length}
          hint={`${state.profile.city_code} · fictional requests`}
          icon="clock"
          tone="marigold"
          delay={0.05}
        />
        <StatCard
          label="Assigned to your unit"
          value={assignedToMe.filter((request) => OPEN_STATUSES.includes(request.status)).length}
          hint={`${myUnit.call_sign} · open simulated tasks`}
          icon="heart"
          tone="teal"
          delay={0.1}
        />
        <StatCard
          label="Pings sent this session"
          value={pings.length}
          hint="Reset when you reload or leave the page"
          icon="pin"
          tone="rose"
          delay={0.15}
        />
      </div>

      {message && (
        <div
          className={`mb-5 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-[13px] font-medium ${
            message.tone === "ok"
              ? "border-leaf/25 bg-leaf-soft/70 text-leaf"
              : "border-rose/25 bg-rose-soft/70 text-rose-deep"
          }`}
          role={message.tone === "ok" ? "status" : "alert"}
        >
          <Icon name={message.tone === "ok" ? "check" : "alert"} className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{message.text}</span>
          <button type="button" onClick={() => setMessage(null)} aria-label="Dismiss message" className="opacity-70 hover:opacity-100">
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        {/* Left: duty + ping controls */}
        <div className="space-y-5">
          <Card className="p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="safar-kicker mb-1">Shift control</p>
                <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Simulated duty status</h2>
              </div>
              <Badge tone={onDuty ? "leaf" : "sand"} dot>
                {onDuty ? "On duty" : "Off duty"}
              </Badge>
            </div>

            <div className="mb-4 flex items-center gap-3 rounded-tile border border-line bg-paper/70 p-3.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald font-display text-sm font-semibold text-paper">
                {myUnit.call_sign.replace("Safar-", "S")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{myUnit.call_sign} · {state.profile.name}</p>
                <p className="truncate text-xs text-inkMuted">
                  {VEHICLE_TYPE_LABELS[myUnit.vehicle_type]} · {myUnit.vehicle} · {SHIFT_LABELS[myUnit.shift]} shift · {myUnit.city_label}
                  {myUnit.corridor_code ? ` · ${myUnit.corridor_code}` : ""}
                </p>
              </div>
              <SyntheticBadge label="Unit" />
            </div>

            <div className="rounded-tile border border-line bg-white/70 p-4">
              <Toggle
                checked={onDuty}
                onChange={toggleDuty}
                label={`Mark ${myUnit.call_sign} on duty`}
                description="Adds or pauses this synthetic unit on the patrol board and records an audit entry. No real officer is notified."
              />
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <Field label="Unit to ping" htmlFor="officer-ping-unit" hint="Pings are interpolated along the unit's generated patrol route.">
                <SelectInput id="officer-ping-unit" value={pingUnit} onChange={(event) => setPingUnit(event.target.value)}>
                  {unitByDistrict.map(({ district, units }) => (
                    <optgroup key={district.code} label={district.label}>
                      {units.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.call_sign} · {VEHICLE_TYPE_LABELS[unit.vehicle_type]} · {SHIFT_LABELS[unit.shift]} shift
                          {unit.corridor_code ? ` · ${unit.corridor_code}` : ""} ({state.unitDuty[unit.id] ? "on duty" : "standby"})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </SelectInput>
              </Field>
              <Button icon="send" onClick={sendPing} className="sm:mb-[26px]">
                Send simulated ping
              </Button>
            </div>

            {pings.length > 0 ? (
              <ul className="mt-4 space-y-1.5 border-t border-line/70 pt-3">
                {pings.slice(0, 5).map((ping) => (
                  <li key={ping.id} className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="flex min-w-0 items-center gap-1.5 font-medium text-ink">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-marigold" />
                      <span className="truncate">{ping.label}</span>
                    </span>
                    <span className="shrink-0 text-inkMuted" title={formatDateTime(ping.at)}>
                      {ping.lat.toFixed(4)}, {ping.lng.toFixed(4)} · {timeAgo(ping.at)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 border-t border-line/70 pt-3 text-xs leading-relaxed text-inkMuted">
                No simulated pings yet. Press <strong className="font-semibold text-inkSoft">Send simulated ping</strong> to place a demo
                marker along the selected unit&apos;s route. No GPS or device location is ever requested.
              </p>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-line/70 px-4 py-3">
              <h2 className="font-display text-base font-semibold text-ink">Unit route preview</h2>
              <span className="text-[11px] text-inkMuted">{universe.patrolUnits.length} synthetic units · {unitDutyCount} on duty</span>
            </div>
            <div className="h-[300px] w-full sm:h-[340px]">
              <MapView
                center={center}
                zoom={12}
                viewKey={`officer-map-${pingUnitObj.id}`}
                markers={markers}
                lines={lines}
                className="h-full w-full"
                onMarkerClick={(id) => {
                  if (scoped.some((request) => request.id === id)) setSelectedId(id);
                }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-2.5 text-[11px] text-inkMuted">
              <span>Map tiles © OpenStreetMap contributors · Route and position are simulated, not live GPS</span>
              {reduceMotion && <span>Reduced motion: pulse rings are static</span>}
            </div>
          </Card>
        </div>

        {/* Right: assistance handling */}
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 px-4 py-3.5 sm:px-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Simulated assistance requests</h2>
                <p className="text-[11.5px] text-inkMuted">Assign a synthetic unit, then progress the request. No real dispatch occurs.</p>
              </div>
              <Badge tone="teal" icon="eye">
                {scoped.length} in view
              </Badge>
            </div>

            <div className="border-b border-line/70 px-4 py-3 sm:px-5">
              <Tabs<ScopeKey>
                size="sm"
                value={scope}
                onChange={(next) => {
                  setScope(next);
                  setSelectedId(null);
                }}
                items={[
                  { key: "district", label: `My district (${districtRequests.length})`, icon: "pin" },
                  { key: "assigned", label: `Assigned to ${myUnit.call_sign} (${assignedToMe.length})`, icon: "shield" },
                  { key: "all", label: "All Punjab", icon: "globe" },
                ]}
              />
            </div>

            {scoped.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon="heart"
                  title="Nothing in this view"
                  description={
                    scope === "district"
                      ? `No fictional assistance requests are filed in ${myUnit.city_label} right now. Switch to All Punjab or create one from Request assistance.`
                      : scope === "assigned"
                        ? `No requests are assigned to ${myUnit.call_sign}. Open My district or All Punjab and assign a pending request.`
                        : "No assistance requests exist in the workspace yet."
                  }
                  action={
                    <Button href="/request-assistance" size="sm" variant="secondary" icon="plus">
                      Create a fictional request
                    </Button>
                  }
                />
              </div>
            ) : (
              <ul className="divide-y divide-line/60">
                {scoped.map((request) => {
                  const active = selected?.id === request.id;
                  const isOpen = OPEN_STATUSES.includes(request.status);
                  const step = NEXT_STEP[request.status];
                  const unitValue = unitChoices[request.id] ?? request.assigned_unit ?? myUnit.call_sign;
                  return (
                    <li key={request.id} className={active ? "bg-emerald-soft/40" : ""}>
                      <div className="px-4 py-4 sm:px-5">
                        <button
                          type="button"
                          onClick={() => setSelectedId(request.id)}
                          aria-pressed={active}
                          className="flex w-full items-start gap-3 text-left"
                        >
                          <span
                            className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                              request.status === "pending"
                                ? "bg-marigold-soft text-marigold-deep"
                                : request.status === "resolved"
                                  ? "bg-leaf-soft text-leaf"
                                  : request.status === "cancelled"
                                    ? "bg-sand text-inkMuted"
                                    : "bg-teal-soft text-teal"
                            }`}
                          >
                            <Icon name={CATEGORY_ICON[request.category]} className="h-[18px] w-[18px]" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[13.5px] font-semibold text-ink">
                                {ASSISTANCE_CATEGORY_LABELS[request.category]}
                              </span>
                              <Badge tone={ASSISTANCE_STATUS_TONE[request.status]} dot>
                                {ASSISTANCE_STATUS_LABELS[request.status]}
                              </Badge>
                              <SyntheticBadge label="Demo" />
                            </span>
                            <span className="mt-1 block text-xs leading-relaxed text-inkSoft">{request.description}</span>
                            <span className="mt-1 block text-[11px] text-inkMuted">
                              {request.id} · {request.requester_name} · {request.zone}, {request.city_label} · {timeAgo(request.created_at)}
                              {request.assigned_unit ? ` · unit ${request.assigned_unit}` : ""}
                            </span>
                          </span>
                        </button>

                        {active && (
                          <div className="mt-4 rounded-tile border border-line bg-white/75 p-3.5">
                            {isOpen ? (
                              <>
                                {request.status === "pending" ? (
                                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                                    <Field label="Assign synthetic unit" htmlFor={`assign-${request.id}`}>
                                      <SelectInput
                                        id={`assign-${request.id}`}
                                        value={unitValue}
                                        onChange={(event) =>
                                          setUnitChoices((prev) => ({ ...prev, [request.id]: event.target.value }))
                                        }
                                      >
                                        {unitByDistrict.map(({ district, units }) => (
                                          <optgroup key={district.code} label={district.label}>
                                            {units.map((unit) => (
                                              <option key={unit.id} value={unit.call_sign}>
                                                {unit.call_sign} · {VEHICLE_TYPE_LABELS[unit.vehicle_type]} · {SHIFT_LABELS[unit.shift]} shift
                                                {unit.corridor_code ? ` · ${unit.corridor_code}` : ""}
                                                {state.unitDuty[unit.id] ? " (on duty)" : " (standby)"}
                                              </option>
                                            ))}
                                          </optgroup>
                                        ))}
                                      </SelectInput>
                                    </Field>
                                    <Button size="sm" icon="shield" onClick={() => assignUnit(request)}>
                                      Assign unit (simulated)
                                    </Button>
                                  </div>
                                ) : (
                                  <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="min-w-0">
                                      <p className="text-[11px] font-bold uppercase tracking-wider text-inkMuted">Assigned unit</p>
                                      <p className="text-sm font-semibold text-ink">
                                        {request.assigned_unit ?? "—"}{" "}
                                        <span className="font-normal text-inkMuted">· {state.unitDuty[
                                          universe.patrolUnits.find((u) => u.call_sign === request.assigned_unit)?.id ?? ""
                                        ]
                                          ? "on duty"
                                          : "standby"}</span>
                                      </p>
                                    </div>
                                    {step && (
                                      <div className="flex flex-wrap gap-2">
                                        <Button size="sm" icon={step.icon} onClick={() => advance(request)}>
                                          {step.label}
                                        </Button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </>
                            ) : (
                              <p className="text-xs leading-relaxed text-inkSoft">
                                This demonstration request is <strong className="font-semibold text-ink">{ASSISTANCE_STATUS_LABELS[request.status].toLowerCase()}</strong> and needs no further action. It remains in the audit log for reference.
                              </p>
                            )}

                            <ol className="mt-3.5 space-y-2 border-t border-line/70 pt-3">
                              {request.timeline.slice(-4).map((entry, index) => (
                                <li key={`${entry.at}-${index}`} className="flex items-start gap-2 text-[12px] leading-snug">
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
                                  <span className="min-w-0 flex-1 text-inkSoft">{entry.label}</span>
                                  <span className="shrink-0 text-[10.5px] text-inkMuted" title={formatDateTime(entry.at)}>
                                    {timeAgo(entry.at)}
                                  </span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-3 text-[11px] text-inkMuted sm:px-5">
              <span>{openRequests.length} open across the workspace · {state.assistance.length} total requests</span>
              <Link href="/my-assistance" className="font-semibold text-teal hover:underline">
                Open full assistance log →
              </Link>
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">Shift activity</h2>
              <Badge tone="sand" icon="file">
                Audit trail
              </Badge>
            </div>
            {shiftActivity.length === 0 ? (
              <p className="text-[13px] text-inkMuted">No patrol or assistance activity recorded yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {shiftActivity.map((entry) => (
                  <li key={entry.id} className="flex items-start gap-2.5 rounded-xl border border-line/70 bg-paper/60 px-3 py-2.5">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] leading-snug text-ink">
                        <span className="font-semibold">{entry.actor}</span>{" "}
                        <span className="rounded bg-sand px-1.5 py-0.5 font-mono text-[10.5px] text-inkSoft">{entry.action}</span>{" "}
                        <span className="text-inkMuted">{entry.target}</span>
                      </p>
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-inkMuted">{entry.note}</p>
                    </div>
                    <span className="shrink-0 text-[10.5px] text-inkMuted" title={formatDateTime(entry.at)}>
                      {timeAgo(entry.at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <InlineNote tone="teal" icon="info" className="mt-4">
              Every action on this page writes to the browser-only audit log. Review everything from{" "}
              <Link href="/admin/audit" className="font-semibold underline underline-offset-2">
                Admin → Audit log
              </Link>{" "}
              or switch roles from <Link href="/account" className="font-semibold underline underline-offset-2">Account &amp; role</Link>.
            </InlineNote>
          </Card>
        </div>
      </div>
    </div>
  );
}

function unitDutyLabel(onDuty: boolean | undefined): string {
  return onDuty ? "On duty" : "Standby";
}
