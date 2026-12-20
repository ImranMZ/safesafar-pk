import type { Metadata } from "next";
import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { Button, Card, PageHeader, SyntheticNotice } from "@/components/ui";
import { PUBLIC_HELPLINES } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Help",
  description: "How to use the SafeSafar synthetic demo: getting started, frequently asked questions, and real emergency helplines.",
};

const STARTS: { href: string; icon: IconName; title: string; body: string }[] = [
  { href: "/routes", icon: "route", title: "Plan a journey", body: "Search real places in Pakistan, get OpenStreetMap routes, and view clearly-labelled synthetic context within a 1.5 km corridor." },
  { href: "/safety-map", icon: "map", title: "Explore the safety map", body: "Toggle between fictional community scenarios, hazard scenarios, synthetic facilities, and your demo observation layer." },
  { href: "/report", icon: "plus", title: "Submit a fictional observation", body: "Walk through a three-step demo report flow, then approve it from the simulated moderation queue." },
  { href: "/request-assistance", icon: "heart", title: "Request simulated assistance", body: "Create a practice request, switch to the Officer role, and move it through a demo timeline." },
  { href: "/sos", icon: "phone", title: "Preview an SOS share", body: "Choose fictional trusted contacts and generate a message preview. Nothing is ever sent or dispatched." },
  { href: "/exhibition", icon: "layers", title: "Follow an exhibition thread", body: "See how ten fictional journeys connect across ten workflow groups from planning to admin review." },
];

const FAQS: { q: string; a: string }[] = [
  {
    q: "Is any of the data on SafeSafar real?",
    a: "No. Every scenario, hazard, facility, patrol unit, notification, exhibition record, report, assistance request, and ride session is fictional and generated for demonstration. Every record is labelled synthetic in the interface and inside the data files. Map tiles, place search, and routing use real OpenStreetMap-based services, and the helpline numbers are real public numbers listed for safety awareness.",
  },
  {
    q: "Does SafeSafar actually contact anyone or send my location?",
    a: "No. There is no backend for app records. Reports, assistance requests, SOS previews, rides, contacts, notifications, team changes, and audit logs are stored only in your browser's localStorage under safesafar.demo.v1. The app never requests GPS location and never sends alerts, emails, SMS, or dispatch messages.",
  },
  {
    q: "What happens if I reset the demo?",
    a: "Open Settings and choose Reset demo workspace. This removes safesafar.demo.v1 from localStorage and restores the seeded fictional workspace, including the default Resident profile, seeded reports, contacts, saved items, assistance examples, ride, notifications, team, and audit rows.",
  },
  {
    q: "How do roles work?",
    a: "Roles are simulated so you can rehearse each workspace: Resident, Officer, and Admin. Switch instantly from Account & role or Settings, or use the lock screens on the Officer dashboard and Admin console. Nothing is verified and no real permissions exist.",
  },
  {
    q: "Why is a district or place missing from the synthetic data?",
    a: "The synthetic universe covers 12 Punjab districts only: Lahore, Faisalabad, Rawalpindi, Multan, Gujranwala, Sialkot, Bahawalpur, Sargodha, Sheikhupura, Rahim Yar Khan, Dera Ghazi Khan, and Gujrat. Places outside that scope can still be searched for real routing, but they will not have generated scenarios.",
  },
  {
    q: "Do the map layers or counts tell me whether an area is safe?",
    a: "No, and they must not be used that way. The project deliberately avoids safety scores, area rankings, and predictions. Counts only describe what the synthetic generator produced; they carry no information about real places, people, or conditions.",
  },
  {
    q: "Why did routing or place search fail?",
    a: "Place search and routing call public OpenStreetMap-based services from the local Next.js API routes. If those services are rate-limited or unreachable, place search falls back to a built-in preset list of Punjab district centres, and the journey planner shows an explanatory error with a retry option rather than inventing a route.",
  },
  {
    q: "Does SafeSafar work offline or without configuration?",
    a: "It needs no accounts, keys, or database to start. Map tiles and live routing still require an internet connection because they come from public tile and routing services. Without a connection, synthetic datasets, dashboards, explorers, and saved workspace features continue to work.",
  },
  {
    q: "Can I reduce animations?",
    a: "Yes. SafeSafar automatically honours your device's prefers-reduced-motion setting, and Settings → Motion & accessibility includes an extra switch to reduce decorative motion inside the demo.",
  },
];

export default function HelpPage() {
  return (
    <div>
      <PageHeader
        kicker="Help centre · Demo guide"
        title="How can we help?"
        urdu="مدد مرکز"
        description="Short answers about what SafeSafar is, what is simulated, and how to explore the demo. Remember: in a real emergency, call the real services first."
        icon="help"
        actions={<Button href="/start" size="sm" variant="secondary" icon="sparkles">Open welcome tour</Button>}
      />
      <SyntheticNotice className="mb-5" />

      {/* Emergency */}
      <section className="mb-6 rounded-card border border-rose/25 bg-gradient-to-br from-rose-soft/80 via-white/70 to-paper p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold tracking-[-0.015em] text-ink">
              <Icon name="phone" className="h-5 w-5 text-rose-deep" /> Real emergency? Call now — don&apos;t use this demo.
            </h2>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-inkSoft">
              SafeSafar is not monitored, cannot dispatch help, and never contacts emergency services. These are real public
              helpline numbers in Pakistan.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {PUBLIC_HELPLINES.map((line) => (
              <a
                key={line.number}
                href={`tel:${line.number}`}
                className="rounded-tile border border-line bg-white/85 px-4 py-2.5 text-center transition hover:border-rose/35 hover:shadow-soft"
              >
                <span className="block text-[10.5px] font-semibold text-inkMuted">{line.label}</span>
                <span className="block font-display text-2xl font-semibold text-rose-deep">{line.number}</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Getting started */}
      <section className="mb-8">
        <div className="mb-4">
          <p className="safar-kicker mb-1">Getting started</p>
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">Six good places to begin</h2>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
          {STARTS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-tile border border-line bg-white/70 p-4 transition hover:-translate-y-0.5 hover:border-emerald/35 hover:shadow-card"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-soft text-emerald">
                <Icon name={item.icon} className="h-[18px] w-[18px]" />
              </span>
              <h3 className="mt-3 font-display text-lg font-semibold text-ink">{item.title}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-inkSoft">{item.body}</p>
              <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-emerald">
                Open <Icon name="arrowRight" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mb-8">
        <div className="mb-4">
          <p className="safar-kicker mb-1">Frequently asked questions</p>
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">What is and isn&apos;t real here</h2>
        </div>
        <div className="space-y-2.5">
          {FAQS.map((faq) => (
            <details key={faq.q} className="group rounded-tile border border-line bg-white/70 px-4 py-3.5 open:bg-white open:shadow-soft">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-left text-[14px] font-semibold text-ink marker:hidden">
                {faq.q}
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line bg-paper text-inkSoft transition group-open:rotate-180 group-open:border-emerald/30 group-open:text-emerald">
                  <Icon name="chevronDown" className="h-3.5 w-3.5" />
                </span>
              </summary>
              <p className="mt-2.5 border-t border-line/70 pt-3 text-[13.5px] leading-relaxed text-inkSoft">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Shortcuts */}
      <section>
        <Card className="p-5 sm:p-6">
          <p className="safar-kicker mb-1">Shortcuts</p>
          <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-ink">Useful links</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button href="/start" variant="secondary" size="sm" icon="book">Welcome tour</Button>
            <Button href="/data-methodology" variant="secondary" size="sm" icon="database">Data &amp; methodology</Button>
            <Button href="/about" variant="secondary" size="sm" icon="info">About SafeSafar</Button>
            <Button href="/settings" variant="secondary" size="sm" icon="refresh">Reset demo</Button>
            <Button href="/account" variant="secondary" size="sm" icon="users">Account &amp; role</Button>
          </div>
        </Card>
      </section>
    </div>
  );
}
