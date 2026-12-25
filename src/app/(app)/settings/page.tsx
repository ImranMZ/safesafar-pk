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
import { ROLE_LABELS } from "@/lib/catalog";
import { formatDateTime } from "@/lib/format";
import type { Role } from "@/lib/demo/types";

const ROLES: { key: Role; label: string; icon: IconName; body: string }[] = [
  { key: "resident", label: "Resident", icon: "home", body: "Plan journeys, report fictional observations, request assistance, and save places." },
  { key: "officer", label: "Officer", icon: "shield", body: "Everything a resident sees, plus the officer dashboard for simulated duty and assistance handling." },
  { key: "admin", label: "Admin", icon: "sliders", body: "The full demo console: moderation, patrol board, team, audit log, scoring gates, and health checks." },
];

export default function SettingsPage() {
  const { state, storageAvailable, hydrated, resetDemo, setReduceMotion, updateProfile, addAudit, addNotification } = useDemo();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const userReports = state.reports.filter((r) => r.source === "user").length;
  const userAssistance = state.assistance.filter((a) => a.source === "user").length;
  const userRides = state.rides.filter((r) => r.source === "user").length;
  const hasLocalChanges = userReports + userAssistance + userRides > 0 || state.audit.length > 40;

  const switchRole = (role: Role) => {
    if (role === state.profile.role) return;
    updateProfile({ role });
    addAudit({
      actor: state.profile.name,
      action: "role.switched",
      target: role,
      note: `Simulated role switched to ${ROLE_LABELS[role]} from Settings.`,
    });
    addNotification({
      title: `Role switched to ${ROLE_LABELS[role]} (simulated)`,
      message: "This only changes how the demo workspace behaves in your browser. No permissions were verified.",
      kind: "system",
    });
  };

  const doReset = () => {
    resetDemo();
    setConfirmOpen(false);
    setResetDone(true);
    window.setTimeout(() => setResetDone(false), 6000);
  };

  return (
    <div>
      <PageHeader
        kicker="Settings · Simulated workspace"
        title="Settings"
        urdu="ترتیبات"
        description="Control how the demo behaves in this browser: motion preferences, simulated role, and resetting the synthetic workspace to its seeded state."
        icon="settings"
        actions={<Button href="/account" size="sm" variant="secondary" icon="users">Account &amp; role</Button>}
      />
      <SyntheticNotice
        className="mb-5"
        text="Settings are stored in localStorage only. Changing role or resetting the demo does not touch any server, account, or external service."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Motion */}
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="safar-kicker mb-1">Motion &amp; accessibility</p>
              <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Reduce animation</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">
                SafeSafar respects your device&apos;s <code className="rounded bg-sand px-1 py-0.5 text-[11px]">prefers-reduced-motion</code> setting
                automatically. You can also pause decorative motion inside the demo with this switch.
              </p>
            </div>
            <Badge tone={state.prefs.reduceMotion ? "leaf" : "sand"} dot>
              {state.prefs.reduceMotion ? "Reduced" : "Full motion"}
            </Badge>
          </div>
          <div className="rounded-tile border border-line bg-paper/70 p-4">
            <Toggle
              checked={state.prefs.reduceMotion}
              onChange={(value) => {
                setReduceMotion(value);
                addAudit({
                  actor: state.profile.name,
                  action: "prefs.motion_changed",
                  target: value ? "reduced" : "full",
                  note: "Decorative motion preference changed in the simulated workspace.",
                });
              }}
              label="Reduce decorative motion in SafeSafar"
              description="Turns off reveal animations, count-up numbers, route draw animations, and pulsing map effects so content appears immediately."
            />
          </div>
          <div className="mt-4 grid gap-2 text-[13px] leading-relaxed text-inkSoft">
            {[
              "Page content, forms, and maps remain fully usable with motion reduced.",
              "The operating-system setting is always honoured even when this switch is off.",
              "Decorative motion never blocks a task or hides information.",
            ].map((line) => (
              <p key={line} className="flex items-start gap-2">
                <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-leaf" /> {line}
              </p>
            ))}
          </div>
        </Card>

        {/* Role */}
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="safar-kicker mb-1">Simulated role</p>
              <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Preview a workspace</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">
                Switch roles instantly to rehearse the resident, officer, or admin experience. No credentials are checked.
              </p>
            </div>
            <SyntheticBadge label="No real auth" />
          </div>
          <div className="space-y-2.5">
            {ROLES.map((role) => {
              const active = state.profile.role === role.key;
              return (
                <button
                  key={role.key}
                  type="button"
                  onClick={() => switchRole(role.key)}
                  aria-pressed={active}
                  className={`flex w-full items-start gap-3 rounded-tile border p-3.5 text-left transition ${
                    active ? "border-emerald bg-emerald-soft/65 shadow-soft" : "border-line bg-white/65 hover:border-emerald/30"
                  }`}
                >
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${active ? "bg-emerald text-paper" : "bg-sand text-inkSoft"}`}>
                    <Icon name={role.icon} className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                      {role.label}
                      {active && <Badge tone="emerald">Current</Badge>}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-inkSoft">{role.body}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-inkMuted">
            Signed in as <strong className="font-semibold text-inkSoft">{state.signedIn ? state.profile.name : "Guest"}</strong>
            {state.signedIn ? ` (${ROLE_LABELS[state.profile.role]})` : ""}. Edit your name, email, and city in{" "}
            <Link href="/account" className="font-semibold text-teal hover:underline">Account &amp; role</Link>.
          </p>
        </Card>

        {/* Storage & reset */}
        <Card className="p-5 sm:p-6 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="safar-kicker mb-1">Demo data</p>
              <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Reset the simulated workspace</h2>
              <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-inkSoft">
                Everything you create — observations, assistance requests, rides, contacts, saved items, notifications,
                team changes, and audit entries — lives under the localStorage key{" "}
                <code className="rounded bg-sand px-1 py-0.5 text-[11px]">safesafar.demo.v1</code>. Resetting restores the
                seeded fictional workspace exactly as it was on first load.
              </p>
            </div>
            <Badge tone={hydrated && storageAvailable ? "leaf" : "marigold"} dot>
              {!hydrated ? "Checking storage…" : storageAvailable ? "localStorage available" : "Storage unavailable — in-memory only"}
            </Badge>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Reports you submitted", value: userReports, hint: `${state.reports.length} total in workspace` },
              { label: "Assistance requests you created", value: userAssistance, hint: `${state.assistance.length} total in workspace` },
              { label: "Simulated rides started", value: userRides, hint: `${state.rides.length} total including seeded` },
              { label: "Audit entries", value: state.audit.length, hint: `Last activity ${state.audit[0] ? formatDateTime(state.audit[0].at) : "—"}` },
            ].map((stat) => (
              <div key={stat.label} className="rounded-tile border border-line bg-paper/70 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-inkMuted">{stat.label}</p>
                <p className="mt-1.5 font-display text-3xl font-semibold leading-none text-ink">{stat.value}</p>
                <p className="mt-1.5 text-[11px] text-inkMuted">{stat.hint}</p>
              </div>
            ))}
          </div>

          {!storageAvailable && hydrated && (
            <InlineNote tone="marigold" icon="alert" className="mt-4">
              This browser is blocking localStorage (for example in private mode). The demo still works in memory, but your
              changes will be lost when you reload the page.
            </InlineNote>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line/70 pt-4">
            <Button variant="danger" icon="refresh" onClick={() => setConfirmOpen(true)}>
              Reset demo workspace…
            </Button>
            <span className="text-xs text-inkMuted">
              {hasLocalChanges ? "Your browser has changes beyond the seeded state." : "Workspace is at or near the seeded state."}
            </span>
          </div>

          {resetDone && (
            <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-leaf/25 bg-leaf-soft/70 px-3.5 py-2.5 text-[13px] font-medium text-leaf" role="status">
              <Icon name="check" className="h-4 w-4 shrink-0" />
              Demo workspace reset. All seeded fictional records are restored and your local changes were cleared.
            </div>
          )}
        </Card>

        {/* Region & data */}
        <Card className="p-5 sm:p-6 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="safar-kicker mb-1">Coverage</p>
              <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Punjab-only synthetic parity</h2>
              <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-inkSoft">
                The demo universe covers 12 Punjab districts with 2,214 records across twelve datasets. Map tiles, live
                place search, and routing use real OpenStreetMap-based services; every safety record is fictional and
                reference places carry only names and approximate coordinates.
              </p>
            </div>
            <Button href="/data-methodology" size="sm" variant="secondary" icon="database">Data &amp; methodology</Button>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {["Lahore", "Faisalabad", "Rawalpindi", "Multan", "Gujranwala", "Sialkot", "Bahawalpur", "Sargodha", "Sheikhupura", "Rahim Yar Khan", "Dera Ghazi Khan", "Gujrat"].map((name) => (
              <span key={name} className="rounded-pill border border-line bg-paper px-2.5 py-1 text-[11px] font-semibold text-inkSoft">
                {name}
              </span>
            ))}
          </div>
          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-inkMuted">
            <Icon name="phone" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose" />
            SafeSafar is not an emergency service. In a real emergency in Pakistan call Rescue 1122, Police 15, or Edhi 115.
          </p>
        </Card>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Reset the demo workspace?"
        description="This clears localStorage for SafeSafar in this browser and restores the seeded fictional data."
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button variant="danger" icon="refresh" onClick={doReset}>Yes, reset demo</Button>
          </>
        }
      >
        <ul className="space-y-2.5 text-[13.5px] leading-relaxed text-inkSoft">
          {[
            "Your submitted fictional observations and moderation decisions are removed.",
            "Assistance requests, simulated rides, saved places, routes, and contacts you added are removed.",
            "Notifications, team changes, duty toggles, and audit entries you generated are removed.",
            "Profile edits and role switches return to the seeded Resident profile (Ayesha Khan, Lahore).",
            "Nothing outside this browser is touched — no server, account, or external service exists for the demo.",
          ].map((line) => (
            <li key={line} className="flex items-start gap-2.5">
              <Icon name="check" className="mt-1 h-3.5 w-3.5 shrink-0 text-marigold-deep" /> {line}
            </li>
          ))}
        </ul>
        <InlineNote tone="marigold" icon="info" className="mt-4">
          This action cannot be undone. You can always reload the seeded examples by resetting again.
        </InlineNote>
      </Modal>
    </div>
  );
}
