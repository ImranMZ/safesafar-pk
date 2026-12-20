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
import { NOTIFICATION_KIND_LABELS } from "@/lib/catalog";
import { formatDateTime, timeAgo } from "@/lib/format";
import type { NotificationKind } from "@/lib/demo/types";

const KIND_ICON: Record<NotificationKind, IconName> = {
  report: "file",
  assistance: "heart",
  patrol: "shield",
  dataset: "database",
  safety: "phone",
  system: "settings",
};

const KIND_STYLE: Record<NotificationKind, string> = {
  report: "bg-emerald-soft text-emerald",
  assistance: "bg-marigold-soft text-marigold-deep",
  patrol: "bg-sky-soft text-sky",
  dataset: "bg-teal-soft text-teal",
  safety: "bg-rose-soft text-rose-deep",
  system: "bg-sand text-inkSoft",
};

const SAMPLE_NOTIFICATIONS: { title: string; message: string; kind: NotificationKind }[] = [
  {
    title: "Synthetic dataset refreshed (demo)",
    message: "A sample dataset notification was generated in your browser to show how alerts appear. No real update occurred.",
    kind: "dataset",
  },
  {
    title: "Moderation queue reminder (simulated)",
    message: "Fictional observations are waiting for a demo reviewer. Open the admin queue to practise approving or rejecting them.",
    kind: "report",
  },
  {
    title: "Patrol shift note (simulated)",
    message: "Synthetic patrol units can be started or paused from the patrol board. No officer or vehicle is real.",
    kind: "patrol",
  },
];

export default function NotificationsPage() {
  const { state, markNotificationRead, markAllNotificationsRead, addNotification } = useDemo();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [kindFilter, setKindFilter] = useState<NotificationKind | "ALL">("ALL");

  const sorted = useMemo(
    () => [...state.notifications].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [state.notifications],
  );
  const unreadCount = sorted.filter((item) => !item.read).length;

  const kindCounts = useMemo(() => {
    const base: Record<string, number> = {};
    for (const item of sorted) base[item.kind] = (base[item.kind] ?? 0) + 1;
    return base;
  }, [sorted]);

  const filtered = sorted
    .filter((item) => (filter === "unread" ? !item.read : true))
    .filter((item) => (kindFilter === "ALL" ? true : item.kind === kindFilter));

  const generateSample = () => {
    const next = SAMPLE_NOTIFICATIONS[Math.floor(Math.random() * SAMPLE_NOTIFICATIONS.length)];
    addNotification(next);
  };

  return (
    <div>
      <PageHeader
        kicker="Notifications · Simulated inbox"
        title="Notifications"
        urdu="اطلاعات"
        description="Seeded synthetic notifications plus updates generated as you use the demo workspace. Everything is stored in this browser only — no emails, SMS, or push notifications are ever sent."
        icon="bell"
        actions={
          <>
            <Button size="sm" variant="secondary" icon="sparkles" onClick={generateSample}>Generate sample</Button>
            <Button size="sm" icon="check" onClick={markAllNotificationsRead} disabled={unreadCount === 0}>
              Mark all read
            </Button>
          </>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="Every notification on this page is a fictional demo record. Generating a sample or marking items as read only changes localStorage in this browser."
      />

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Tabs<"all" | "unread">
            value={filter}
            onChange={setFilter}
            items={[
              { key: "all", label: "All", count: sorted.length },
              { key: "unread", label: "Unread", count: unreadCount, icon: "bell" },
            ]}
          />
          <div className="w-44">
            <label htmlFor="notif-kind" className="sr-only">Filter by type</label>
            <SelectInput
              id="notif-kind"
              value={kindFilter}
              onChange={(event) => setKindFilter(event.target.value as NotificationKind | "ALL")}
              className="py-2 text-xs"
            >
              <option value="ALL">All notification types</option>
              {(Object.keys(NOTIFICATION_KIND_LABELS) as NotificationKind[]).map((kind) => (
                <option key={kind} value={kind}>
                  {NOTIFICATION_KIND_LABELS[kind]} ({kindCounts[kind] ?? 0})
                </option>
              ))}
            </SelectInput>
          </div>
        </div>
        <Badge tone={unreadCount > 0 ? "rose" : "leaf"} dot>
          {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
        </Badge>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon="bell"
          title={filter === "unread" ? "No unread notifications" : "No notifications match this filter"}
          description="Try another notification type, switch to All, or generate a sample notification to see how alerts appear."
          action={
            filter === "unread" ? (
              <Button variant="secondary" onClick={() => setFilter("all")}>Show all notifications</Button>
            ) : (
              <Button variant="secondary" icon="sparkles" onClick={generateSample}>Generate sample</Button>
            )
          }
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((item) => (
            <li key={item.id}>
              <Card className={`p-4 transition sm:p-5 ${item.read ? "bg-white/60" : "border-emerald/25 bg-gradient-to-br from-emerald-soft/55 to-white/70"}`}>
                <div className="flex items-start gap-3.5">
                  <span className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl ${KIND_STYLE[item.kind]}`}>
                    <Icon name={KIND_ICON[item.kind]} className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className={`font-display text-lg font-semibold leading-snug tracking-[-0.01em] text-ink ${item.read ? "" : ""}`}>
                        {item.title}
                      </h2>
                      <Badge tone="sand">{NOTIFICATION_KIND_LABELS[item.kind]}</Badge>
                      {!item.read && <Badge tone="rose" dot>Unread</Badge>}
                      <SyntheticBadge label="Demo" />
                    </div>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-inkSoft">{item.message}</p>
                    <p className="mt-1.5 text-[11px] text-inkMuted" title={formatDateTime(item.created_at)}>
                      {timeAgo(item.created_at)} · {formatDateTime(item.created_at)} · {item.id}
                    </p>
                  </div>
                  {!item.read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(item.id)}
                      className="shrink-0 rounded-xl border border-line bg-white px-3 py-1.5 text-[11px] font-semibold text-inkSoft transition hover:border-emerald/40 hover:text-emerald"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <InlineNote tone="teal" icon="info" className="mt-6">
        <strong>Where do notifications come from?</strong> Submitting a fictional report, updating an assistance request,
        generating an SOS preview, or changing patrol duty adds a notification to this list. Seeded demo notifications come
        from the synthetic dataset. Read the{" "}
        <Link href="/data-methodology" className="font-semibold underline underline-offset-2">data &amp; methodology</Link>{" "}
        page or reset everything from <Link href="/settings" className="font-semibold underline underline-offset-2">Settings</Link>.
      </InlineNote>
    </div>
  );
}
