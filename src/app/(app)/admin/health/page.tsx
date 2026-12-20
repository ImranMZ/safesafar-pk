"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  InlineNote,
  PageHeader,
  StatCard,
  SyntheticBadge,
  SyntheticNotice,
} from "@/components/ui";
import { useSynthetic } from "@/lib/synthetic/provider";
import { useDemo } from "@/lib/demo/workspace";
import { timeAgo } from "@/lib/format";

type CheckState = "idle" | "checking" | "ok" | "fallback" | "fail";

type EndpointCheck = {
  key: string;
  label: string;
  description: string;
  icon: IconName;
  state: CheckState;
  detail: string;
  ms: number | null;
};

const INITIAL_CHECKS: EndpointCheck[] = [
  {
    key: "places",
    label: "Place search API",
    description: "GET /api/places — Nominatim first, Photon second, curated synthetic places offline.",
    icon: "search",
    state: "idle",
    detail: "Not checked yet",
    ms: null,
  },
  {
    key: "routes",
    label: "Route planning API",
    description: "POST /api/routes — OpenStreetMap routing with a straight-line illustrative fallback.",
    icon: "route",
    state: "idle",
    detail: "Not checked yet",
    ms: null,
  },
];

const STORAGE_KEY = "safesafar.demo.v1";

function stateBadge(state: CheckState): { tone: "leaf" | "marigold" | "rose" | "sand" | "teal"; label: string } {
  switch (state) {
    case "idle":
      return { tone: "sand", label: "Not checked" };
    case "checking":
      return { tone: "teal", label: "Checking…" };
    case "ok":
      return { tone: "leaf", label: "Reachable" };
    case "fallback":
      return { tone: "marigold", label: "Fallback only" };
    case "fail":
      return { tone: "rose", label: "Unreachable" };
  }
}

export default function AdminHealthPage() {
  const { universe, errors } = useSynthetic();
  const { state, hydrated, storageAvailable } = useDemo();

  const [checks, setChecks] = useState<EndpointCheck[]>(INITIAL_CHECKS);
  const [running, setRunning] = useState(false);

  const meta = universe?.meta;
  const totalRecords = universe
    ? universe.cityScenarios.length +
      universe.cityMapPoints.length +
      universe.punjabScenarios.length +
      universe.punjabMapPoints.length +
      universe.hazards.length +
      universe.exhibition.length +
      universe.facilities.length +
      universe.patrolUnits.length +
      universe.notifications.length
    : 0;

  const storedBytes = useMemo(() => {
    try {
      return new Blob([JSON.stringify(state)]).size;
    } catch {
      return JSON.stringify(state).length;
    }
  }, [state]);

  const workspaceRows = [
    { label: "Fictional observations", value: state.reports.length },
    { label: "Assistance requests", value: state.assistance.length },
    { label: "Ride sessions", value: state.rides.length },
    { label: "Saved items", value: state.savedItems.length },
    { label: "Notifications", value: state.notifications.length },
    { label: "Audit entries", value: state.audit.length },
    { label: "Team personas", value: state.team.length },
    { label: "Trusted contacts", value: state.contacts.length },
  ];

  const runtimeChecks: { label: string; ok: boolean; detail: string }[] = [
    {
      label: "Synthetic universe loaded",
      ok: Boolean(universe) && errors.length === 0,
      detail: errors.length === 0 ? `${meta?.name ?? "Dataset"} v${meta?.version ?? "?"} · ${totalRecords} records` : errors[0],
    },
    {
      label: "Integrity checks",
      ok: errors.length === 0,
      detail: errors.length === 0 ? "All fail-closed checks passed" : `${errors.length} error(s) reported`,
    },
    {
      label: "Workspace hydrated",
      ok: hydrated,
      detail: hydrated ? "localStorage state loaded into the provider" : "Waiting for client hydration",
    },
    {
      label: "Browser storage writable",
      ok: storageAvailable,
      detail: storageAvailable
        ? `localStorage key “${STORAGE_KEY}” · ~${(storedBytes / 1024).toFixed(1)} KB`
        : "Storage is unavailable — the workspace runs in memory and resets on reload",
    },
    {
      label: "Reduced motion preference",
      ok: true,
      detail: state.prefs.reduceMotion ? "Reduced motion is on in workspace settings" : "Animations follow your OS and workspace settings",
    },
  ];

  const successful = runtimeChecks.filter((check) => check.ok).length;
  const healthy = successful === runtimeChecks.length && errors.length === 0;

  const runChecks = async () => {
    if (running) return;
    setRunning(true);
    setChecks((prev) => prev.map((item) => ({ ...item, state: "checking", detail: "Contacting local API route…", ms: null })));

    const runPlaces = async (): Promise<EndpointCheck> => {
      const started = performance.now();
      try {
        const response = await fetch("/api/places?q=Jinnah%20Hospital%20Lahore", { cache: "no-store" });
        const elapsed = Math.round(performance.now() - started);
        if (!response.ok) {
          return { ...INITIAL_CHECKS[0], state: "fail", detail: `API replied with HTTP ${response.status}`, ms: elapsed };
        }
        const data = (await response.json()) as { results?: { source?: string }[]; source?: string };
        const count = data.results?.length ?? 0;
        const source = data.results?.[0]?.source ?? data.source ?? "unknown";
        if (count === 0) {
          return { ...INITIAL_CHECKS[0], state: "fallback", detail: "No results returned — offline fallback places remain available", ms: elapsed };
        }
        if (source === "synthetic-fallback") {
          return { ...INITIAL_CHECKS[0], state: "fallback", detail: `${count} curated synthetic place${count === 1 ? "" : "s"} returned (live providers unreachable)`, ms: elapsed };
        }
        return { ...INITIAL_CHECKS[0], state: "ok", detail: `${count} live result${count === 1 ? "" : "s"} via ${source}`, ms: elapsed };
      } catch {
        return { ...INITIAL_CHECKS[0], state: "fail", detail: "Request failed — check that the app server is running", ms: Math.round(performance.now() - started) };
      }
    };

    const runRoutes = async (): Promise<EndpointCheck> => {
      const started = performance.now();
      try {
        const response = await fetch("/api/routes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            origin: [74.348, 31.504],
            destination: [74.372, 31.522],
            mode: "driving",
          }),
        });
        const elapsed = Math.round(performance.now() - started);
        if (!response.ok) {
          return { ...INITIAL_CHECKS[1], state: "fail", detail: `API replied with HTTP ${response.status} — the trip planner falls back to an illustrative straight line`, ms: elapsed };
        }
        const data = (await response.json()) as { routes?: { coordinates?: unknown[]; distance?: number }[] };
        const first = data.routes?.[0];
        const points = Array.isArray(first?.coordinates) ? first.coordinates.length : 0;
        if (points < 2) {
          return { ...INITIAL_CHECKS[1], state: "fallback", detail: "Route response had no usable geometry", ms: elapsed };
        }
        return { ...INITIAL_CHECKS[1], state: "ok", detail: `Route geometry with ${points} points returned in ${elapsed} ms (synthetic probe coordinates)`, ms: elapsed };
      } catch {
        return { ...INITIAL_CHECKS[1], state: "fail", detail: "Request failed — trip planning uses the illustrative fallback line", ms: Math.round(performance.now() - started) };
      }
    };

    const [places, routes] = await Promise.all([runPlaces(), runRoutes()]);
    setChecks([places, routes]);
    setRunning(false);
  };

  return (
    <div>
      <PageHeader
        kicker="Admin console · Health"
        title="System health"
        urdu="سسٹم ہیلتھ"
        description="A browser-side view of the synthetic data pipeline, the simulated demo workspace, and the optional live services (maps, place search, routing) that SafeSafar degrades away from gracefully. This is a self-check, not a production monitoring system."
        icon="activity"
        actions={
          <Button size="sm" icon="activity" onClick={runChecks} loading={running}>
            {running ? "Running checks…" : "Run connection checks"}
          </Button>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="Everything on this page describes this demo session only. No server telemetry, real user data, or emergency-service availability is measured."
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Runtime checks passing" value={successful} suffix={`/ ${runtimeChecks.length}`} hint={healthy ? "Synthetic core is healthy" : "See failing checks below"} icon="shield" tone={healthy ? "emerald" : "rose"} />
        <StatCard label="Synthetic records loaded" value={totalRecords} hint="Across nine datasets" icon="database" tone="teal" delay={0.05} />
        <StatCard label="Dataset version" value={Number(meta?.version.split(".")[0] ?? 0)} suffix={`.${meta?.version.split(".").slice(1).join(".") ?? "0"}`} hint={`Seed ${meta?.seed ?? "—"} · generated ${meta?.generated_at ?? "—"}`} icon="layers" tone="marigold" delay={0.1} />
        <StatCard label="Workspace size" value={Math.max(1, Math.round(storedBytes / 1024))} suffix="KB" hint={hydrated && storageAvailable ? "Persisted in localStorage" : "In-memory only"} icon="file" tone="rose" delay={0.15} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="space-y-5">
          {/* Runtime checks */}
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-4 py-3.5 sm:px-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Runtime checks</h2>
                <p className="text-[11.5px] text-inkMuted">Evaluated from the live providers on every render.</p>
              </div>
              <Badge tone={healthy ? "leaf" : "rose"} dot>
                {healthy ? "All systems nominal" : `${runtimeChecks.length - successful} issue${runtimeChecks.length - successful === 1 ? "" : "s"}`}
              </Badge>
            </div>
            <ul className="divide-y divide-line/60">
              {runtimeChecks.map((check) => (
                <li key={check.label} className="flex items-start gap-3 px-4 py-3.5 sm:px-5">
                  <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl ${check.ok ? "bg-leaf-soft text-leaf" : "bg-rose-soft text-rose-deep"}`}>
                    <Icon name={check.ok ? "check" : "alert"} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-ink">
                      {check.label}
                      <Badge tone={check.ok ? "leaf" : "rose"} dot>
                        {check.ok ? "Pass" : "Fail"}
                      </Badge>
                    </p>
                    <p className="mt-1 break-words text-xs leading-relaxed text-inkSoft">{check.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-2.5 text-[11px] text-inkMuted sm:px-5">
              <span>Evaluated each time this page loads · newest first</span>
              <SyntheticBadge label="Self-check" />
            </div>
          </Card>

          {/* Endpoint checks */}
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-4 py-3.5 sm:px-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Optional live services</h2>
                <p className="text-[11.5px] text-inkMuted">Called only when you press the button — never polled in the background.</p>
              </div>
              <Button size="sm" variant="secondary" icon="play" onClick={runChecks} loading={running}>
                {running ? "Checking…" : "Run checks"}
              </Button>
            </div>
            <ul className="divide-y divide-line/60">
              {checks.map((check) => {
                const badge = stateBadge(check.state);
                return (
                  <li key={check.key} className="flex items-start gap-3 px-4 py-4 sm:px-5">
                    <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-teal-soft text-teal">
                      <Icon name={check.icon} className="h-[17px] w-[17px]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-[13.5px] font-semibold text-ink">{check.label}</p>
                        <Badge tone={badge.tone} dot={check.state === "ok" || check.state === "checking"}>
                          {badge.label}
                        </Badge>
                        {check.ms !== null && <span className="font-mono text-[10.5px] text-inkMuted">{check.ms} ms</span>}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-inkSoft">{check.description}</p>
                      <p className="mt-1.5 rounded-lg bg-paper/80 px-2.5 py-1.5 text-[11.5px] leading-relaxed text-inkMuted">{check.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-line/70 bg-white/60 px-4 py-2.5 text-[11px] leading-relaxed text-inkMuted sm:px-5">
              Maps use CARTO / OpenStreetMap tiles directly from the browser. Place search and routing are proxied through this app&apos;s own API
              routes with rate limiting, caching, and offline fallbacks. None of these services are required for the synthetic explorers.
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          {/* Service dependency list */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">Dependency posture</h2>
              <Badge tone="teal" icon="globe">
                Zero-config
              </Badge>
            </div>
            <ul className="space-y-2.5">
              {[
                { name: "Synthetic datasets", role: "Bundled JSON — always available", tone: "leaf" as const },
                { name: "Demo workspace", role: "Browser localStorage — no backend", tone: "leaf" as const },
                { name: "Map tiles", role: "CARTO light / OpenStreetMap — needs internet", tone: "marigold" as const },
                { name: "Place search", role: "Nominatim → Photon → synthetic places", tone: "marigold" as const },
                { name: "Route planning", role: "OSM routing → illustrative straight line", tone: "marigold" as const },
                { name: "Supabase (optional)", role: "Read-only mirror; never required at runtime", tone: "sand" as const },
              ].map((item) => (
                <li key={item.name} className="flex items-start justify-between gap-3 rounded-xl border border-line bg-paper/60 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-ink">{item.name}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-inkMuted">{item.role}</p>
                  </div>
                  <Badge tone={item.tone} dot>
                    {item.tone === "leaf" ? "Always on" : item.tone === "marigold" ? "Graceful" : "Optional"}
                  </Badge>
                </li>
              ))}
            </ul>
            <InlineNote tone="teal" icon="info" className="mt-4">
              If live place search or routing is unavailable, the app keeps working with curated synthetic places and an illustrative straight-line
              route that is clearly labelled.
            </InlineNote>
          </Card>

          {/* Workspace */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">Simulated workspace</h2>
              <Badge tone="sand" icon="database">
                localStorage
              </Badge>
            </div>
            <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-2">
              {workspaceRows.map((row) => (
                <div key={row.label} className="rounded-tile border border-line bg-paper/70 px-3 py-2.5">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">{row.label}</dt>
                  <dd className="mt-1 font-display text-2xl font-semibold leading-none text-ink">{row.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[11px] leading-relaxed text-inkMuted">
              Latest audit entry:{" "}
              {state.audit[0] ? (
                <>
                  <span className="font-medium text-inkSoft">{state.audit[0].action}</span> by {state.audit[0].actor} · {timeAgo(state.audit[0].at)}
                </>
              ) : (
                "none yet"
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button href="/admin/data" size="sm" variant="secondary" icon="database">
                Data console
              </Button>
              <Button href="/admin/audit" size="sm" variant="ghost" icon="file">
                Audit log
              </Button>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-2 font-display text-lg font-semibold text-ink">Something looks wrong?</h2>
            <p className="text-[13px] leading-relaxed text-inkSoft">
              Because all state lives in this browser, most issues clear with a demo reset. That restores the seeded workspace — fictional
              observations, assistance requests, saved items, team personas, patrol duty, notifications, and audit entries.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button href="/settings" size="sm" variant="secondary" icon="refresh">
                Reset demo data
              </Button>
              <Link href="/help" className="inline-flex h-9 items-center gap-1.5 px-2 text-[12.5px] font-semibold text-teal hover:underline">
                Help &amp; helplines <Icon name="arrowRight" className="h-4 w-4" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
