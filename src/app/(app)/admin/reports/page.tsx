"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MapView, type MapMarker } from "@/components/map/map-view";
import { Icon } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  InlineNote,
  PageHeader,
  StatCard,
  SyntheticBadge,
  SyntheticNotice,
  Tabs,
  TextArea,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import {
  REPORT_CATEGORY_LABELS,
  REPORT_STATUS_LABELS,
  REPORT_STATUS_TONE,
} from "@/lib/catalog";
import { formatDateTime, timeAgo } from "@/lib/format";
import type { ReportStatus, StoredReport } from "@/lib/demo/types";
import type { MapTone } from "@/components/map/types";

type FilterKey = "queue" | "under_review" | "needs_information" | "approved" | "rejected" | "all";

const CHECKLIST = [
  "The description reads as a clearly fictional demonstration observation.",
  "No real names, phone numbers, addresses, or other personal data are included.",
  "The category and location match the observation (synthetic demo area or general place).",
  "Any attached evidence is handled as metadata only — nothing was uploaded or stored.",
];

const STATUS_MARKER_TONE: Record<ReportStatus, MapTone> = {
  pending: "marigold",
  under_review: "sky",
  needs_information: "teal",
  approved: "leaf",
  rejected: "rose",
};

const STATUS_MARKER_GLYPH: Record<ReportStatus, string> = {
  pending: "P",
  under_review: "R",
  needs_information: "?",
  approved: "✓",
  rejected: "×",
};

function matchesFilter(report: StoredReport, filter: FilterKey): boolean {
  if (filter === "all") return true;
  if (filter === "queue") return report.status === "pending";
  return report.status === filter;
}

export default function AdminReportsPage() {
  const universe = useUniverse();
  const { state, moderateReport } = useDemo();

  const [filter, setFilter] = useState<FilterKey>("queue");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [decision, setDecision] = useState<{ id: string; status: ReportStatus } | null>(null);

  const counts = useMemo(() => {
    const base: Record<FilterKey, number> = {
      queue: 0,
      under_review: 0,
      needs_information: 0,
      approved: 0,
      rejected: 0,
      all: state.reports.length,
    };
    for (const report of state.reports) {
      if (report.status === "pending") base.queue += 1;
      else if (report.status === "under_review") base.under_review += 1;
      else if (report.status === "needs_information") base.needs_information += 1;
      else if (report.status === "approved") base.approved += 1;
      else if (report.status === "rejected") base.rejected += 1;
    }
    return base;
  }, [state.reports]);

  const filtered = useMemo(() => {
    const list = state.reports.filter((report) => matchesFilter(report, filter));
    return [...list].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [state.reports, filter]);

  const selected = filtered.find((report) => report.id === selectedId) ?? filtered[0] ?? null;
  const isOpen = selected
    ? selected.status === "pending" || selected.status === "under_review" || selected.status === "needs_information"
    : false;
  const checkedCount = CHECKLIST.filter((_, index) => checked[index]).length;
  const allChecked = checkedCount === CHECKLIST.length;

  const markers = useMemo<MapMarker[]>(() => {
    return filtered.slice(0, 120).map((report) => {
      const active = selected?.id === report.id;
      return {
        id: report.id,
        lat: report.latitude,
        lng: report.longitude,
        glyph: STATUS_MARKER_GLYPH[report.status],
        tone: STATUS_MARKER_TONE[report.status],
        pulse: active,
        zIndexOffset: active ? 800 : 0,
        popup: {
          title: `${REPORT_CATEGORY_LABELS[report.category]} · ${report.id}`,
          meta: `Fictional observation · ${REPORT_STATUS_LABELS[report.status]}`,
          body: (
            <>
              <div>{report.zone}, {report.city_label}</div>
              <div className="mt-1 text-xs text-inkMuted">{report.author_name} · {timeAgo(report.created_at)}</div>
            </>
          ),
          note: "Demo observation stored in this browser only. Not a real incident.",
        },
      };
    });
  }, [filtered, selected]);

  const selectReport = (id: string) => {
    setSelectedId(id);
    setChecked({});
    setNote("");
    setError(null);
  };

  const changeFilter = (next: FilterKey) => {
    setFilter(next);
    setSelectedId(null);
    setChecked({});
    setNote("");
    setError(null);
  };

  const submitDecision = (status: ReportStatus) => {
    if (!selected) return;
    const trimmed = note.trim();
    if ((status === "rejected" || status === "needs_information") && trimmed.length < 6) {
      setError(
        status === "rejected"
          ? "Add a short review note explaining why this fictional observation was not approved (at least 6 characters)."
          : "Add a short review note describing what fictional detail would be needed (at least 6 characters).",
      );
      return;
    }
    if (status === "approved" && !allChecked) {
      setError("Complete all four checklist items before approving this fictional observation for the demo map layer.");
      return;
    }
    setError(null);
    const currentId = selected.id;
    moderateReport(currentId, status, trimmed);
    setDecision({ id: currentId, status });

    // Move to the next open item in the current view when possible.
    const remaining = filtered.filter(
      (report) =>
        report.id !== currentId &&
        (report.status === "pending" || report.status === "under_review"),
    );
    setSelectedId(remaining[0]?.id ?? null);
    setChecked({});
    setNote("");
  };

  const selectedIndex = selected ? filtered.findIndex((report) => report.id === selected.id) : -1;

  return (
    <div>
      <PageHeader
        kicker="Admin console · Moderation queue"
        title="Moderation queue"
        urdu="نگرانی کی قطار"
        description="Review fictional community observations with a four-point checklist before they can appear on the demo safety map layer. Approvals and rejections are simulated browser-only decisions with no real-world effect."
        icon="clipboard"
        actions={
          <>
            <Button href="/report" size="sm" variant="secondary" icon="plus">
              Submit test observation
            </Button>
            <Button href="/admin" size="sm" variant="ghost" icon="sliders">
              Console overview
            </Button>
          </>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="Nothing in this queue is a real report. Moderation decisions are stored in localStorage, add a synthetic notification and audit row, and never contact any authority or person."
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Waiting for review" value={counts.queue} hint="Pending fictional observations" icon="clock" tone="marigold" />
        <StatCard label="Under review" value={counts.under_review} hint="Marked for a second look" icon="eye" tone="teal" delay={0.05} />
        <StatCard label="Approved (demo)" value={counts.approved} hint="Visible on the demo reports map layer" icon="check" tone="emerald" delay={0.1} />
        <StatCard label="Not approved" value={counts.rejected} hint="Kept in the workspace for reference" icon="x" tone="rose" delay={0.15} />
      </div>

      {decision && (
        <div
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-leaf/25 bg-leaf-soft/70 px-4 py-3 text-[13px] text-ink"
          role="status"
        >
          <span className="flex items-start gap-2">
            <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
            <span>
              <strong className="font-semibold">{decision.id}</strong> was marked{" "}
              <strong className="font-semibold">{REPORT_STATUS_LABELS[decision.status]}</strong> in the simulated workspace. A notification and
              audit entry were recorded.
            </span>
          </span>
          <Button size="sm" variant="secondary" onClick={() => changeFilter("all")}>
            View in all observations
          </Button>
        </div>
      )}

      <div className="mb-5">
        <Tabs<FilterKey>
          value={filter}
          onChange={changeFilter}
          items={[
            { key: "queue", label: "Queue", count: counts.queue, icon: "clock" },
            { key: "under_review", label: "Under review", count: counts.under_review },
            { key: "needs_information", label: "Needs info", count: counts.needs_information },
            { key: "approved", label: "Approved", count: counts.approved },
            { key: "rejected", label: "Not approved", count: counts.rejected },
            { key: "all", label: "All", count: counts.all },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            icon={filter === "queue" ? "check" : "clipboard"}
            title={filter === "queue" ? "Queue is clear" : "No observations in this state"}
            description={
              filter === "queue"
                ? "There are no pending fictional observations. Submit a test observation from the community flow to see it arrive here."
                : "Try another moderation state, or switch to All to see every fictional observation."
            }
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => changeFilter("all")}>
                  Show all observations
                </Button>
                <Button size="sm" icon="plus" href="/report">
                  Submit test observation
                </Button>
              </div>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          {/* Left: list + map */}
          <div className="space-y-5">
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between gap-2 border-b border-line/70 px-4 py-3">
                <h2 className="font-display text-base font-semibold text-ink">Observations in this view</h2>
                <span className="text-xs text-inkMuted">
                  {selectedIndex >= 0 ? `${selectedIndex + 1} of ${filtered.length}` : `${filtered.length} total`}
                </span>
              </div>
              <ul className="safe-scroll max-h-[460px] divide-y divide-line/60 overflow-y-auto">
                {filtered.map((report) => {
                  const active = selected?.id === report.id;
                  return (
                    <li key={report.id}>
                      <button
                        type="button"
                        onClick={() => selectReport(report.id)}
                        aria-pressed={active}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-sand/60 ${
                          active ? "bg-emerald-soft/55" : ""
                        }`}
                      >
                        <span
                          className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[11px] font-bold ${
                            report.status === "pending"
                              ? "bg-marigold-soft text-marigold-deep"
                              : report.status === "approved"
                                ? "bg-leaf-soft text-leaf"
                                : report.status === "rejected"
                                  ? "bg-rose-soft text-rose-deep"
                                  : report.status === "under_review"
                                    ? "bg-sky-soft text-sky"
                                    : "bg-teal-soft text-teal"
                          }`}
                        >
                          {STATUS_MARKER_GLYPH[report.status]}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[13px] font-semibold text-ink">{REPORT_CATEGORY_LABELS[report.category]}</span>
                            <Badge tone={REPORT_STATUS_TONE[report.status]} dot>
                              {REPORT_STATUS_LABELS[report.status]}
                            </Badge>
                            {report.source === "user" && <Badge tone="teal">You</Badge>}
                            {report.sensitive && <Badge tone="rose" icon="lock">Sensitive</Badge>}
                          </span>
                          <span className="mt-1 block line-clamp-2 text-xs leading-relaxed text-inkSoft">{report.description}</span>
                          <span className="mt-1 block text-[11px] text-inkMuted">
                            {report.id} · {report.zone}, {report.city_label} · {timeAgo(report.created_at)}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Card>

            <Card className="overflow-hidden">
              <div className="relative">
                <div className="h-[300px] w-full sm:h-[340px]">
                  <MapView
                    center={
                      selected
                        ? [selected.latitude, selected.longitude]
                        : [universe.districts[0].lat, universe.districts[0].lng]
                    }
                    zoom={selected ? 14 : 11}
                    viewKey={`moderation-${selected?.id ?? "none"}-${filter}`}
                    markers={markers}
                    className="h-full w-full"
                    onMarkerClick={(id) => {
                      if (filtered.some((report) => report.id === id)) selectReport(id);
                    }}
                  />
                </div>
                <div className="pointer-events-none absolute left-3 top-3 z-[600]">
                  <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-pill border border-line bg-paper/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-soft">
                    <Icon name="map" className="h-3.5 w-3.5 text-emerald" />
                    {markers.length} fictional observation pin{markers.length === 1 ? "" : "s"}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-2.5 text-[11px] text-inkMuted">
                <span>Map tiles © OpenStreetMap contributors &amp; CARTO · Pins are synthetic demo reports</span>
                <span className="flex flex-wrap items-center gap-2">
                  {(["pending", "under_review", "approved", "rejected"] as ReportStatus[]).map((status) => (
                    <span key={status} className="inline-flex items-center gap-1">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          status === "pending"
                            ? "bg-marigold"
                            : status === "under_review"
                              ? "bg-sky"
                              : status === "approved"
                                ? "bg-leaf"
                                : "bg-rose"
                        }`}
                      />
                      {REPORT_STATUS_LABELS[status]}
                    </span>
                  ))}
                </span>
              </div>
            </Card>
          </div>

          {/* Right: review panel */}
          <div className="xl:sticky xl:top-24 xl:self-start">
            {selected ? (
              <Card className="overflow-hidden">
                <div className="border-b border-line/70 bg-gradient-to-br from-paper via-white/70 to-emerald-soft/40 px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="safar-kicker mb-1">Reviewing fictional observation · {selected.id}</p>
                      <h2 className="font-display text-2xl font-semibold leading-tight tracking-[-0.02em] text-ink">
                        {REPORT_CATEGORY_LABELS[selected.category]}
                      </h2>
                      <p className="mt-1 text-xs text-inkMuted">
                        {selected.zone}, {selected.city_label} · {selected.latitude.toFixed(4)}, {selected.longitude.toFixed(4)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={REPORT_STATUS_TONE[selected.status]} dot>
                        {REPORT_STATUS_LABELS[selected.status]}
                      </Badge>
                      <SyntheticBadge label="Not real" />
                    </div>
                  </div>
                </div>

                <div className="space-y-5 px-5 py-5">
                  <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Reporter</dt>
                      <dd className="mt-0.5 break-words font-medium text-ink">{selected.author_name}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Submitted</dt>
                      <dd className="mt-0.5 font-medium text-ink">{formatDateTime(selected.created_at)}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Occurred (fictional)</dt>
                      <dd className="mt-0.5 font-medium text-ink">{selected.occurred_at ? formatDateTime(selected.occurred_at) : "Not stated"}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">District</dt>
                      <dd className="mt-0.5 font-medium text-ink">{selected.city_label}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Sensitive flag</dt>
                      <dd className="mt-0.5 font-medium text-ink">{selected.sensitive ? "Yes — handled with care" : "No"}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Source</dt>
                      <dd className="mt-0.5 font-medium text-ink">{selected.source === "user" ? "Submitted in this browser" : "Seeded demo record"}</dd>
                    </div>
                  </dl>

                  <div>
                    <p className="safar-label mb-1.5">Submitted description</p>
                    <blockquote className="rounded-tile border border-line bg-paper/75 p-4 text-[13.5px] leading-relaxed text-inkSoft">
                      {selected.description}
                    </blockquote>
                  </div>

                  <div className="rounded-tile border border-line bg-paper/60 px-3.5 py-3 text-[12.5px] leading-relaxed text-inkSoft">
                    <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-inkMuted">
                      <Icon name="file" className="h-3.5 w-3.5" /> Evidence metadata
                    </p>
                    {selected.evidence ? (
                      <p className="mt-1">
                        <span className="font-medium text-ink">{selected.evidence.name}</span> · {selected.evidence.type || "unknown type"} ·{" "}
                        {selected.evidence.size > 0 ? `${Math.max(1, Math.round(selected.evidence.size / 1024))} KB` : "0 KB"} — metadata only,
                        never uploaded or stored.
                      </p>
                    ) : (
                      <p className="mt-1">No evidence file was attached to this fictional observation.</p>
                    )}
                  </div>

                  {isOpen ? (
                    <>
                      <div className="rounded-tile border border-line bg-white/75 p-4">
                        <div className="mb-2.5 flex items-center justify-between gap-2">
                          <p className="safar-label mb-0">Moderation checklist</p>
                          <Badge tone={allChecked ? "leaf" : "sand"}>
                            {checkedCount} / {CHECKLIST.length} checked
                          </Badge>
                        </div>
                        <ul className="space-y-2">
                          {CHECKLIST.map((item, index) => {
                            const isChecked = Boolean(checked[index]);
                            return (
                              <li key={item}>
                                <label
                                  className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-[12.5px] leading-snug transition ${
                                    isChecked
                                      ? "border-leaf/25 bg-leaf-soft/55 text-ink"
                                      : "border-line bg-paper/50 text-inkSoft hover:border-emerald/30"
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => {
                                      setChecked((prev) => ({ ...prev, [index]: !prev[index] }));
                                      setError(null);
                                    }}
                                    className="mt-0.5 h-4 w-4 accent-emerald"
                                  />
                                  <span>{item}</span>
                                </label>
                              </li>
                            );
                          })}
                        </ul>
                        <p className="mt-2 text-[11px] leading-relaxed text-inkMuted">
                          All four checks are required before an observation can be approved for the demo map layer.
                        </p>
                      </div>

                      <Field
                        label="Review note (synthetic)"
                        htmlFor="moderation-note"
                        hint="Stored with the fictional observation and shown to the reporter in My reports. Required when requesting more information or not approving."
                      >
                        <TextArea
                          id="moderation-note"
                          value={note}
                          onChange={(event) => {
                            setNote(event.target.value.slice(0, 320));
                            if (error) setError(null);
                          }}
                          placeholder="e.g. Fictional observation checked — demo approval only, no real incident verified."
                          className="min-h-[88px]"
                        />
                      </Field>

                      {error && (
                        <p
                          className="flex items-start gap-2 rounded-xl border border-rose/25 bg-rose-soft/70 px-3.5 py-2.5 text-[13px] font-medium text-rose-deep"
                          role="alert"
                        >
                          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" /> {error}
                        </p>
                      )}

                      <div className="grid gap-2 sm:grid-cols-2">
                        <Button
                          variant="secondary"
                          icon="eye"
                          onClick={() => submitDecision("under_review")}
                          disabled={selected.status === "under_review"}
                        >
                          {selected.status === "under_review" ? "Already under review" : "Mark under review"}
                        </Button>
                        <Button variant="teal" icon="message" onClick={() => submitDecision("needs_information")}>
                          Request more information
                        </Button>
                        <Button variant="primary" icon="check" onClick={() => submitDecision("approved")} disabled={!allChecked}>
                          Approve for demo map
                        </Button>
                        <Button variant="danger" icon="x" onClick={() => submitDecision("rejected")}>
                          Not approved
                        </Button>
                      </div>
                      <p className="text-[11px] leading-relaxed text-inkMuted">
                        Decisions are final for this browser workspace but can be revisited any time in the All view. A notification is
                        added to your simulated inbox and an audit row is recorded.
                      </p>
                    </>
                  ) : (
                    <div className="rounded-tile border border-line bg-paper/70 p-4">
                      <p className="safar-kicker mb-1">Decision on record</p>
                      <p className="text-sm font-semibold text-ink">
                        Marked {REPORT_STATUS_LABELS[selected.status].toLowerCase()}
                        {selected.reviewed_by ? ` by ${selected.reviewed_by}` : ""}
                        {selected.reviewed_at ? ` on ${formatDateTime(selected.reviewed_at)}` : ""}
                      </p>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-inkSoft">
                        {selected.review_note ?? "No review note was recorded for this fictional observation."}
                      </p>
                      {selected.status === "approved" && (
                        <p className="mt-2 text-[12px] leading-relaxed text-inkMuted">
                          Because this observation is approved (demo), it now appears on the{" "}
                          <Link href="/safety-map" className="font-semibold text-teal underline underline-offset-2">
                            safety map
                          </Link>{" "}
                          under the Community reports layer, clearly labelled as a demo record.
                        </p>
                      )}
                      {selected.status === "rejected" && (
                        <p className="mt-2 text-[12px] leading-relaxed text-inkMuted">
                          Not-approved observations never appear on the public demo map layer. The reporter can see this decision and
                          note in{" "}
                          <Link href="/my-reports" className="font-semibold text-teal underline underline-offset-2">
                            My reports
                          </Link>
                          .
                        </p>
                      )}
                      {selected.status === "needs_information" && (
                        <p className="mt-2 text-[12px] leading-relaxed text-inkMuted">
                          In a real workflow this would pause until the reporter adds detail; here the observation stays in the workspace
                          for rehearsal.
                        </p>
                      )}
                    </div>
                  )}

                  <InlineNote tone="teal" icon="info">
                    Moderation is a synthetic rehearsal. SafeSafar cannot verify anything, and approved demo observations are fictional
                    map-layer examples — never real incidents.
                  </InlineNote>
                </div>
              </Card>
            ) : (
              <Card className="p-6">
                <EmptyState
                  icon="clipboard"
                  title="Select an observation"
                  description="Choose a fictional observation on the left to review its description, checklist, and moderation actions."
                />
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
