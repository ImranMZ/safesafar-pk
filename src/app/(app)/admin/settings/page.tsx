"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  InlineNote,
  Modal,
  PageHeader,
  SyntheticBadge,
  SyntheticNotice,
  Toggle,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import { ROLE_LABELS } from "@/lib/catalog";
import { formatDateTime, timeAgo } from "@/lib/format";

const CONSOLE_LINKS: { href: string; label: string; icon: IconName; body: string }[] = [
  { href: "/admin/reports", label: "Moderation queue", icon: "clipboard", body: "Checklist-based review of fictional observations." },
  { href: "/admin/patrol", label: "Patrol board", icon: "map", body: "Animated synthetic units and on-duty toggles." },
  { href: "/admin/team", label: "Team", icon: "users", body: "Fictional roster of admins, moderators, officers, residents." },
  { href: "/admin/audit", label: "Audit log", icon: "file", body: "Searchable record of every simulated browser action." },
  { href: "/admin/data", label: "Data console", icon: "database", body: "Read-only inspector for the nine synthetic datasets." },
  { href: "/admin/scoring", label: "Scoring gates", icon: "target", body: "Readiness gates and the no-safety-score boundary." },
  { href: "/admin/health", label: "System health", icon: "activity", body: "Runtime checks and optional live-service probes." },
];

export default function AdminSettingsPage() {
  const universe = useUniverse();
  const { state, storageAvailable, hydrated, setReduceMotion, resetDemo, addAudit, addNotification } = useDemo();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const seededTeam = universe.exhibition.length > 0 ? 6 : state.team.length;
  const userReports = state.reports.filter((report) => report.source === "user").length;
  const userAssistance = state.assistance.filter((request) => request.source === "user").length;
  const userRides = state.rides.filter((ride) => ride.source === "user").length;
  const hasLocalChanges = userReports + userAssistance + userRides > 0 || state.audit.length > 40;

  const toggleMotion = (value: boolean) => {
    setReduceMotion(value);
    addAudit({
      actor: state.profile.name,
      action: "prefs.motion_changed",
      target: value ? "reduced" : "full",
      note: "Decorative motion preference changed from the admin console.",
    });
  };

  const doReset = () => {
    resetDemo();
    setConfirmOpen(false);
    setResetDone(true);
    window.setTimeout(() => setResetDone(false), 6000);
  };

  const summaryBeforeReset = [
    { label: "Observations", value: state.reports.length },
    { label: "Assistance requests", value: state.assistance.length },
    { label: "Rides", value: state.rides.length },
    { label: "Saved items", value: state.savedItems.length },
    { label: "Notifications", value: state.notifications.length },
    { label: "Audit entries", value: state.audit.length },
    { label: "Team personas", value: state.team.length },
    { label: "Contacts", value: state.contacts.length },
  ];

  const notifyDemo = () => {
    addNotification({
      title: "Admin console test notification (simulated)",
      message: "This fictional notification was generated from Admin → Settings to rehearse the inbox. No real alert was sent.",
      kind: "system",
    });
    addAudit({
      actor: state.profile.name,
      action: "admin.test_notification",
      target: "Workspace inbox",
      note: "Generated a fictional test notification from admin settings.",
    });
  };

  return (
    <div>
      <PageHeader
        kicker="Admin console · Settings"
        title="Console settings"
        urdu="کنسول ترتیبات"
        description="Controls that affect the simulated admin workspace in this browser: motion preference, a clean demo reset, and shortcuts to every console area. No setting here touches a server or real account."
        icon="settings"
        actions={
          <>
            <Button href="/settings" size="sm" variant="secondary" icon="sliders">
              Workspace settings
            </Button>
            <Button href="/account" size="sm" variant="ghost" icon="users">
              Account &amp; role
            </Button>
          </>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="Every control on this page edits the browser-only sanitized demo state. Nothing is synced, and no real administrator or resident is affected."
      />

      {resetDone && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-leaf/25 bg-leaf-soft/70 px-3.5 py-2.5 text-[13px] font-medium text-leaf" role="status">
          <span className="flex items-start gap-2">
            <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" /> Demo data was reset to the seeded fictional workspace.
          </span>
          <button type="button" onClick={() => setResetDone(false)} aria-label="Dismiss message" className="opacity-70 hover:opacity-100">
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          {/* Session */}
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="safar-kicker mb-1">Console session</p>
                <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Signed-in persona</h2>
              </div>
              <SyntheticBadge label="Simulated" />
            </div>
            <div className="flex items-center gap-3.5 rounded-tile border border-line bg-paper/70 p-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald font-display text-lg font-semibold text-paper">
                {state.profile.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-ink">{state.profile.name}</p>
                <p className="truncate text-xs text-inkMuted">{state.profile.email}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge tone={state.profile.role === "admin" ? "rose" : state.profile.role === "officer" ? "emerald" : "sand"} dot>
                    {ROLE_LABELS[state.profile.role]}
                  </Badge>
                  <Badge tone="teal" icon="pin">
                    {universe.districts.find((district) => district.code === state.profile.city_code)?.label ?? state.profile.city_code}
                  </Badge>
                  <Badge tone={state.signedIn ? "leaf" : "sand"} dot>
                    {state.signedIn ? "Signed in" : "Signed out"}
                  </Badge>
                </div>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-tile border border-line bg-paper/60 px-3 py-2.5">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Workspace storage</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {hydrated ? (storageAvailable ? "localStorage writable" : "Memory only — storage blocked") : "Hydrating…"}
                </dd>
              </div>
              <div className="rounded-tile border border-line bg-paper/60 px-3 py-2.5">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Latest audit entry</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {state.audit[0] ? (
                    <span title={formatDateTime(state.audit[0].at)}>
                      {state.audit[0].action} · {timeAgo(state.audit[0].at)}
                    </span>
                  ) : (
                    "None yet"
                  )}
                </dd>
              </div>
            </dl>
            <p className="mt-3.5 text-[12px] leading-relaxed text-inkMuted">
              Need to message as a resident or officer? Switch the simulated role from{" "}
              <Link href="/account" className="font-semibold text-teal hover:underline">
                Account &amp; role
              </Link>{" "}
              or{" "}
              <Link href="/settings" className="font-semibold text-teal hover:underline">
                Settings
              </Link>
              . No password is ever requested.
            </p>
          </Card>

          {/* Motion + notification */}
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="safar-kicker mb-1">Accessibility &amp; rehearsal</p>
                <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Motion and test alerts</h2>
              </div>
              <Badge tone={state.prefs.reduceMotion ? "leaf" : "sand"} dot>
                {state.prefs.reduceMotion ? "Reduced motion" : "Full motion"}
              </Badge>
            </div>
            <div className="rounded-tile border border-line bg-paper/70 p-4">
              <Toggle
                checked={state.prefs.reduceMotion}
                onChange={toggleMotion}
                label="Reduce decorative motion"
                description="Pauses patrol marker glides, pulsing rings, reveals, count-ups, and route draw animations across the whole demo. Your device setting is always respected too."
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-tile border border-line bg-white/70 p-4">
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-ink">Send a fictional test notification</p>
                <p className="mt-0.5 text-xs leading-relaxed text-inkSoft">
                  Adds one synthetic notification to the inbox and one row to the audit log so you can rehearse alert handling.
                </p>
              </div>
              <Button size="sm" variant="secondary" icon="bell" onClick={notifyDemo}>
                Add test notification
              </Button>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-inkMuted">
              The patrol board animation stops whenever reduced motion is on — units are then drawn at fixed positions so the board remains
              readable.
            </p>
          </Card>
        </div>

        <div className="space-y-5">
          {/* Reset */}
          <Card className="overflow-hidden border-rose/25">
            <div className="border-b border-rose/20 bg-rose-soft/40 px-5 py-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="safar-kicker mb-1 text-rose-deep">Danger zone · Demo only</p>
                  <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Reset simulated workspace</h2>
                </div>
                <Badge tone={hasLocalChanges ? "rose" : "sand"} dot>
                  {hasLocalChanges ? "Local changes present" : "Seeded state"}
                </Badge>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-inkSoft">
                Clears this browser&apos;s localStorage entry and restores the seeded fictional workspace: default resident profile, seeded
                observations, assistance requests, saved items, ride session, notifications, audit trail, and patrol duty.
              </p>
            </div>
            <div className="px-5 py-4">
              <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {summaryBeforeReset.map((item) => (
                  <div key={item.label} className="rounded-tile border border-line bg-paper/70 px-3 py-2">
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">{item.label}</dt>
                    <dd className="mt-0.5 font-display text-xl font-semibold leading-none text-ink">{item.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <Button variant="danger" icon="refresh" onClick={() => setConfirmOpen(true)}>
                  Reset demo data…
                </Button>
                <span className="text-[11.5px] text-inkMuted">
                  Seeded team size: {seededTeam} fictional personas · Units on duty:{" "}
                  {universe.patrolUnits.filter((unit) => state.unitDuty[unit.id]).length}
                </span>
              </div>
            </div>
          </Card>

          {/* Shortcuts */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">All console areas</h2>
              <Badge tone="sand" icon="sliders">
                Admin
              </Badge>
            </div>
            <ul className="space-y-2">
              {CONSOLE_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group flex items-start gap-3 rounded-tile border border-line bg-paper/60 px-3.5 py-2.5 transition hover:-translate-y-0.5 hover:border-emerald/35 hover:bg-white hover:shadow-card"
                  >
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-soft text-emerald">
                      <Icon name={item.icon} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2 text-[13px] font-semibold text-ink">
                        {item.label}
                        <Icon name="arrowRight" className="h-4 w-4 text-inkMuted transition-transform group-hover:translate-x-0.5 group-hover:text-emerald" />
                      </span>
                      <span className="mt-0.5 block text-[11.5px] leading-snug text-inkMuted">{item.body}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <InlineNote tone="teal" icon="info" className="mt-4">
              Storage key: <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-[11px]">safesafar.demo.v1</code>. Clearing site data in
              your browser has the same effect as resetting the demo.
            </InlineNote>
          </Card>
        </div>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Reset the simulated workspace?"
        description="This clears browser localStorage for SafeSafar and reloads the seeded fictional demo state."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" icon="refresh" onClick={doReset}>
              Reset demo data
            </Button>
          </>
        }
      >
        <div className="rounded-tile border border-line bg-paper/70 p-4 text-[13px] leading-relaxed text-inkSoft">
          Everything you created in this browser — fictional observations, assistance requests, saved items, ride sessions, added team personas,
          and audit rows — will be replaced by the seeded demo data. Real-world services are never contacted, so nothing outside this browser is
          affected.
        </div>
      </Modal>
    </div>
  );
}
