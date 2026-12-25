"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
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
  TextInput,
} from "@/components/ui";
import { useUniverse } from "@/lib/synthetic/provider";
import { EXHIBITION_GROUPS } from "@/lib/catalog";
import { formatDate } from "@/lib/format";
import type { ExhibitionGroup } from "@/lib/synthetic/types";

const PAGE_SIZE = 24;

export default function ExhibitionPage() {
  const universe = useUniverse();
  const [group, setGroup] = useState<ExhibitionGroup | "ALL">("ALL");
  const [scenarioId, setScenarioId] = useState<string | "ALL">("ALL");
  const [district, setDistrict] = useState<string>("ALL");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);

  const records = universe.exhibition;

  const scenarioOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const record of records) map.set(record.scenario_id, record.title);
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [records]);

  const recordById = useMemo(() => new Map(records.map((record) => [record.id, record])), [records]);

  const groupCounts = useMemo(() => {
    const base = {} as Record<ExhibitionGroup, number>;
    for (const item of EXHIBITION_GROUPS) base[item.key] = 0;
    for (const record of records) base[record.workflow_group] += 1;
    return base;
  }, [records]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return records.filter((record) => {
      if (group !== "ALL" && record.workflow_group !== group) return false;
      if (scenarioId !== "ALL" && record.scenario_id !== scenarioId) return false;
      if (district !== "ALL" && record.city_label !== district) return false;
      if (needle) {
        const hay = `${record.id} ${record.title} ${record.summary} ${record.record_type} ${record.status}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [records, group, scenarioId, district, query]);

  const visible = filtered.slice(0, limit);
  const selected = filtered.find((record) => record.id === selectedId) ?? records.find((record) => record.id === selectedId) ?? null;
  const selectedRelated = selected
    ? selected.related_ids.map((id) => recordById.get(id)).filter((record): record is NonNullable<typeof record> => Boolean(record))
    : [];

  const resetFilters = () => {
    setGroup("ALL");
    setScenarioId("ALL");
    setDistrict("ALL");
    setQuery("");
    setLimit(PAGE_SIZE);
  };

  const hasFilters = group !== "ALL" || scenarioId !== "ALL" || district !== "ALL" || query.trim().length > 0;

  return (
    <div>
      <PageHeader
        kicker="Exhibition · 12 scenarios × 12 workflow groups"
        title="Exhibition walkthrough"
        urdu="نمائش"
        description="A curated exhibition of 144 fictional workflow records: journey planning, ride safety, SOS previews, facilities, assistance, patrol, community, moderation, notifications, admin, corridors, and places. Follow the linked records to see how a feature story connects end to end."
        icon="layers"
        actions={
          <>
            <Button href="/demo" size="sm" variant="secondary" icon="building">City scenarios</Button>
            <Button href="/punjab-demo" size="sm" variant="secondary" icon="globe">Punjab scenarios</Button>
          </>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="Exhibition records are hand-crafted synthetic walkthroughs. No real person, vehicle, patrol, facility, request, or event is represented, and workflow statuses are fixed demonstration labels."
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Exhibition records" value={records.length} hint="Twelve workflow groups, twelve scenario threads" icon="layers" tone="emerald" />
        <StatCard label="Journey threads" value={scenarioOptions.length} hint="Each thread links twelve fictional records" icon="flag" tone="teal" delay={0.05} />
        <StatCard label="Filtered records" value={filtered.length} hint={hasFilters ? "Matching the current filters" : "All exhibition records"} icon="eye" tone="marigold" delay={0.1} />
        <StatCard label="Linked records on selection" value={selectedRelated.length} hint={selected ? `Related to ${selected.id}` : "Select a record to inspect links"} icon="activity" tone="rose" delay={0.15} />
      </div>

      <div className="mb-5">
        <p className="safar-label">Workflow group</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Workflow group">
          <button
            type="button"
            onClick={() => {
              setGroup("ALL");
              setLimit(PAGE_SIZE);
            }}
            aria-pressed={group === "ALL"}
            className={`inline-flex items-center gap-1.5 rounded-pill border px-3 py-1.5 text-xs font-semibold transition ${
              group === "ALL" ? "border-emerald bg-emerald text-paper" : "border-line bg-white/70 text-inkSoft hover:border-emerald/40 hover:text-emerald"
            }`}
          >
            All groups <span className="rounded-pill bg-black/10 px-1.5 text-[10px] font-bold">{records.length}</span>
          </button>
          {EXHIBITION_GROUPS.map((item) => {
            const active = group === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setGroup(active ? "ALL" : item.key);
                  setLimit(PAGE_SIZE);
                }}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-pill border px-3 py-1.5 text-xs font-semibold transition ${
                  active ? "border-emerald bg-emerald text-paper" : "border-line bg-white/70 text-inkSoft hover:border-emerald/40 hover:text-emerald"
                }`}
              >
                <span className={`grid h-4 w-4 place-items-center rounded-full text-[9px] font-bold ${active ? "bg-marigold text-ink" : "bg-sand text-inkSoft"}`}>
                  {item.glyph}
                </span>
                {item.label}
                <span className={`rounded-pill px-1.5 text-[10px] font-bold ${active ? "bg-white/15 text-paper" : "bg-sand text-inkSoft"}`}>
                  {groupCounts[item.key]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="space-y-4">
          <Card className="p-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Scenario thread" htmlFor="exh-scenario">
                <SelectInput
                  id="exh-scenario"
                  value={scenarioId}
                  onChange={(event) => {
                    setScenarioId(event.target.value);
                    setLimit(PAGE_SIZE);
                  }}
                  className="py-2 text-xs"
                >
                  <option value="ALL">All ten threads</option>
                  {scenarioOptions.map(([id, title]) => (
                    <option key={id} value={id}>
                      {id} · {title}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="City" htmlFor="exh-district">
                <SelectInput
                  id="exh-district"
                  value={district}
                  onChange={(event) => {
                    setDistrict(event.target.value);
                    setLimit(PAGE_SIZE);
                  }}
                  className="py-2 text-xs"
                >
                  <option value="ALL">All cities</option>
                  {universe.districts.map((d) => (
                    <option key={d.code} value={d.label}>{d.label}</option>
                  ))}
                </SelectInput>
              </Field>
              <Field label="Search" htmlFor="exh-query">
                <TextInput
                  id="exh-query"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setLimit(PAGE_SIZE);
                  }}
                  placeholder="Title, summary, status…"
                  className="py-2 text-xs"
                />
              </Field>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
              <span className="text-xs text-inkMuted">
                Showing <strong className="text-ink">{visible.length}</strong> of{" "}
                <strong className="text-ink">{filtered.length}</strong> matching record{filtered.length === 1 ? "" : "s"}
              </span>
              {hasFilters && (
                <button type="button" onClick={resetFilters} className="text-xs font-semibold text-teal hover:underline">
                  Reset all filters
                </button>
              )}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
              <h2 className="font-display text-base font-semibold text-ink">Exhibition records</h2>
              <SyntheticBadge label="Exhibition only" />
            </div>
            {visible.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon="search"
                  title="No exhibition records match"
                  description="Try a different workflow group or scenario thread, or clear the search."
                  action={<Button size="sm" variant="secondary" onClick={resetFilters}>Reset filters</Button>}
                />
              </div>
            ) : (
              <>
                <ul className="max-h-[560px] divide-y divide-line/60 overflow-y-auto">
                  {visible.map((record) => {
                    const active = selected?.id === record.id;
                    const groupMeta = EXHIBITION_GROUPS.find((item) => item.key === record.workflow_group);
                    return (
                      <li key={record.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(record.id)}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-sand/60 ${active ? "bg-emerald-soft/65" : ""}`}
                          aria-pressed={active}
                        >
                          <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[11px] font-bold ${active ? "bg-emerald text-paper" : "bg-sand text-inkSoft"}`}>
                            {groupMeta?.glyph ?? "•"}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[13px] font-semibold leading-snug text-ink">{record.title}</span>
                            </span>
                            <span className="mt-0.5 block text-[11px] text-inkMuted">
                              {record.id} · {record.scenario_id} · {groupMeta?.label ?? record.workflow_group} · {record.city_label}
                            </span>
                            <span className="mt-0.5 block truncate text-[11px] text-inkSoft">{record.summary}</span>
                          </span>
                          <span className="shrink-0 rounded-pill bg-sand px-2 py-0.5 text-[10px] font-semibold text-inkSoft">
                            {record.status.replace(/_/g, " ")}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {filtered.length > visible.length && (
                  <div className="border-t border-line/70 p-3">
                    <Button size="sm" variant="soft" fullWidth onClick={() => setLimit((n) => n + PAGE_SIZE)}>
                      Show {Math.min(PAGE_SIZE, filtered.length - visible.length)} more records
                    </Button>
                  </div>
                )}
              </>
            )}
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {selected ? (
            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="safar-kicker mb-1">{EXHIBITION_GROUPS.find((g) => g.key === selected.workflow_group)?.label} · {selected.scenario_id}</p>
                  <h2 className="font-display text-2xl font-semibold leading-tight tracking-[-0.02em] text-ink">{selected.title}</h2>
                  <p className="mt-1 text-xs text-inkMuted">
                    {selected.id} · {recordTypeLabel(selected.record_type)} · {selected.fictional_zone}, {selected.city_label} ·{" "}
                    {formatDate(selected.occurred_at)}
                  </p>
                </div>
                <Badge tone={statusTone(selected.status)} dot>{selected.status.replace(/_/g, " ")}</Badge>
              </div>

              <p className="mt-4 text-[14px] leading-relaxed text-inkSoft">{selected.summary}</p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-tile border border-line bg-paper/70 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Workflow group</p>
                  <p className="mt-1 text-sm font-semibold text-ink">
                    {EXHIBITION_GROUPS.find((g) => g.key === selected.workflow_group)?.label}
                  </p>
                  <p className="text-[11px] text-inkMuted">Feature: {selected.feature.replace(/_/g, " ")}</p>
                </div>
                <div className="rounded-tile border border-line bg-paper/70 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Synthetic payload</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {Object.entries(selected.payload).slice(0, 5).map(([key, value]) => (
                      <span key={key} className="safar-chip">
                        {key.replace(/_/g, " ")}: {formatPayloadValue(value)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <p className="safar-label mb-2">Linked records in this thread</p>
                {selectedRelated.length === 0 ? (
                  <p className="rounded-tile border border-dashed border-line bg-paper/60 p-3.5 text-xs text-inkSoft">
                    This record has no linked exhibition entries.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {selectedRelated.map((related) => (
                      <li key={related.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(related.id);
                            setGroup(related.workflow_group);
                            setScenarioId("ALL");
                            setDistrict("ALL");
                          }}
                          className="flex w-full items-center gap-3 rounded-tile border border-line bg-white/70 p-3 text-left transition hover:border-emerald/35 hover:bg-white"
                        >
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-soft text-[11px] font-bold text-emerald">
                            {EXHIBITION_GROUPS.find((g) => g.key === related.workflow_group)?.glyph ?? "→"}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold text-ink">{related.title}</span>
                            <span className="block text-[11px] text-inkMuted">
                              {related.id} · {EXHIBITION_GROUPS.find((g) => g.key === related.workflow_group)?.label} · {related.city_label}
                            </span>
                          </span>
                          <Icon name="arrowRight" className="h-4 w-4 shrink-0 text-inkMuted" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-5 rounded-tile border border-teal/20 bg-teal-soft/50 p-3.5 text-[12.5px] leading-relaxed text-inkSoft">
                <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal">
                  <Icon name="info" className="h-3.5 w-3.5" /> Dataset disclaimer
                </p>
                {selected.disclaimer}
                <span className="mt-1 block text-[11px] text-inkMuted">
                  Dataset version {selected.dataset_version} · publication status: {selected.publication_status}
                </span>
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-line/70 pt-4">
                <Button size="sm" variant="secondary" icon="layers" href="/safety-map">Open safety map</Button>
                <Button size="sm" variant="ghost" icon="book" href="/data-methodology" iconRight="arrowRight">Methodology</Button>
              </div>
            </Card>
          ) : (
            <Card className="p-6">
              <EmptyState
                icon="layers"
                title="Select an exhibition record"
                description="Pick any record on the left to see its summary, synthetic payload, and the linked records in the same scenario thread."
              />
              <div className="mt-4">
                <InlineNote tone="teal" icon="info">
                  Exhibits are organised as ten threads (SCN-01 to SCN-10). Each thread walks through ten workflow groups so
                  you can follow a fictional journey from planning to admin review.{" "}
                  <Link href="/data-methodology" className="font-semibold underline underline-offset-2">Read how the data is generated</Link>.
                </InlineNote>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function recordTypeLabel(value: string): string {
  return value.replace(/_/g, " ");
}

function formatPayloadValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (typeof value === "object") return Array.isArray(value) ? `[${value.length} items]` : "{…}";
  return String(value);
}

function statusTone(status: string): "leaf" | "marigold" | "sky" | "rose" | "teal" | "sand" | "emerald" {
  const value = status.toLowerCase();
  if (value.includes("resolved") || value.includes("approved") || value.includes("arrived") || value.includes("complete") || value.includes("sent") || value.includes("published")) return "leaf";
  if (value.includes("pending") || value.includes("review") || value.includes("progress") || value.includes("active") || value.includes("assigned") || value.includes("open")) return "marigold";
  if (value.includes("reject") || value.includes("cancel") || value.includes("overdue") || value.includes("fail")) return "rose";
  if (value.includes("draft") || value.includes("standby")) return "sky";
  return "teal";
}
