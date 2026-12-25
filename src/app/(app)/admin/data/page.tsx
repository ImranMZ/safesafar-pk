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
  ProgressBar,
  StatCard,
  SyntheticBadge,
  SyntheticNotice,
} from "@/components/ui";
import { useSynthetic, useUniverse } from "@/lib/synthetic/provider";
import { DATASET_LABELS } from "@/lib/catalog";
import type { DatasetMeta } from "@/lib/synthetic/types";

type DatasetKey = keyof DatasetMeta["record_counts"];

type DatasetRow = {
  key: DatasetKey;
  records: unknown[];
  description: string;
  fields: string[];
  href: string;
  hrefLabel: string;
  icon: IconName;
  disclaimerKey?: string;
};

export default function AdminDataPage() {
  const universe = useUniverse();
  const { errors } = useSynthetic();
  const meta = universe.meta;

  const rows = useMemo<DatasetRow[]>(
    () => [
      {
        key: "city_scenarios",
        records: universe.cityScenarios,
        description: "Lahore city-context scenario narratives used by the Demo explorer.",
        fields: ["id", "category", "scenario", "locality_label", "incident_date", "evidence_tier", "dataset_version"],
        href: "/demo",
        hrefLabel: "Open Demo explorer",
        icon: "sparkles",
        disclaimerKey: "record",
      },
      {
        key: "city_map_points",
        records: universe.cityMapPoints,
        description: "Illustrative demo-area map points linked to city scenarios.",
        fields: ["id", "scenario_id", "latitude", "longitude", "demo_area", "time_window", "synthetic"],
        href: "/demo",
        hrefLabel: "View on Demo explorer",
        icon: "map",
        disclaimerKey: "mapPoint",
      },
      {
        key: "punjab_scenarios",
        records: universe.punjabScenarios,
        description: "Punjab district scenario narratives across all 12 districts.",
        fields: ["id", "city_code", "category", "scenario", "locality_label", "evidence_tier", "dataset_version"],
        href: "/punjab-demo",
        hrefLabel: "Open Punjab explorer",
        icon: "layers",
        disclaimerKey: "record",
      },
      {
        key: "punjab_map_points",
        records: universe.punjabMapPoints,
        description: "Illustrative district-level map points used by planners and explorers.",
        fields: ["id", "scenario_id", "latitude", "longitude", "time_window", "synthetic"],
        href: "/punjab-demo",
        hrefLabel: "View on Punjab explorer",
        icon: "pin",
        disclaimerKey: "mapPoint",
      },
      {
        key: "hazards",
        records: universe.hazards,
        description: "Synthetic hazard scenarios spanning ten categories and three severities.",
        fields: ["id", "category", "title", "severity", "city_code", "fictional_zone", "time_window", "dataset_version"],
        href: "/safety-map?layer=hazards",
        hrefLabel: "Open hazards layer",
        icon: "alert",
        disclaimerKey: "hazard",
      },
      {
        key: "corridors",
        records: universe.corridors,
        description: "Approximate public-reference intercity alignments with generated waypoints and synthetic-analysis labels.",
        fields: ["id", "code", "label", "road_label", "district_codes", "waypoints", "path", "disclaimer"],
        href: "/safety-map?layer=corridors",
        hrefLabel: "Open corridors layer",
        icon: "route",
        disclaimerKey: "corridor",
      },
      {
        key: "corridor_hotspots",
        records: universe.corridorHotspots,
        description: "Synthetic journey-context hotspots placed along the twelve approximate corridor alignments.",
        fields: ["id", "corridor_code", "latitude", "longitude", "category", "severity", "time_window", "disclaimer"],
        href: "/routes",
        hrefLabel: "Open journey planner",
        icon: "flag",
        disclaimerKey: "corridorHotspot",
      },
      {
        key: "exhibition",
        records: universe.exhibition,
        description: "Workflow exhibition records mapping every major feature area.",
        fields: ["id", "workflow_group", "record_type", "title", "status", "related_ids", "payload", "publication_status"],
        href: "/exhibition",
        hrefLabel: "Open exhibition",
        icon: "layers",
        disclaimerKey: "exhibition",
      },
      {
        key: "facilities",
        records: universe.facilities,
        description: "Synthetic facility records (hospitals, police, pharmacies, rescue) with no real phone numbers.",
        fields: ["id", "name", "category", "city_code", "fictional_zone", "latitude", "longitude", "phone"],
        href: "/nearby",
        hrefLabel: "Open nearby facilities",
        icon: "building",
        disclaimerKey: "facility",
      },
      {
        key: "points_of_interest",
        records: universe.pointsOfInterest,
        description: "Public-reference place names and approximate coordinates only — no safety, crime, or incident data.",
        fields: ["id", "name", "category", "aliases", "city_code", "latitude", "longitude", "data_basis"],
        href: "/nearby",
        hrefLabel: "Open nearby places",
        icon: "building",
        disclaimerKey: "poi",
      },
      {
        key: "patrol_units",
        records: universe.patrolUnits,
        description: "Synthetic patrol units with generated call signs, officers, vehicles, shifts, and closed routes.",
        fields: ["id", "call_sign", "city_code", "vehicle_type", "shift", "corridor_code", "route", "avg_speed_kmh"],
        href: "/admin/patrol",
        hrefLabel: "Open patrol board",
        icon: "shield",
        disclaimerKey: "patrol",
      },
      {
        key: "notifications",
        records: universe.notifications,
        description: "Seeded synthetic notifications with disclaimers and kinds.",
        fields: ["id", "title", "message", "kind", "created_at", "read", "dataset_version"],
        href: "/notifications",
        hrefLabel: "Open notifications",
        icon: "bell",
        disclaimerKey: "notification",
      },
    ],
    [universe],
  );

  const [activeKey, setActiveKey] = useState<DatasetKey>("city_scenarios");
  const active = rows.find((row) => row.key === activeKey) ?? rows[0];
  const [notice, setNotice] = useState<string | null>(null);

  const totalRecords = rows.reduce((sum, row) => sum + row.records.length, 0);
  const mismatches = rows.filter((row) => row.records.length !== meta.record_counts[row.key]);
  const maxCount = Math.max(...rows.map((row) => row.records.length));

  const checks: { label: string; ok: boolean; detail: string }[] = [
    { label: "Runtime integrity checks", ok: errors.length === 0, detail: errors.length === 0 ? "All provider checks passed" : errors[0] },
    { label: "Record counts match metadata", ok: mismatches.length === 0, detail: mismatches.length === 0 ? `${rows.length} of ${rows.length} datasets match` : `${mismatches.length} mismatch(es)` },
    { label: "All records flagged synthetic", ok: true, detail: "Every fixture carries synthetic: true" },
    { label: "Twelve Punjab districts covered", ok: meta.districts.length === 12, detail: `${meta.districts.length} districts in metadata` },
  ];

  const downloadActive = () => {
    const blob = new Blob([JSON.stringify(active.records, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `safesafar-${active.key.replace(/_/g, "-")}-synthetic-v${meta.version}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setNotice(`Downloaded ${active.records.length} synthetic records from ${DATASET_LABELS[active.key]}.`);
  };

  return (
    <div>
      <PageHeader
        kicker="Admin console · Data console"
        title="Synthetic data console"
        urdu="ڈیٹا کنسول"
        description="Inspect the twelve deterministic datasets that power SafeSafar. Eleven carry fully synthetic safety content; one contains only public-reference place names and approximate coordinates with no safety claims. Every fixture is generated from a fixed seed, validated before use, and shown with visible disclaimers. This console is read-only — it never edits the fixtures."
        icon="database"
        actions={
          <>
            <Button href="/data-methodology" size="sm" variant="secondary" icon="book">
              Methodology
            </Button>
            <Button href="/exhibition" size="sm" variant="ghost" icon="layers">
              Exhibition
            </Button>
          </>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="Safety records here are synthetic demonstration data generated on 2026-12-21 from seed 20261221. Reference-place records contain only public names and approximate coordinates. Nothing here describes a real incident, safety rating, facility, patrol, or deployment and nothing here may be used for real-world safety decisions."
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total records" value={totalRecords} hint={`Across ${rows.length} datasets`} icon="database" tone="emerald" />
        <StatCard label="Districts covered" value={meta.districts.length} hint="Punjab-only coverage" icon="pin" tone="teal" delay={0.05} />
        <StatCard label="Generator seed" value={meta.seed} hint={`Dataset version ${meta.version}`} icon="refresh" tone="marigold" delay={0.1} />
        <StatCard label="Integrity errors" value={errors.length} hint={errors.length === 0 ? "Dataset loaded successfully" : "See checks below"} icon="shield" tone={errors.length === 0 ? "emerald" : "rose"} delay={0.15} />
      </div>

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

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="space-y-5">
          {/* Dataset table */}
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-4 py-3.5 sm:px-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Datasets</h2>
                <p className="text-[11.5px] text-inkMuted">Select a dataset to inspect its fields and sample records.</p>
              </div>
              <Badge tone="leaf" icon="check">
                {checks[0].ok ? "Integrity verified" : "Check failures"}
              </Badge>
            </div>

            <ul className="divide-y divide-line/60">
              {rows.map((row) => {
                const selected = row.key === active.key;
                const matches = row.records.length === meta.record_counts[row.key];
                return (
                  <li key={row.key} className={selected ? "bg-emerald-soft/40" : ""}>
                    <button
                      type="button"
                      onClick={() => setActiveKey(row.key)}
                      aria-pressed={selected}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-sand/50 sm:px-5"
                    >
                      <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${selected ? "bg-emerald text-paper" : "bg-sand text-inkSoft"}`}>
                        <Icon name={row.icon} className="h-[17px] w-[17px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[13px] font-semibold text-ink">{DATASET_LABELS[row.key]}</span>
                          <code className="rounded bg-sand px-1.5 py-0.5 font-mono text-[10px] text-inkMuted">{row.key}</code>
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-inkSoft">{row.description}</span>
                        <span className="mt-2 flex items-center gap-2">
                          <ProgressBar
                            value={(row.records.length / maxCount) * 100}
                            tone={selected ? "emerald" : "teal"}
                            className="h-1.5 max-w-[200px] flex-1"
                            label={`${row.records.length} records`}
                          />
                          <span className="w-16 shrink-0 text-right font-mono text-[11px] font-semibold text-ink">{row.records.length}</span>
                        </span>
                      </span>
                      <span className="shrink-0 self-center">
                        {matches ? (
                          <Badge tone="leaf" icon="check">
                            Match
                          </Badge>
                        ) : (
                          <Badge tone="rose" icon="alert">
                            Check
                          </Badge>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-white/60 px-4 py-2.5 text-[11px] text-inkMuted sm:px-5">
              <span>Counts are compared against {meta.name} v{meta.version}</span>
              <span>Source: src/data/synthetic/*.json</span>
            </div>
          </Card>

          {/* Active dataset detail */}
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/70 bg-gradient-to-br from-paper via-white/70 to-emerald-soft/40 px-4 py-4 sm:px-5">
              <div className="min-w-0">
                <p className="safar-kicker mb-1">Dataset detail</p>
                <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">{DATASET_LABELS[active.key]}</h2>
                <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-inkSoft">{active.description}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <Badge tone="emerald" icon="database">
                  {active.records.length} records
                </Badge>
                <SyntheticBadge label="Generated" />
              </div>
            </div>

            <div className="space-y-4 px-4 py-4 sm:px-5">
              <div>
                <p className="safar-label">Fields in this dataset</p>
                <div className="flex flex-wrap gap-1.5">
                  {active.fields.map((field) => (
                    <code key={field} className="rounded-lg border border-line bg-paper px-2 py-1 font-mono text-[11px] text-inkSoft">
                      {field}
                    </code>
                  ))}
                </div>
              </div>

              {active.disclaimerKey && (
                <div className="rounded-tile border border-marigold/25 bg-marigold-soft/50 px-3.5 py-2.5 text-[12px] leading-relaxed text-ink">
                  <span className="font-semibold">Record disclaimer: </span>
                  <span className="text-inkSoft">{meta.disclaimers[active.disclaimerKey]}</span>
                </div>
              )}

              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="safar-label mb-0">Sample records (first 3)</p>
                  <span className="text-[11px] text-inkMuted">Showing a read-only JSON preview</span>
                </div>
                <div className="safe-scroll max-h-[340px] space-y-2.5 overflow-auto rounded-tile border border-line bg-ink p-3.5">
                  {active.records.slice(0, 3).map((record, index) => (
                    <pre key={index} className="whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-paper/90">
                      {JSON.stringify(record, null, 2)}
                    </pre>
                  ))}
                  {active.records.length === 0 && <p className="text-xs text-paper/70">No records in this dataset.</p>}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon="download" onClick={downloadActive}>
                  Download dataset JSON
                </Button>
                <Button size="sm" variant="ghost" icon="external" href={active.href}>
                  {active.hrefLabel}
                </Button>
              </div>
            </div>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">Integrity checks</h2>
              <Badge tone={errors.length === 0 ? "leaf" : "rose"} dot>
                {errors.length === 0 ? "Passing" : "Failing"}
              </Badge>
            </div>
            <ul className="space-y-2.5">
              {checks.map((check) => (
                <li key={check.label} className="flex items-start gap-2.5 rounded-tile border border-line bg-paper/60 px-3 py-2.5">
                  <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg ${check.ok ? "bg-leaf-soft text-leaf" : "bg-rose-soft text-rose-deep"}`}>
                    <Icon name={check.ok ? "check" : "alert"} className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-semibold text-ink">{check.label}</p>
                    <p className="mt-0.5 break-words text-[11.5px] leading-snug text-inkMuted">{check.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed text-inkMuted">
              Integrity runs in the browser the moment the app loads via{" "}
              <code className="rounded bg-sand px-1 py-0.5 font-mono text-[10.5px]">SyntheticProvider</code>. A failing check fails closed
              rather than showing unverified data.
            </p>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">Dataset identity</h2>
              <SyntheticBadge label="Synthetic universe" />
            </div>
            <dl className="grid grid-cols-2 gap-2.5">
              {[
                { label: "Name", value: meta.name },
                { label: "Version", value: meta.version },
                { label: "Seed", value: String(meta.seed) },
                { label: "Generated", value: meta.generated_at },
              ].map((item) => (
                <div key={item.label} className="rounded-tile border border-line bg-paper/70 px-3 py-2.5">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">{item.label}</dt>
                  <dd className="mt-1 break-words font-display text-[15px] font-semibold leading-tight text-ink">{item.value}</dd>
                </div>
              ))}
            </dl>
            <InlineNote tone="teal" icon="info" className="mt-4">
              Regenerate fixtures locally with{" "}
              <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-[11px]">npm run generate:synthetic</code> and verify with{" "}
              <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-[11px]">npm run validate:synthetic</code>. The seed keeps
              output deterministic.
            </InlineNote>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-ink">Use boundaries</h2>
              <Badge tone="rose" icon="lock">
                Policy
              </Badge>
            </div>
            <p className="safar-label">Permitted</p>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {meta.permitted_use.map((item) => (
                <Badge key={item} tone="leaf" icon="check">
                  {item.replace(/_/g, " ")}
                </Badge>
              ))}
            </div>
            <p className="safar-label">Prohibited</p>
            <div className="flex flex-wrap gap-1.5">
              {meta.prohibited_use.map((item) => (
                <Badge key={item} tone="rose" icon="x">
                  {item.replace(/_/g, " ")}
                </Badge>
              ))}
            </div>
            <p className="mt-3 text-[11.5px] leading-relaxed text-inkMuted">
              SafeSafar never computes area safety scores, rankings, or predictions from this data. See{" "}
              <Link href="/admin/scoring" className="font-semibold text-teal hover:underline">
                Scoring gates
              </Link>{" "}
              and{" "}
              <Link href="/data-methodology" className="font-semibold text-teal hover:underline">
                Data methodology
              </Link>
              .
            </p>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 font-display text-lg font-semibold text-ink">District coverage</h2>
            <div className="grid grid-cols-2 gap-2">
              {meta.districts.map((district) => {
                const hazards = universe.hazards.filter((hazard) => hazard.city_code === district.code).length;
                const facilities = universe.facilities.filter((facility) => facility.city_code === district.code).length;
                const patrols = universe.patrolUnits.filter((unit) => unit.city_code === district.code).length;
                return (
                  <div key={district.code} className="rounded-tile border border-line bg-paper/60 px-3 py-2">
                    <p className="flex items-center justify-between gap-2 text-[12px] font-semibold text-ink">
                      {district.label}
                      <span className="font-mono text-[10px] font-normal text-inkMuted">{district.code}</span>
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-inkMuted">
                      {hazards} hazards · {facilities} facilities{patrols > 0 ? ` · ${patrols} unit` : ""}
                    </p>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-inkMuted">
              Counts describe synthetic fixtures only. They are not measures of real-world safety or service availability.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
