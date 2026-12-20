"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  InlineNote,
  PageHeader,
  StatCard,
  Tabs,
  SyntheticBadge,
  SyntheticNotice,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { REPORT_CATEGORY_LABELS, REPORT_STATUS_LABELS, REPORT_STATUS_TONE } from "@/lib/catalog";
import { formatDate, formatDateTime, timeAgo } from "@/lib/format";
import type { ReportStatus } from "@/lib/demo/types";

type FilterKey = "all" | ReportStatus;

const FILTER_ORDER: FilterKey[] = ["all", "pending", "under_review", "needs_information", "approved", "rejected"];

export default function MyReportsPage() {
  const { state } = useDemo();
  const [filter, setFilter] = useState<FilterKey>("all");

  const reports = useMemo(
    () => [...state.reports].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [state.reports],
  );

  const counts = useMemo(() => {
    const base: Record<FilterKey, number> = { all: reports.length, pending: 0, under_review: 0, needs_information: 0, approved: 0, rejected: 0 };
    for (const report of reports) base[report.status] += 1;
    return base;
  }, [reports]);

  const filtered = reports.filter((report) => filter === "all" || report.status === filter);
  const userCount = reports.filter((report) => report.source === "user").length;

  if (!state.signedIn) {
    return (
      <div>
        <PageHeader kicker="Community observations · Simulated" title="My reports" urdu="میری رپورٹیں" description="Track fictional observations through a browser-only moderation queue." icon="file" />
        <Card className="mx-auto max-w-xl p-8 text-center">
          <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-marigold-soft text-marigold-deep">
            <Icon name="lock" className="h-6 w-6" />
          </span>
          <h2 className="font-display text-2xl font-semibold text-ink">Sign in to the simulated workspace</h2>
          <p className="mt-2 text-sm leading-relaxed text-inkSoft">Reports live only in this browser. Start a simulated session to view the demo moderation queue.</p>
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
        kicker="Community observations · Simulated workspace"
        title="My reports"
        urdu="میری رپورٹیں"
        description="Every observation here is fictional and stored in your browser. Seeded examples keep the moderation queue realistic; anything you submit appears at the top as pending."
        icon="file"
        actions={
          <>
            <Button href="/admin/reports" size="sm" variant="secondary" icon="clipboard">Moderation queue</Button>
            <Button href="/report" size="sm" icon="plus">New observation</Button>
          </>
        }
      />
      <SyntheticNotice className="mb-5" />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total demo observations" value={reports.length} hint="Seeded fictional queue plus your submissions" icon="file" tone="emerald" />
        <StatCard label="Approved for demo map" value={counts.approved} hint="Visible on the Safety map reports layer" icon="check" tone="teal" delay={0.05} />
        <StatCard label="Waiting for simulated review" value={counts.pending + counts.under_review} hint="Open the admin queue to moderate" icon="clock" tone="marigold" delay={0.1} />
        <StatCard label="Submitted in this browser" value={userCount} hint="Removed when you reset the demo" icon="sparkles" tone="rose" delay={0.15} />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs<FilterKey>
          value={filter}
          onChange={setFilter}
          items={FILTER_ORDER.map((key) => ({
            key,
            label: key === "all" ? "All" : REPORT_STATUS_LABELS[key],
            count: counts[key],
          }))}
        />
      </div>

      {userCount === 0 && (
        <InlineNote tone="teal" icon="info" className="mb-5">
          You haven&apos;t submitted a fictional observation in this browser yet. Try the{" "}
          <Link href="/report" className="font-semibold underline underline-offset-2">simulated report flow</Link>, then approve it from the admin queue to see it appear on the safety map.
        </InlineNote>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon="file"
          title="Nothing in this filter"
          description="Try another status or submit a new fictional observation."
          action={<Button href="/report" icon="plus">Report an observation</Button>}
        />
      ) : (
        <ul className="space-y-3.5">
          {filtered.map((report) => {
            const stage = report.status === "pending" ? 1 : report.status === "under_review" || report.status === "needs_information" ? 2 : 3;
            return (
              <li key={report.id}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-soft text-emerald">
                        <Icon name="file" className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">{REPORT_CATEGORY_LABELS[report.category]}</h2>
                          <SyntheticBadge />
                          {report.sensitive && <Badge tone="rose" icon="shield">Sensitive demo</Badge>}
                          {report.source === "user" && <Badge tone="teal" dot>Your simulation</Badge>}
                        </div>
                        <p className="mt-0.5 text-xs text-inkMuted">
                          {report.id} · {report.zone}, {report.city_label} · submitted {timeAgo(report.created_at)} ({formatDateTime(report.created_at)})
                        </p>
                      </div>
                    </div>
                    <Badge tone={REPORT_STATUS_TONE[report.status]} dot>{REPORT_STATUS_LABELS[report.status]}</Badge>
                  </div>

                  <p className="mt-3.5 text-[13.5px] leading-relaxed text-inkSoft">{report.description}</p>

                  <div className="mt-3.5 flex flex-wrap items-center gap-2">
                    <span className="safar-chip">Author: {report.author_name}</span>
                    {report.occurred_at && <span className="safar-chip">Fictional date: {formatDate(report.occurred_at)}</span>}
                    <span className="safar-chip">Demo point: {report.latitude.toFixed(3)}, {report.longitude.toFixed(3)}</span>
                    {report.evidence && (
                      <span className="safar-chip" title="Only file metadata is stored — nothing was uploaded">
                        <Icon name="file" className="h-3.5 w-3.5" /> Simulated evidence metadata: {report.evidence.name}
                      </span>
                    )}
                  </div>

                  {/* Progress steps */}
                  <div className="mt-4 grid gap-2 rounded-tile border border-line/80 bg-paper/65 p-3.5 sm:grid-cols-3">
                    {[
                      { n: 1, label: "Submitted in browser" },
                      { n: 2, label: "Simulated moderation review" },
                      { n: 3, label: report.status === "approved" ? "Approved for demo map" : report.status === "rejected" ? "Not approved (demo)" : "Decision pending" },
                    ].map((item, index) => {
                      const reached = stage >= item.n;
                      const isLast = index === 2;
                      return (
                        <div key={item.n} className="flex items-center gap-2.5">
                          <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-bold ${
                            reached ? (isLast ? (report.status === "rejected" ? "bg-rose text-white" : "bg-leaf text-white") : "bg-emerald text-paper") : "bg-sand text-inkMuted"
                          }`}>
                            {reached ? <Icon name="check" className="h-3 w-3" /> : item.n}
                          </span>
                          <span className={`text-xs font-medium ${reached ? "text-ink" : "text-inkMuted"}`}>{item.label}</span>
                        </div>
                      );
                    })}
                  </div>

                  {report.review_note && (
                    <div className="mt-3 rounded-tile border border-line/80 bg-white/70 px-3.5 py-3 text-[13px] leading-relaxed text-inkSoft">
                      <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-inkMuted">
                        <Icon name="message" className="h-3.5 w-3.5" /> Simulated review note
                        {report.reviewed_by && <span>· {report.reviewed_by}{report.reviewed_at ? ` · ${formatDateTime(report.reviewed_at)}` : ""}</span>}
                      </p>
                      {report.review_note}
                    </div>
                  )}

                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {report.status === "approved" && (
                      <Button href="/safety-map" size="sm" variant="secondary" icon="map">Find on safety map</Button>
                    )}
                    {(report.status === "pending" || report.status === "under_review") && (
                      <Button href="/admin/reports" size="sm" variant="secondary" icon="clipboard">Open moderation queue</Button>
                    )}
                    {report.status === "needs_information" && (
                      <span className="text-xs leading-relaxed text-inkMuted">
                        In a real workflow a moderator would ask for more fictional detail here. This demo does not send messages.
                      </span>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <InlineNote tone="marigold" icon="info" className="mt-6">
        <strong>No real reports exist here.</strong> Seeded observations are derived from the synthetic Punjab dataset and
        written for interface testing. Your own submissions stay in <code className="rounded bg-white/60 px-1 py-0.5 text-[11px]">localStorage</code>{" "}
        until you reset the demo in <Link href="/settings" className="font-semibold underline underline-offset-2">Settings</Link>.
      </InlineNote>
    </div>
  );
}
