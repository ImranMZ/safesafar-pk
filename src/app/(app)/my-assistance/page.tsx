"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  InlineNote,
  PageHeader,
  SelectInput,
  SyntheticBadge,
  SyntheticNotice,
  Tabs,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import {
  ASSISTANCE_CATEGORIES,
  ASSISTANCE_CATEGORY_LABELS,
  ASSISTANCE_STATUS_LABELS,
  ASSISTANCE_STATUS_TONE,
  ROLE_LABELS,
  SHIFT_LABELS,
  VEHICLE_TYPE_LABELS,
} from "@/lib/catalog";
import { formatDateTime, timeAgo } from "@/lib/format";
import type { AssistanceCategory, AssistanceStatus } from "@/lib/demo/types";
import type { PatrolUnit } from "@/lib/synthetic/types";

const CATEGORY_ICON: Record<AssistanceCategory, IconName> = {
  medical: "heart",
  police: "shield",
  rescue: "alert",
  fire: "fire",
  safety_escort: "users",
  other: "help",
};

type FilterKey = "all" | "pending" | "active" | "resolved" | "cancelled";

const FILTERS: Record<FilterKey, (status: AssistanceStatus) => boolean> = {
  all: () => true,
  pending: (status) => status === "pending",
  active: (status) => status === "assigned" || status === "en_route" || status === "on_scene",
  resolved: (status) => status === "resolved",
  cancelled: (status) => status === "cancelled",
};

const NEXT_ACTION: Partial<Record<AssistanceStatus, { next: AssistanceStatus; label: string; actor: string }>> = {
  assigned: { next: "en_route", label: "Mark en route", actor: "Simulated officer" },
  en_route: { next: "on_scene", label: "Mark on scene", actor: "Simulated officer" },
  on_scene: { next: "resolved", label: "Mark resolved", actor: "Simulated officer" },
};

export default function MyAssistancePage() {
  const universe = useUniverse();
  const { state, updateAssistance } = useDemo();
  const [filter, setFilter] = useState<FilterKey>("all");
  const [unitChoices, setUnitChoices] = useState<Record<string, string>>({});

  const canManage = state.signedIn && (state.profile.role === "officer" || state.profile.role === "admin");
  const myUnit = useMemo(
    () => universe.patrolUnits.find((unit) => unit.city_code === state.profile.city_code) ?? universe.patrolUnits[0],
    [universe.patrolUnits, state.profile.city_code],
  );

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

  const requests = useMemo(
    () => [...state.assistance].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [state.assistance],
  );

  const counts = useMemo(() => {
    const base: Record<FilterKey, number> = { all: 0, pending: 0, active: 0, resolved: 0, cancelled: 0 };
    for (const request of requests) {
      base.all += 1;
      if (FILTERS.pending(request.status)) base.pending += 1;
      else if (FILTERS.active(request.status)) base.active += 1;
      else if (FILTERS.resolved(request.status)) base.resolved += 1;
      else if (FILTERS.cancelled(request.status)) base.cancelled += 1;
    }
    return base;
  }, [requests]);

  const filtered = requests.filter((request) => FILTERS[filter](request.status));

  const accept = (id: string) => {
    const unit = unitChoices[id] ?? (state.profile.role === "officer" ? myUnit.call_sign : universe.patrolUnits[0].call_sign);
    updateAssistance(id, "assigned", { unit, note: `Assigned to synthetic unit ${unit} for demonstration. No real dispatch occurred.` });
  };

  if (!state.signedIn) {
    return (
      <div>
        <PageHeader kicker="Assistance · Simulated" title="My assistance" urdu="میری مدد" description="Track your simulated assistance requests through a browser-only officer workflow." icon="clipboard" />
        <Card className="mx-auto max-w-xl p-8 text-center">
          <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-marigold-soft text-marigold-deep">
            <Icon name="lock" className="h-6 w-6" />
          </span>
          <h2 className="font-display text-2xl font-semibold text-ink">Sign in to the simulated workspace</h2>
          <p className="mt-2 text-sm leading-relaxed text-inkSoft">Your assistance requests live in this browser only. Start a simulated session to view or create them.</p>
          <div className="mt-5 flex justify-center gap-2">
            <Button href="/login" icon="login">Simulated sign in</Button>
            <Button href="/" variant="secondary">Back to dashboard</Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        kicker="Assistance · Simulated workspace"
        title="My assistance"
        urdu="میری مدد"
        description="Follow fictional assistance requests from pending to resolved. Seeded examples are joined by anything you create in this browser. Nothing here is a real dispatch."
        icon="clipboard"
        actions={<Button href="/request-assistance" size="sm" icon="plus">New request</Button>}
      />
      <SyntheticNotice className="mb-5" />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs<FilterKey>
          value={filter}
          onChange={setFilter}
          items={[
            { key: "all", label: "All", count: counts.all },
            { key: "pending", label: "Pending", count: counts.pending },
            { key: "active", label: "In progress", count: counts.active },
            { key: "resolved", label: "Resolved", count: counts.resolved },
            { key: "cancelled", label: "Cancelled", count: counts.cancelled },
          ]}
        />
        <Badge tone={canManage ? "emerald" : "teal"} icon={canManage ? "shield" : "eye"} dot>
          {canManage ? `${ROLE_LABELS[state.profile.role]} controls enabled` : "Resident view — sign in as officer/admin to progress requests"}
        </Badge>
      </div>

      {!canManage && (
        <InlineNote tone="teal" icon="info" className="mb-5">
          You are viewing as a resident. To move a pending request to assigned, en route, on scene, or resolved, open{" "}
          <Link href="/account" className="font-semibold underline underline-offset-2">Account &amp; role</Link> and switch to the simulated Officer or Admin role.
        </InlineNote>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon="heart"
          title={filter === "all" ? "No simulated assistance requests yet" : "Nothing in this state"}
          description="Try another filter or create a fictional request to see the simulated workflow."
          action={<Button href="/request-assistance" icon="plus">Request assistance</Button>}
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map((request) => {
            const active = request.status !== "resolved" && request.status !== "cancelled";
            const next = NEXT_ACTION[request.status];
            const unitChoice = unitChoices[request.id] ?? (state.profile.role === "officer" ? myUnit.call_sign : universe.patrolUnits[0].call_sign);
            return (
              <Card key={request.id} className="flex flex-col p-5">
                <div className="flex items-start gap-3">
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${
                    request.category === "medical" ? "bg-rose-soft text-rose-deep" : request.category === "police" ? "bg-sky-soft text-sky" : request.category === "fire" ? "bg-marigold-soft text-marigold-deep" : "bg-emerald-soft text-emerald"
                  }`}>
                    <Icon name={CATEGORY_ICON[request.category]} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">{ASSISTANCE_CATEGORY_LABELS[request.category]}</h2>
                      <SyntheticBadge />
                      <Badge tone={ASSISTANCE_STATUS_TONE[request.status]} dot>{ASSISTANCE_STATUS_LABELS[request.status]}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-inkMuted">
                      {request.id} · {request.requester_name} · {request.zone}, {request.city_label} · {timeAgo(request.created_at)}
                    </p>
                  </div>
                </div>

                <p className="mt-3 flex-1 text-[13.5px] leading-relaxed text-inkSoft">{request.description}</p>

                <dl className="mt-3.5 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                  <div className="rounded-xl border border-line/80 bg-paper/70 px-3 py-2">
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Zone</dt>
                    <dd className="mt-0.5 font-medium text-ink">{request.zone}</dd>
                  </div>
                  <div className="rounded-xl border border-line/80 bg-paper/70 px-3 py-2">
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Assigned unit</dt>
                    <dd className="mt-0.5 font-medium text-ink">{request.assigned_unit ?? "Not assigned"}</dd>
                  </div>
                  <div className="rounded-xl border border-line/80 bg-paper/70 px-3 py-2">
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Updated</dt>
                    <dd className="mt-0.5 font-medium text-ink">{formatDateTime(request.updated_at)}</dd>
                  </div>
                </dl>

                <div className="mt-4 rounded-tile border border-line/80 bg-white/65 p-3.5">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-inkMuted">Simulated timeline</p>
                  <ol className="relative space-y-2.5 border-l-2 border-line/80 pl-4">
                    {request.timeline.map((entry, index) => (
                      <li key={`${entry.at}-${index}`} className="relative">
                        <span className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-paper ${index === request.timeline.length - 1 ? "bg-marigold" : "bg-emerald"}`} aria-hidden="true" />
                        <p className="text-xs font-medium leading-snug text-ink">{entry.label}</p>
                        <p className="text-[10px] text-inkMuted">{formatDateTime(entry.at)}</p>
                      </li>
                    ))}
                  </ol>
                </div>

                {active && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/70 pt-4">
                    {canManage ? (
                      <>
                        {request.status === "pending" && (
                          <>
                            <div className="w-full sm:w-40">
                              <label htmlFor={`unit-${request.id}`} className="sr-only">Synthetic patrol unit</label>
                              <SelectInput
                                id={`unit-${request.id}`}
                                value={unitChoice}
                                onChange={(event) => setUnitChoices((prev) => ({ ...prev, [request.id]: event.target.value }))}
                                className="py-2 text-xs"
                              >
                                {unitByDistrict.map(({ district, units }) => (
                                  <optgroup key={district.code} label={district.label}>
                                    {units.map((unit) => (
                                      <option key={unit.id} value={unit.call_sign}>
                                        {unit.call_sign} · {VEHICLE_TYPE_LABELS[unit.vehicle_type]} · {SHIFT_LABELS[unit.shift]} shift
                                        {unit.corridor_code ? ` · ${unit.corridor_code}` : ""}
                                      </option>
                                    ))}
                                  </optgroup>
                                ))}
                              </SelectInput>
                            </div>
                            <Button size="sm" icon="shield" onClick={() => accept(request.id)}>Accept &amp; assign</Button>
                          </>
                        )}
                        {next && (
                          <Button size="sm" icon="arrowRight" onClick={() => updateAssistance(request.id, next.next, { note: `${next.label} in the simulated workspace.` })}>
                            {next.label}
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" icon="x" className="text-rose hover:bg-rose-soft" onClick={() => updateAssistance(request.id, "cancelled", { note: "Cancelled by demo staff. No real request existed." })}>
                          Cancel
                        </Button>
                      </>
                    ) : request.status === "pending" ? (
                      <>
                        <span className="text-xs text-inkMuted">Awaiting a simulated officer to accept this demo request.</span>
                        <Button size="sm" variant="ghost" icon="x" className="ml-auto text-rose hover:bg-rose-soft" onClick={() => updateAssistance(request.id, "cancelled", { note: "Cancelled by resident in the simulated workspace." })}>
                          Cancel request
                        </Button>
                      </>
                    ) : (
                      <span className="flex items-center gap-2 text-xs text-inkMuted">
                        <Icon name="shield" className="h-4 w-4 text-emerald" />
                        {request.assigned_unit} is handling this fictional request in the demo.
                      </span>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <InlineNote tone="marigold" icon="info" className="mt-6">
        <strong>Reminder:</strong> no assistance request here reaches a real dispatcher. Categories are labels on fictional
        scenarios. For real emergencies in Pakistan call Rescue 1122, Police 15, or Edhi 115.{" "}
        {ASSISTANCE_CATEGORIES.map((category) => category.label).join(" · ")} are demonstrated as synthetic workflows only.
      </InlineNote>
    </div>
  );
}
