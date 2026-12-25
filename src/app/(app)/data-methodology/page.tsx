import type { Metadata } from "next";
import Link from "next/link";
import metaJson from "@/data/synthetic/meta.json";
import { Icon, type IconName } from "@/components/icons";
import { Badge, Button, Card, PageHeader, SyntheticBadge, SyntheticNotice } from "@/components/ui";
import { DATASET_LABELS } from "@/lib/catalog";
import type { DatasetMeta } from "@/lib/synthetic/types";

export const metadata: Metadata = {
  title: "Data & methodology",
  description: "How the SafeSafar synthetic universe is generated, validated, and safely labelled — plus what is real and what is not.",
};

const meta = metaJson as unknown as DatasetMeta;

const PIPELINE: { n: string; title: string; body: string; icon: IconName }[] = [
  {
    n: "1",
    title: "Deterministic generator",
    body: "A seeded generator script (seed 20261221) produces every fictional safety record from fixed district centres, category pools, demo areas, and workflow templates. It also bundles a reference layer containing only public place names and approximate coordinates. Re-running it reproduces the same files.",
    icon: "sliders",
  },
  {
    n: "2",
    title: "JSON fixtures",
    body: "Generated output is committed under src/data/synthetic/ as twelve JSON datasets: city scenarios and points, Punjab scenarios and points, hazards, approximate corridors, corridor hotspots, synthetic facilities, public-reference places, patrol units, exhibition records, and notifications.",
    icon: "database",
  },
  {
    n: "3",
    title: "Validator script",
    body: "A validator checks counts, schema fields, allowed categories, coordinate bounds, corridor references, reference-place safeguards, and required flags before the data can be used.",
    icon: "clipboard",
  },
  {
    n: "4",
    title: "Runtime integrity gate",
    body: "At load time, a SyntheticProvider re-validates the universe. If any check fails, the app fails closed with an explanation instead of rendering unlabelled or partial data.",
    icon: "shield",
  },
];

const REAL_VS_SYNTHETIC: { area: string; real: string; synthetic: string; icon: IconName }[] = [
  { area: "Map tiles", real: "OpenStreetMap basemap using OpenStreetMap data", synthetic: "All markers, popups, and layer contents placed on the map", icon: "map" },
  { area: "Place search", real: "Nominatim and Photon search via a rate-limited local API route", synthetic: "Local-first matching over district centres, bundled public-reference names/locations, and synthetic facilities", icon: "search" },
  { area: "Routing", real: "routing.openstreetmap.de (drive, walk, cycle profiles)", synthetic: "1.5 km hazard context, 3 km synthetic corridor-hotspot context, trip checkpoints, and Safe Arrival progress", icon: "route" },
  { area: "Helplines", real: "Rescue 1122, Police 15, Edhi 115 shown for safety awareness", synthetic: "No call, alert, or dispatch is ever placed by SafeSafar", icon: "phone" },
  { area: "App records", real: "Nothing — no backend, database, or account service is required", synthetic: "Reports, contacts, saved items, assistance, rides, notifications, team, audit", icon: "file" },
];

export default function DataMethodologyPage() {
  const counts = meta.record_counts;
  const countValues = Object.values(counts);
  const datasetCount = countValues.length;
  const total = countValues.reduce((sum, value) => sum + value, 0);
  const maxCount = Math.max(...countValues);

  return (
    <div>
      <PageHeader
        kicker="Data & methodology · Synthetic-first"
        title="Data & methodology"
        urdu="معلومات و طریقہ کار"
        description="SafeSafar is built so that nothing can be mistaken for a real incident, real facility, or real dispatch. This page explains where the numbers come from, how they are validated, and the boundaries we never cross."
        icon="database"
        actions={
          <>
            <Button href="/punjab-demo" size="sm" variant="secondary" icon="globe">Explore dataset</Button>
            <Button href="/exhibition" size="sm" variant="secondary" icon="layers">Exhibition</Button>
          </>
        }
      />
      <SyntheticNotice
        className="mb-5"
        text="Every safety record on this site is fictional. The reference-place dataset contains only public names and approximate coordinates, with no safety claims. Counts describe generated or bundled demo content only — never real-world statistics, safety scores, or predictions."
      />

      {/* Dataset identity */}
      <Card className="relative mb-6 overflow-hidden p-5 sm:p-6">
        <div className="jaali pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="safar-kicker mb-1">Dataset identity</p>
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">{meta.name}</h2>
            <p className="mt-1 text-[13px] text-inkSoft">Generated {meta.generated_at} · deterministic seed {meta.seed}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="emerald" icon="database">Version {meta.version}</Badge>
            <Badge tone="teal" icon="globe">Punjab · 12 districts</Badge>
            <SyntheticBadge label="Safety content synthetic" />
          </div>
        </div>
        <div className="relative mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total demo records", value: total, hint: `Across ${datasetCount} validated datasets` },
            { label: "Punjab districts covered", value: meta.districts.length, hint: "Each with scenarios, hazards, places, and patrols" },
            { label: "Exhibition workflows", value: 12, hint: "Twelve threads × twelve workflow groups" },
            { label: "Hazard categories", value: 10, hint: "Four scenarios per category per district" },
          ].map((item) => (
            <div key={item.label} className="rounded-tile border border-line bg-white/75 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-inkMuted">{item.label}</p>
              <p className="mt-1.5 font-display text-3xl font-semibold leading-none text-ink">{item.value.toLocaleString("en-PK")}</p>
              <p className="mt-1.5 text-[11px] text-inkMuted">{item.hint}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Record counts */}
      <section className="mb-8 grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <p className="safar-kicker mb-1">Record counts</p>
              <h2 className="font-display text-xl font-semibold text-ink">{datasetCount} datasets, {total.toLocaleString("en-PK")} demo records</h2>
            </div>
            <Badge tone="sand">{total} total</Badge>
          </div>
          <ul className="space-y-3">
            {(Object.keys(DATASET_LABELS) as Array<keyof typeof DATASET_LABELS>).map((key) => {
              const value = counts[key];
              const pct = Math.round((value / maxCount) * 100);
              return (
                <li key={key}>
                  <div className="mb-1 flex items-center justify-between gap-3 text-[13px]">
                    <span className="font-medium text-ink">{DATASET_LABELS[key]}</span>
                    <span className="font-display text-base font-semibold text-emerald">{value}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-pill bg-sand">
                    <div className="h-full rounded-pill bg-gradient-to-r from-emerald to-teal" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-[11px] leading-relaxed text-inkMuted">
            Bars are scaled to the largest dataset ({maxCount} records). Counts describe generated content only and say
            nothing about any real district.
          </p>
        </Card>

        <div className="space-y-4">
          <Card className="p-5 sm:p-6">
            <p className="safar-kicker mb-1">Districts</p>
            <h2 className="font-display text-xl font-semibold text-ink">Punjab-only parity</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">
              Districts use real names and approximate centre coordinates so the demo map is legible. Public-reference
              places carry name and approximate location only; every safety record placed around those centres is
              generated fiction.
            </p>
            <div className="mt-3.5 grid grid-cols-2 gap-2">
              {meta.districts.map((district) => (
                <div key={district.code} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-paper/70 px-3 py-2">
                  <span className="truncate text-[12.5px] font-medium text-ink">{district.label}</span>
                  <span className="rounded-pill bg-sand px-2 py-0.5 text-[10px] font-bold text-inkSoft">{district.code}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card className="border-rose/20 bg-rose-soft/40 p-5">
            <p className="safar-kicker mb-1 text-rose-deep">Never does</p>
            <h2 className="font-display text-lg font-semibold text-ink">What this data must not be used for</h2>
            <ul className="mt-2.5 grid gap-1.5 text-[13px] leading-relaxed text-inkSoft sm:grid-cols-2">
              {meta.prohibited_use.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Icon name="x" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose" />
                  <span>{item.replace(/_/g, " ")}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </section>

      {/* Pipeline */}
      <section className="mb-8">
        <div className="mb-4">
          <p className="safar-kicker mb-1">How the data is made</p>
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">From seed to screen in four gates</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {PIPELINE.map((step) => (
            <Card key={step.n} className="p-5">
              <div className="flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-soft text-emerald">
                  <Icon name={step.icon} className="h-[18px] w-[18px]" />
                </span>
                <span className="font-display text-3xl font-semibold text-emerald/20">{step.n}</span>
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold leading-snug text-ink">{step.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-inkSoft">{step.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Real vs synthetic */}
      <section className="mb-8">
        <div className="mb-4">
          <p className="safar-kicker mb-1">Boundaries</p>
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">What is real and what is synthetic</h2>
        </div>
        <Card className="overflow-hidden">
          <div className="hidden grid-cols-[190px_minmax(0,1fr)_minmax(0,1fr)] gap-4 border-b border-line/70 bg-paper/70 px-5 py-3 text-[10.5px] font-bold uppercase tracking-[0.12em] text-inkMuted lg:grid">
            <span>Area</span>
            <span className="text-teal">Real service</span>
            <span className="text-marigold-deep">Synthetic or simulated</span>
          </div>
          <ul className="divide-y divide-line/60">
            {REAL_VS_SYNTHETIC.map((row) => (
              <li key={row.area} className="grid gap-2 px-5 py-4 lg:grid-cols-[190px_minmax(0,1fr)_minmax(0,1fr)] lg:gap-4">
                <span className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-sand text-inkSoft">
                    <Icon name={row.icon} className="h-4 w-4" />
                  </span>
                  {row.area}
                </span>
                <span className="text-[13px] leading-relaxed text-inkSoft">
                  <span className="mr-1.5 rounded-pill bg-teal-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal lg:hidden">Real</span>
                  {row.real}
                </span>
                <span className="text-[13px] leading-relaxed text-inkSoft">
                  <span className="mr-1.5 rounded-pill bg-marigold-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-marigold-deep lg:hidden">Synthetic</span>
                  {row.synthetic}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {/* Disclaimers & permitted use */}
      <section className="mb-8 grid gap-5 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <p className="safar-kicker mb-1">Standard labels</p>
          <h2 className="font-display text-xl font-semibold text-ink">Disclaimers embedded with the data</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">
            Every dataset record carries a disclaimer string. Popups, cards, and detail views surface these labels so a
            record is never shown without context.
          </p>
          <dl className="mt-4 space-y-2.5">
            {Object.entries(meta.disclaimers).map(([key, value]) => (
              <div key={key} className="rounded-tile border border-line bg-paper/70 px-3.5 py-2.5">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">{key.replace(/([A-Z])/g, " $1")}</dt>
                <dd className="mt-0.5 text-[12px] font-medium leading-snug text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <div className="space-y-4">
          <Card className="p-5 sm:p-6">
            <p className="safar-kicker mb-1">Permitted use</p>
            <h2 className="font-display text-xl font-semibold text-ink">What the synthetic universe is for</h2>
            <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-inkSoft">
              {meta.permitted_use.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
                  <span>{item.replace(/_/g, " ")}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[12px] leading-relaxed text-inkMuted">
              Presentations using screenshots or excerpts must keep the synthetic disclaimer visible.
            </p>
          </Card>
          <Card className="p-5 sm:p-6">
            <p className="safar-kicker mb-1">Local workspace</p>
            <h2 className="font-display text-xl font-semibold text-ink">How actions are simulated</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-inkSoft">
              Actions you take — submitting observations, moderation decisions, assistance updates, SOS previews, Safe
              Arrival sessions, contact and team changes — update a single browser storage record under the key{" "}
              <code className="rounded bg-sand px-1 py-0.5 text-[11px]">safesafar.demo.v1</code>. A seeded reference state is
              recreated on first load and after reset. No analytics, cookies, or remote persistence are used, and an
              optional Supabase schema exists only for read-only synthetic seeding, never for live writes.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" href="/safety-map" icon="map">Safety map</Button>
              <Button size="sm" variant="secondary" href="/settings" icon="refresh">Reset demo</Button>
              <Button size="sm" variant="ghost" href="/help" iconRight="arrowRight">Help centre</Button>
            </div>
          </Card>
        </div>
      </section>

      <p className="text-[11.5px] leading-relaxed text-inkMuted">
        Questions about the method? This demonstration has no data controller or real dataset behind it — the generator
        and validator scripts live in the project repository under <code className="rounded bg-sand px-1 py-0.5">scripts/</code>.
        For a real emergency in Pakistan call Rescue 1122, Police 15, or Edhi 115. See also{" "}
        <Link href="/about" className="font-semibold text-teal hover:underline">About SafeSafar</Link>.
      </p>
    </div>
  );
}
