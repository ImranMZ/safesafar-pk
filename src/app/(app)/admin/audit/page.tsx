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
  StatCard,
  SyntheticNotice,
  Tabs,
  TextInput,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { formatDateTime, timeAgo } from "@/lib/format";
import type { AuditEntry } from "@/lib/demo/types";

type GroupKey = "all" | "reports" | "assistance" | "patrol" | "team" | "session" | "other";

const GROUPS: { key: GroupKey; label: string; icon: IconName; match: (action: string) => boolean }[] = [
  { key: "all", label: "All", icon: "file", match: () => true },
  {
    key: "reports",
    label: "Community",
    icon: "clipboard",
    match: (action) => action.startsWith("report.") || action.startsWith("moderation."),
  },
  {
    key: "assistance",
    label: "Assistance",
    icon: "heart",
    match: (action) => action.startsWith("assistance."),
  },
  {
    key: "patrol",
    label: "Patrol & duty",
    icon: "shield",
    match: (action) => action.startsWith("patrol.") || action.startsWith("officer."),
  },
  { key: "team", label: "Team", icon: "users", match: (action) => action.startsWith("team.") },
  {
    key: "session",
    label: "Session & rides",
    icon: "lock",
    match: (action) => action.startsWith("session.") || action.startsWith("ride.") || action.startsWith("profile."),
  },
];

function groupFor(action: string): string {
  const found = GROUPS.find((group) => group.key !== "all" && group.match(action));
  return found?.label ?? "Other";
}

function groupTone(action: string): "marigold" | "rose" | "emerald" | "teal" | "sand" | "sky" {
  if (action.startsWith("report.") || action.startsWith("moderation.")) return "marigold";
  if (action.startsWith("assistance.")) return "rose";
  if (action.startsWith("patrol.") || action.startsWith("officer.")) return "emerald";
  if (action.startsWith("team.")) return "teal";
  if (action.startsWith("session.")) return "sky";
  return "sand";
}

function groupIcon(action: string): IconName {
  if (action.startsWith("report.") || action.startsWith("moderation.")) return "clipboard";
  if (action.startsWith("assistance.")) return "heart";
  if (action.startsWith("patrol.") || action.startsWith("officer.")) return "shield";
  if (action.startsWith("team.")) return "users";
  if (action.startsWith("session.")) return "lock";
  if (action.startsWith("ride.")) return "route";
  return "file";
}

const PAGE_SIZE = 25;

export default function AdminAuditPage() {
  const { state, addAudit } = useDemo();

  const [group, setGroup] = useState<GroupKey>("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [notice, setNotice] = useState<string | null>(null);

  const counts = useMemo(() => {
    const base: Record<GroupKey, number> = {
      all: state.audit.length,
      reports: 0,
      assistance: 0,
      patrol: 0,
      team: 0,
      session: 0,
      other: 0,
    };
    for (const entry of state.audit) {
      if (GROUPS.find((g) => g.key === "reports")?.match(entry.action)) base.reports += 1;
      else if (GROUPS.find((g) => g.key === "assistance")?.match(entry.action)) base.assistance += 1;
      else if (GROUPS.find((g) => g.key === "patrol")?.match(entry.action)) base.patrol += 1;
      else if (GROUPS.find((g) => g.key === "team")?.match(entry.action)) base.team += 1;
      else if (GROUPS.find((g) => g.key === "session")?.match(entry.action)) base.session += 1;
      else base.other += 1;
    }
    return base;
  }, [state.audit]);

  const filtered = useMemo(() => {
    const active = GROUPS.find((item) => item.key === group);
    const needle = query.trim().toLowerCase();
    return state.audit.filter((entry) => {
      if (active && active.key !== "all" && !active.match(entry.action)) return false;
      if (!needle) return true;
      return (
        entry.actor.toLowerCase().includes(needle) ||
        entry.action.toLowerCase().includes(needle) ||
        entry.target.toLowerCase().includes(needle) ||
        entry.note.toLowerCase().includes(needle)
      );
    });
  }, [state.audit, group, query]);

  const visible = filtered.slice(0, limit);
  const actors = useMemo(() => Array.from(new Set(state.audit.map((entry) => entry.actor))), [state.audit]);

  const changeGroup = (next: GroupKey) => {
    setGroup(next);
    setLimit(PAGE_SIZE);
  };

  const copyLog = async () => {
    const payload = JSON.stringify(
      {
        note: "SafeSafar synthetic browser audit log — fictional demo actions only.",
        exported_at: new Date().toISOString(),
        entries: filtered,
      },
      null,
      2,
    );
    try {
      await navigator.clipboard.writeText(payload);
      setNotice(`Copied ${filtered.length} fictional audit ${filtered.length === 1 ? "entry" : "entries"} to the clipboard.`);
    } catch {
      setNotice("Clipboard access is unavailable in this browser. Nothing was copied.");
    }
  };

  const logDemoNote = () => {
    addAudit({
      actor: state.profile.name,
      action: "audit.demo_note",
      target: "Workspace",
      note: "Manually added fictional note to demonstrate the audit trail. Not a real event.",
    });
    setNotice("A synthetic demo audit entry was added to the top of the log.");
  };

  return (
    <div>
      <PageHeader
        kicker="Admin console · Audit log"
        title="Audit log"
        urdu="آڈٹ لاگ"
        description="Every simulated action in this browser workspace — moderation decisions, assistance progress, patrol duty changes, team edits, and sign-in events — is recorded here. Entries are stored in localStorage only and describe fictional rehearsal activity."
        icon="file"
        actions={
          <>
            <Button size="sm" variant="secondary" icon="copy" onClick={copyLog} disabled={filtered.length === 0}>
              Copy filtered JSON
            </Button>
            <Button size="sm" variant="ghost" icon="plus" onClick={logDemoNote}>
              Add demo note
            </Button>
          </>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="This audit trail is a demonstration of traceability. It is not a security log, is not tamper-evident, and contains only actions taken in this browser tab or device."
      />

      {notice && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-leaf/25 bg-leaf-soft/70 px-3.5 py-2.5 text-[13px] font-medium text-leaf" role="status">
          <span className="flex items-start gap-2">
            <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" /> {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss message" className="opacity-70 hover:opacity-100">
            <Icon name="x" className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total entries" value={counts.all} hint="Stored in this browser" icon="file" tone="emerald" />
        <StatCard label="Community & moderation" value={counts.reports} hint="Reports and review decisions" icon="clipboard" tone="marigold" delay={0.05} />
        <StatCard label="Assistance" value={counts.assistance} hint="Fictional request lifecycle" icon="heart" tone="rose" delay={0.1} />
        <StatCard label="Patrol, duty & pings" value={counts.patrol} hint="Officer and patrol board actions" icon="shield" tone="teal" delay={0.15} />
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-line/70 px-4 py-3.5 sm:px-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <Tabs<GroupKey>
              size="sm"
              value={group}
              onChange={changeGroup}
              items={GROUPS.map((item) => ({
                key: item.key,
                label: item.label,
                icon: item.icon,
                count: counts[item.key],
              }))}
            />
            <div className="relative w-full lg:w-72">
              <TextInput
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value.slice(0, 80));
                  setLimit(PAGE_SIZE);
                }}
                placeholder="Search actor, action, target…"
                aria-label="Search audit log"
                className="!pl-9"
              />
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-inkMuted" />
            </div>
          </div>
          <p className="mt-2.5 text-[11.5px] text-inkMuted">
            {filtered.length} {filtered.length === 1 ? "entry" : "entries"} match · recorded by {actors.length}{" "}
            {actors.length === 1 ? "actor" : "actors"} · newest first
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon="file"
              title={query.trim() ? "No matching audit entries" : "Nothing recorded in this group yet"}
              description={
                query.trim()
                  ? "Try a different actor, action key, or target. The search looks through every fictional entry in this browser."
                  : "Actions you take across the demo workspace — submitting an observation, changing duty, or updating assistance — appear here automatically."
              }
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  {query.trim() && (
                    <Button size="sm" variant="secondary" onClick={() => setQuery("")}>
                      Clear search
                    </Button>
                  )}
                  <Button size="sm" variant="secondary" onClick={() => changeGroup("all")}>
                    Show all entries
                  </Button>
                  <Button size="sm" href="/admin/reports" icon="clipboard">
                    Open moderation queue
                  </Button>
                </div>
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-line/60">
            {visible.map((entry) => (
              <AuditRow key={entry.id} entry={entry} />
            ))}
          </ul>
        )}

        {filtered.length > visible.length && (
          <div className="border-t border-line/70 bg-paper/50 px-4 py-3.5 text-center sm:px-5">
            <p className="mb-2.5 text-xs text-inkMuted">
              Showing {visible.length} of {filtered.length} matching entries
            </p>
            <Button size="sm" variant="secondary" icon="chevronDown" onClick={() => setLimit((prev) => prev + PAGE_SIZE)}>
              Load {Math.min(PAGE_SIZE, filtered.length - visible.length)} more
            </Button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-2.5 text-[11px] text-inkMuted sm:px-5">
          <span>Newest entries appear first · timestamps use your device time zone</span>
          <span className="flex items-center gap-3">
            <Link href="/settings" className="font-semibold text-teal hover:underline">
              Reset demo data
            </Link>
            <Link href="/admin" className="font-semibold text-teal hover:underline">
              Console overview →
            </Link>
          </span>
        </div>
      </Card>

      <InlineNote tone="teal" icon="info" className="mt-5">
        Audit entries are created automatically by workspace actions and never leave your browser. Resetting the demo from{" "}
        <Link href="/settings" className="font-semibold underline underline-offset-2">
          Settings
        </Link>{" "}
        restores the seeded set of fictional entries.
      </InlineNote>
    </div>
  );
}

function AuditRow({ entry }: { entry: AuditEntry }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3.5 transition hover:bg-sand/35 sm:px-5">
      <span
        className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
          groupTone(entry.action) === "marigold"
            ? "bg-marigold-soft text-marigold-deep"
            : groupTone(entry.action) === "rose"
              ? "bg-rose-soft text-rose-deep"
              : groupTone(entry.action) === "emerald"
                ? "bg-emerald-soft text-emerald"
                : groupTone(entry.action) === "teal"
                  ? "bg-teal-soft text-teal"
                  : groupTone(entry.action) === "sky"
                    ? "bg-sky-soft text-sky"
                    : "bg-sand text-inkSoft"
        }`}
      >
        <Icon name={groupIcon(entry.action)} className="h-[17px] w-[17px]" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[13px] font-semibold text-ink">{entry.actor}</span>
          <Badge tone={groupTone(entry.action)}>{groupFor(entry.action)}</Badge>
          <code className="rounded bg-sand px-1.5 py-0.5 font-mono text-[10.5px] text-inkSoft">{entry.action}</code>
          <span className="text-[11px] text-inkMuted">→ {entry.target}</span>
        </div>
        <p className="mt-1 text-[12.5px] leading-relaxed text-inkSoft">{entry.note}</p>
        <p className="mt-1 text-[10.5px] text-inkMuted">
          {entry.id} · {formatDateTime(entry.at)} · {timeAgo(entry.at)}
        </p>
      </div>
      <span className="hidden shrink-0 rounded-md bg-paper px-1.5 py-0.5 font-mono text-[10px] text-inkMuted sm:inline" title="Synthetic entry">
        demo
      </span>
    </li>
  );
}
