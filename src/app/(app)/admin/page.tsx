"use client";

import Link from "next/link";
import { useMemo } from "react";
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
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import {
  ASSISTANCE_STATUS_LABELS,
  ASSISTANCE_STATUS_TONE,
  REPORT_CATEGORY_LABELS,
  REPORT_STATUS_LABELS,
  REPORT_STATUS_TONE,
} from "@/lib/catalog";
import { formatDateTime, timeAgo } from "@/lib/format";
import type { AssistanceStatus } from "@/lib/demo/types";

const OPEN_ASSISTANCE: AssistanceStatus[] = ["pending", "assigned", "en_route", "on_scene"];

const SHORTCUTS: { href: string; label: string; icon: IconName; body: string; tone: string }[] = [
  { href: "/admin/reports", label: "Moderation queue", icon: "clipboard", body: "Review fictional observations with a checklist and notes.", tone: "bg-marigold-soft text-marigold-deep" },
  { href: "/admin/patrol", label: "Patrol board", icon: "map", body: "Watch synthetic units glide along generated routes.", tone: "bg-emerald-soft text-emerald" },
  { href: "/admin/team", label: "Team", icon: "users", body: "Add, edit, and remove fictional team members.", tone: "bg-teal-soft text-teal" },
  { href: "/admin/audit", label: "Audit log", icon: "file", body: "Trace every simulated action in the workspace.", tone: "bg-sky-soft text-sky" },
  { href: "/admin/data", label: "Data console", icon: "database", body: "Inspect the nine validated synthetic datasets.", tone: "bg-sand text-inkSoft" },
  { href: "/admin/scoring", label: "Scoring gates", icon: "target", body: "Readiness gates only — no area safety scores.", tone: "bg-rose-soft text-rose-deep" },
];

export default function AdminOverviewPage() {
  const universe = useUniverse();
  const { state } = useDemo();

  const pendingReports = useMemo(
    () => state.reports.filter((report) => report.status === "pending"),
    [state.reports],
  );
  const inReview = useMemo(
    () => state.reports.filter((report) => report.status === "under_review"),
    [state.reports],
  );
  const openAssistance = useMemo(
    () => state.assistance.filter((request) => OPEN_ASSISTANCE.includes(request.status)),
    [state.assistance],
  );
  const onDutyUnits = universe.patrolUnits.filter((unit) => state.unitDuty[unit.id]);
  const unread = state.notifications.filter((item) => !item.read).length;

  const approved = state.reports.filter((report) => report.status === "approved").length;
  const rejected = state.reports.filter((report) => report.status === "rejected").length;
  const needsInfo = state.reports.filter((report) => report.status === "needs_information").length;

  const queuePreview = useMemo(
    () =>
      [...state.reports]
        .filter((report) => report.status === "pending" || report.status === "under_review")
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 5),
    [state.reports],
  );

  const recentAudit = state.audit.slice(0, 6);

  const snapshot = [
    { label: "Total observations", value: state.reports.length },
    { label: "Approved (demo)", value: approved },
    { label: "Needs information", value: needsInfo },
    { label: "Not approved", value: rejected },
    { label: "Trusted contacts", value: state.contacts.length },
    { label: "Saved items", value: state.savedItems.length },
    { label: "Rides recorded", value: state.rides.length },
    { label: "Team members", value: state.team.length },
  ];

  return (
    <div>
      <PageHeader
        kicker="Admin console · Simulated operations"
        title="Admin overview"
        urdu="ایڈمن جائزہ"
        description="A single view of the browser-only demo workspace: moderation queue, simulated assistance, synthetic patrol duty, audit activity, and dataset health. Every control here affects localStorage only."
        icon="sliders"
        actions={
          <>
            <Button href="/admin/reports" size="sm" icon="clipboard">
              Open moderation queue
            </Button>
            <Button href="/admin/patrol" size="sm" variant="secondary" icon="map">
              Patrol board
            </Button>
          </>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="Admin controls are a rehearsal of product workflows, not real administration. No real officer, vehicle, resident, or emergency service is connected, and nothing here can dispatch help."
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Awaiting moderation"
          value={pendingReports.length}
          hint={`${inReview.length} in review · ${state.reports.length} total fictional observations`}
          icon="clipboard"
          tone="marigold"
        />
        <StatCard
          label="Open assistance requests"
          value={openAssistance.length}
          hint={`${state.assistance.length} total simulated requests`}
          icon="heart"
          tone="rose"
          delay={0.05}
        />
        <StatCard
          label="Synthetic units on duty"
          value={onDutyUnits.length}
          suffix={`/ ${universe.patrolUnits.length}`}
          hint="Toggle duty on the patrol board"
          icon="shield"
          tone="emerald"
          delay={0.1}
        />
        <StatCard
          label="Audit entries"
          value={state.audit.length}
          hint={state.audit[0] ? `Latest ${timeAgo(state.audit[0].at)}` : "No activity yet"}
          icon="file"
          tone="teal"
          delay={0.15}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="space-y-5">
          {/* Moderation preview */}
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-4 py-3.5 sm:px-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Moderation queue snapshot</h2>
                <p className="text-[11.5px] text-inkMuted">Oldest-in-queue fictional observations waiting for a demo reviewer.</p>
              </div>
              <Button href="/admin/reports" size="sm" variant="secondary" iconRight="arrowRight">
                Open queue
              </Button>
            </div>
            {queuePreview.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="font-display text-lg font-semibold text-ink">Queue is clear</p>
                <p className="mt-1 text-[13px] text-inkSoft">
                  No fictional observations are waiting. Submit one from the community flow to see it arrive here.
                </p>
                <Button href="/report" size="sm" variant="secondary" icon="plus" className="mt-3">
                  Submit a fictional observation
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-line/60">
                {queuePreview.map((report) => (
                  <li key={report.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
                    <span
                      className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[11px] font-bold ${
                        report.status === "pending" ? "bg-marigold-soft text-marigold-deep" : "bg-sky-soft text-sky"
                      }`}
                    >
                      {report.status === "pending" ? "P" : "R"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[13px] font-semibold text-ink">{REPORT_CATEGORY_LABELS[report.category]}</span>
                        <Badge tone={REPORT_STATUS_TONE[report.status]} dot>
                          {REPORT_STATUS_LABELS[report.status]}
                        </Badge>
                        <SyntheticBadge label="Fictional" />
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-inkSoft">{report.description}</p>
                      <p className="mt-1 text-[11px] text-inkMuted">
                        {report.id} · {report.zone}, {report.city_label} · {report.author_name} · {timeAgo(report.created_at)}
                      </p>
                    </div>
                    <Link
                      href="/admin/reports"
                      className="shrink-0 self-center rounded-lg border border-line bg-white px-2.5 py-1.5 text-[11px] font-semibold text-teal transition hover:border-emerald/40"
                    >
                      Review
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-2.5 text-[11px] text-inkMuted sm:px-5">
              <span>{pendingReports.length} pending · {inReview.length} under review</span>
              <Link href="/my-reports" className="font-semibold text-teal hover:underline">
                See all observations →
              </Link>
            </div>
          </Card>

          {/* Shortcuts */}
          <section aria-label="Admin shortcuts">
            <h2 className="mb-3 font-display text-lg font-semibold text-ink">Console shortcuts</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {SHORTCUTS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-start gap-3 rounded-tile border border-line bg-white/70 p-3.5 transition hover:-translate-y-0.5 hover:border-emerald/35 hover:shadow-card"
                >
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.tone}`}>
                    <Icon name={item.icon} className="h-[18px] w-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-display text-[15px] font-semibold text-ink">{item.label}</span>
                      <Icon name="arrowRight" className="h-4 w-4 text-inkMuted transition-transform group-hover:translate-x-0.5 group-hover:text-emerald" />
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-inkSoft">{item.body}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* Workspace snapshot */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">Workspace snapshot</h2>
              <Badge tone="sand" icon="database">
                localStorage
              </Badge>
            </div>
            <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {snapshot.map((item) => (
                <div key={item.label} className="rounded-tile border border-line bg-paper/70 px-3 py-2.5">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">{item.label}</dt>
                  <dd className="mt-1 font-display text-2xl font-semibold leading-none text-ink">{item.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-[11px] leading-relaxed text-inkMuted">
              Snapshot counts describe this browser&apos;s demo workspace only. They are not real statistics and reset with the
              seeded state from{" "}
              <Link href="/settings" className="font-semibold text-teal hover:underline">
                Settings
              </Link>
              .
            </p>
          </Card>
        </div>

        <div className="space-y-5">
          {/* Assistance preview */}
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-line/70 px-4 py-3.5 sm:px-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Open simulated assistance</h2>
                <p className="text-[11.5px] text-inkMuted">Requests waiting for assignment or progress.</p>
              </div>
              <Badge tone={openAssistance.length > 0 ? "marigold" : "leaf"} dot>
                {openAssistance.length} open
              </Badge>
            </div>
            {openAssistance.length === 0 ? (
              <p className="px-5 py-6 text-center text-[13px] text-inkSoft">No open simulated requests right now.</p>
            ) : (
              <ul className="divide-y divide-line/60">
                {openAssistance.slice(0, 5).map((request) => (
                  <li key={request.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-ink">
                        {request.id} · {request.zone}, {request.city_label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-inkMuted">
                        {request.requester_name}
                        {request.assigned_unit ? ` · unit ${request.assigned_unit}` : " · unassigned"} · {timeAgo(request.created_at)}
                      </p>
                    </div>
                    <Badge tone={ASSISTANCE_STATUS_TONE[request.status]} dot>
                      {ASSISTANCE_STATUS_LABELS[request.status]}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-2.5 text-[11px] text-inkMuted sm:px-5">
              <span>Officer controls live on the officer dashboard</span>
              <Link href="/officer" className="font-semibold text-teal hover:underline">
                Open officer dashboard →
              </Link>
            </div>
          </Card>

          {/* Patrol preview */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">Synthetic patrol units</h2>
              <Badge tone="emerald" dot>
                {onDutyUnits.length} on duty
              </Badge>
            </div>
            <ul className="space-y-2">
              {universe.patrolUnits.map((unit) => {
                const duty = Boolean(state.unitDuty[unit.id]);
                return (
                  <li
                    key={unit.id}
                    className="flex items-center gap-3 rounded-xl border border-line/80 bg-paper/60 px-3 py-2"
                  >
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[10px] font-bold ${
                        duty ? "bg-emerald text-paper" : "bg-sand text-inkSoft"
                      }`}
                    >
                      {unit.call_sign.replace("Safar-", "S")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-ink">{unit.call_sign} · {unit.officer_name}</p>
                      <p className="truncate text-[11px] text-inkMuted">{unit.vehicle} · {unit.city_label}</p>
                    </div>
                    <Badge tone={duty ? "leaf" : "sand"} dot>
                      {duty ? "On duty" : "Standby"}
                    </Badge>
                  </li>
                );
              })}
            </ul>
            <Button href="/admin/patrol" size="sm" variant="secondary" icon="map" fullWidth className="mt-4">
              Open animated patrol board
            </Button>
          </Card>

          {/* Recent audit */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">Recent audit entries</h2>
              <Link href="/admin/audit" className="text-xs font-semibold text-teal hover:underline">
                View all
              </Link>
            </div>
            {recentAudit.length === 0 ? (
              <p className="text-[13px] text-inkMuted">No audit entries yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {recentAudit.map((entry) => (
                  <li key={entry.id} className="flex items-start gap-2.5 border-b border-line/50 pb-2.5 last:border-0 last:pb-0">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-marigold" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] leading-snug text-ink">
                        <span className="font-semibold">{entry.actor}</span>{" "}
                        <span className="rounded bg-sand px-1.5 py-0.5 font-mono text-[10.5px] text-inkSoft">{entry.action}</span>
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-inkMuted">{entry.note}</p>
                    </div>
                    <span className="shrink-0 text-[10.5px] text-inkMuted" title={formatDateTime(entry.at)}>
                      {timeAgo(entry.at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <InlineNote tone="teal" icon="info">
            <strong>Unread notifications:</strong> {unread}. Every moderation decision, assistance update, and duty change adds a
            notification and an audit row.{" "}
            <Link href="/notifications" className="font-semibold underline underline-offset-2">
              Open inbox
            </Link>
            .
          </InlineNote>
        </div>
      </div>
    </div>
  );
}
