import type { Metadata } from "next";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { Button, Card, InlineNote, PageHeader, SyntheticBadge } from "@/components/ui";

export const metadata: Metadata = {
  title: "About",
  description: "About SafeSafar: a synthetic-first safety and journey-awareness demo for Punjab, Pakistan, built with respect for privacy and honest data labelling.",
};

const PRINCIPLES: { icon: IconName; title: string; body: string; tone: string }[] = [
  {
    icon: "sparkles",
    title: "Synthetic by default",
    body: "Every scenario, hazard, facility, patrol, notification, and workflow record is generated or hand-crafted for demonstration. Synthetic labels are visible on every card, popup, and dataset.",
    tone: "bg-marigold-soft text-marigold-deep",
  },
  {
    icon: "lock",
    title: "Private and local",
    body: "Accounts and actions are simulated in the browser. Reports, contacts, rides, and settings never leave localStorage, and no GPS or device location is ever requested.",
    tone: "bg-emerald-soft text-emerald",
  },
  {
    icon: "shield",
    title: "No safety scores",
    body: "SafeSafar deliberately does not rank areas, score routes, or predict crime. Synthetic counts describe the generator only and carry no real-world meaning.",
    tone: "bg-rose-soft text-rose-deep",
  },
  {
    icon: "phone",
    title: "Emergency services first",
    body: "Real emergencies need real services. Rescue 1122, Police 15, and Edhi 115 are surfaced prominently across the app, and SafeSafar never mimics dispatch.",
    tone: "bg-sky-soft text-sky",
  },
  {
    icon: "compass",
    title: "Honest real services",
    body: "Map tiles come from OpenStreetMap contributors. Place search uses Nominatim and Photon. Routing uses routing.openstreetmap.de — and the app says so.",
    tone: "bg-teal-soft text-teal",
  },
  {
    icon: "users",
    title: "Built for rehearsal",
    body: "Resident, officer, and admin workspaces let people practise consent, moderation, check-ins, and escalation safely before any real product exists.",
    tone: "bg-leaf-soft text-leaf",
  },
];

export default function AboutPage() {
  return (
    <div>
      <PageHeader
        kicker="About · SafeSafar"
        title="A safer way to imagine safety tools"
        urdu="سفر، حفاظت کے ساتھ"
        description="SafeSafar is a synthetic-first safety and journey-awareness demonstration for Punjab, Pakistan. It exists to explore how a calm, bilingual, privacy-respecting product could feel — without using a single real incident record."
        icon="info"
        actions={<Button href="/data-methodology" size="sm" variant="secondary" icon="database">Data &amp; methodology</Button>}
      />

      {/* Hero */}
      <section className="relative mb-6 overflow-hidden rounded-[30px] border border-emerald/15 bg-gradient-to-br from-emerald via-[#0c4434] to-[#0a3a2c] px-6 py-8 text-paper shadow-lift sm:px-9 sm:py-10">
        <div className="jaali pointer-events-none absolute inset-0 opacity-[0.15]" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-marigold/25 blur-3xl" aria-hidden="true" />
        <div className="relative z-10 max-w-3xl">
          <p className="mb-3 flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-marigold">
            <span className="h-1.5 w-1.5 rounded-full bg-marigold" />
            Synthetic-first · Punjab-only parity · Zero-config
          </p>
          <h2 className="text-balance font-display text-[30px] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-[38px]">
            What if a safety app showed its working, labelled every record, and asked you to rehearse first?
          </h2>
          <p className="mt-4 max-w-2xl text-[14.5px] leading-relaxed text-paper/80">
            SafeSafar is a from-scratch demonstration of that idea. It covers twelve Punjab districts with 2,214 records
            across twelve datasets, wrapped in a bilingual, animated interface inspired by South Asian patterns and
            archways. Every action — reporting, moderation, assistance, patrol duty, SOS sharing, Safe Arrival — is
            simulated in your browser, so nothing can be mistaken for a live service.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Button href="/start" variant="marigold" icon="play">Open the welcome tour</Button>
            <Button href="/data-methodology" variant="secondary" className="border-paper/25 bg-white/10 text-paper shadow-none hover:border-paper/40 hover:bg-white/15 hover:text-paper" icon="database">
              Read the methodology
            </Button>
          </div>
        </div>
      </section>

      {/* What it is / isn't */}
      <section className="mb-8 grid gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-leaf-soft text-leaf">
              <Icon name="check" className="h-[18px] w-[18px]" />
            </span>
            <h2 className="font-display text-xl font-semibold text-ink">What SafeSafar is</h2>
          </div>
          <ul className="mt-4 space-y-2.5 text-[13.5px] leading-relaxed text-inkSoft">
            {[
              "A full-parity rebuild of a safety and journey platform as a synthetic-first demonstration for Punjab, Pakistan.",
              "A set of working interface flows: map exploration, journey planning, Safe Arrival, SOS preview, reporting, assistance, patrol, team, audit, and data health.",
              "A bilingual experience with English UI and Urdu accents, motion that respects prefers-reduced-motion, and accessible interactive maps.",
              "A local-only workspace you can reset at any time, needing no account, API key, or database to start.",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-leaf" /> {line}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-rose-soft text-rose-deep">
              <Icon name="x" className="h-[18px] w-[18px]" />
            </span>
            <h2 className="font-display text-xl font-semibold text-ink">What SafeSafar is not</h2>
          </div>
          <ul className="mt-4 space-y-2.5 text-[13.5px] leading-relaxed text-inkSoft">
            {[
              "Not an emergency service, dispatch system, or substitute for calling Rescue 1122, Police 15, or Edhi 115.",
              "Not a live incident feed, crime map, or source of real-world statistics.",
              "Not a safety scorer, area ranking, or risk prediction engine — and it never will be.",
              "Not connected to any real authority, officer, hospital, pharmacy, or rescue station.",
              "Not a store for real personal data: browser storage holds only the fictional demo workspace.",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <Icon name="x" className="mt-0.5 h-4 w-4 shrink-0 text-rose" /> {line}
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {/* Principles */}
      <section className="mb-8">
        <div className="mb-4">
          <p className="safar-kicker mb-1">Design principles</p>
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">Six commitments behind every screen</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {PRINCIPLES.map((item) => (
            <Card key={item.title} className="p-5">
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${item.tone}`}>
                <Icon name={item.icon} className="h-[18px] w-[18px]" />
              </span>
              <h3 className="mt-3.5 font-display text-lg font-semibold text-ink">{item.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-inkSoft">{item.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Coverage & tech */}
      <section className="mb-8 grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="safar-kicker mb-1">Coverage</p>
              <h2 className="font-display text-xl font-semibold text-ink">Twelve Punjab districts, one synthetic universe</h2>
            </div>
            <SyntheticBadge label="Synthetic coverage" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {["Lahore", "Faisalabad", "Rawalpindi", "Multan", "Gujranwala", "Sialkot", "Bahawalpur", "Sargodha", "Sheikhupura", "Rahim Yar Khan", "Dera Ghazi Khan", "Gujrat"].map((name) => (
              <div key={name} className="flex items-center gap-1.5 rounded-xl border border-line bg-paper/70 px-3 py-2 text-[13px] font-medium text-ink">
                <Icon name="pin" className="h-3.5 w-3.5 shrink-0 text-teal" /> {name}
              </div>
            ))}
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-inkSoft">
            The universe contains 96 Lahore city-context scenarios, 288 Punjab district scenarios, 384 illustrative map
            points, 480 hazard scenarios, 12 approximate corridors, 240 synthetic corridor hotspots, 180 synthetic
            facilities, 288 public-reference places, 72 synthetic patrol units, 30 notifications, and 144 exhibition
            workflow records — 2,214 records in total, validated for integrity at load time. Safety content is synthetic;
            reference places carry only public names and approximate coordinates.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" href="/punjab-demo" icon="globe">Explore Punjab</Button>
            <Button size="sm" variant="secondary" href="/exhibition" icon="layers">Open exhibition</Button>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5 sm:p-6">
            <p className="safar-kicker mb-1">Built with</p>
            <h2 className="font-display text-xl font-semibold text-ink">Open tools &amp; real map services</h2>
            <dl className="mt-3.5 space-y-2.5 text-[13px] leading-relaxed">
              <div className="flex justify-between gap-3"><dt className="text-inkMuted">Framework</dt><dd className="text-right font-medium text-ink">Next.js 15 · React 19 · TypeScript</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-inkMuted">Maps</dt><dd className="text-right font-medium text-ink">Leaflet + OpenStreetMap tiles © OpenStreetMap contributors</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-inkMuted">Place search</dt><dd className="text-right font-medium text-ink">Nominatim → Photon → preset fallback</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-inkMuted">Routing</dt><dd className="text-right font-medium text-ink">routing.openstreetmap.de</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-inkMuted">Motion &amp; UI</dt><dd className="text-right font-medium text-ink">Motion · Tailwind CSS · Zod</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-inkMuted">Typography</dt><dd className="text-right font-medium text-ink">Fraunces · Instrument Sans · Noto Nastaliq Urdu</dd></div>
            </dl>
          </Card>
          <InlineNote tone="teal" icon="info">
            SafeSafar is an independent synthetic demonstration and is not affiliated with any government body, emergency
            service, or the operators of OpenStreetMap, Nominatim, Photon, or routing.openstreetmap.de.
          </InlineNote>
        </div>
      </section>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-display text-xl font-semibold text-ink">Ready to try the workflows?</h2>
            <p className="mt-1 text-[13.5px] leading-relaxed text-inkSoft">
              Start with the welcome tour, then switch between Resident, Officer, and Admin roles to follow a fictional
              journey from plan to moderation. Reset the workspace whenever you like from{" "}
              <Link href="/settings" className="font-semibold text-teal underline underline-offset-2">Settings</Link>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button href="/start" icon="play">Welcome tour</Button>
            <Button href="/help" variant="secondary" icon="help">Help centre</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
