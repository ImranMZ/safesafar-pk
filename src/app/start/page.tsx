"use client";

import Link from "next/link";
import { m } from "motion/react";
import { ArchFrame, BrandWordmark, Flourish, GirihStar, LogoMark } from "@/components/brand";
import { Icon, type IconName } from "@/components/icons";
import { useSynthetic } from "@/lib/synthetic/provider";
import { cn } from "@/lib/cn";

const DISTRICTS = [
  "Lahore",
  "Faisalabad",
  "Rawalpindi",
  "Multan",
  "Gujranwala",
  "Sialkot",
  "Bahawalpur",
  "Sargodha",
  "Sheikhupura",
  "Rahim Yar Khan",
  "Dera Ghazi Khan",
  "Gujrat",
];

const FEATURES: {
  href: string;
  icon: IconName;
  kicker: string;
  title: string;
  body: string;
  accent: string;
  urdu?: string;
}[] = [
  {
    href: "/safety-map",
    icon: "map",
    kicker: "Animated map",
    title: "A safety map that explains itself",
    body: "Filter fictional community scenarios, ten hazard types, and synthetic facilities across Punjab — every popup carries its synthetic label.",
    accent: "from-emerald-soft to-paper",
  },
  {
    href: "/routes",
    icon: "route",
    kicker: "Journey planner",
    title: "Plan a safar, see what’s nearby",
    body: "Real OpenStreetMap routing draws your drive, walk, or cycle route, then overlays demo context within a 1.5 km corridor.",
    accent: "from-teal-soft to-paper",
    urdu: "سفر کی منصوبہ بندی",
  },
  {
    href: "/ride-safety",
    icon: "shield",
    kicker: "Safe Arrival",
    title: "Share the ride, keep the check-ins",
    body: "A simulated travel-monitoring session with progress along the route, gentle check-ins, and a trusted-contact preview.",
    accent: "from-leaf-soft to-paper",
  },
  {
    href: "/sos",
    icon: "phone",
    kicker: "SOS preview",
    title: "Calm, consent-based sharing",
    body: "Preview how a shareable message reaches chosen contacts. Nothing is dispatched; real emergency numbers are always shown.",
    accent: "from-rose-soft to-paper",
  },
  {
    href: "/punjab-demo",
    icon: "globe",
    kicker: "Punjab explorer",
    title: "Twelve districts, one honest demo",
    body: "288 fictional scenarios, 12 approximate corridors and matching illustrative points explore how district-level filtering works — with no safety scores or rankings.",
    accent: "from-marigold-soft to-paper",
  },
  {
    href: "/exhibition",
    icon: "layers",
    kicker: "Exhibition",
    title: "Follow one fictional journey end to end",
    body: "Ten linked workflow steps — journey, ride, SOS, facility, assistance, patrol, moderation, notification, audit — per scenario.",
    accent: "from-sand to-paper",
  },
];

const marqueeItems = [...DISTRICTS, ...DISTRICTS];

export default function StartPage() {
  const { universe } = useSynthetic();
  const counts = universe?.meta.record_counts;
  const total = counts ? Object.values(counts).reduce((sum, n) => sum + n, 0) : 0;

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-[radial-gradient(900px_420px_at_78%_0%,rgba(227,154,43,0.22),transparent_65%),radial-gradient(700px_360px_at_8%_10%,rgba(15,118,110,0.16),transparent_60%)]" />

      {/* Top bar */}
      <header className="relative z-30 mx-auto flex w-full max-w-[1280px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <BrandWordmark />
        <nav className="hidden items-center gap-7 text-[13px] font-medium text-inkSoft lg:flex" aria-label="Landing navigation">
          <Link href="/safety-map" className="transition hover:text-emerald">Safety map</Link>
          <Link href="/routes" className="transition hover:text-emerald">Journey planner</Link>
          <Link href="/punjab-demo" className="transition hover:text-emerald">Punjab demo</Link>
          <Link href="/exhibition" className="transition hover:text-emerald">Exhibition</Link>
          <Link href="/data-methodology" className="transition hover:text-emerald">Methodology</Link>
        </nav>
        <div className="flex items-center gap-2.5">
          <span className="hidden rounded-pill border border-marigold/40 bg-marigold-soft px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-marigold-deep sm:inline-flex">
            100% synthetic
          </span>
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald px-4 text-sm font-semibold text-paper shadow-[0_10px_24px_rgba(14,77,58,0.24)] transition hover:bg-emerald-deep"
          >
            Enter workspace <Icon name="arrowRight" className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto grid w-full max-w-[1280px] items-center gap-12 px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pb-24 lg:pt-14">
        <div>
          <m.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="mb-5 inline-flex items-center gap-2 rounded-pill border border-line bg-white/75 px-3 py-1.5 text-[11.5px] font-semibold text-inkSoft shadow-soft backdrop-blur"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-marigold opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-marigold-deep" />
            </span>
            Synthetic-first safety workspace · Punjab, Pakistan
          </m.p>

          <m.h1
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="text-balance font-display text-[46px] font-semibold leading-[0.98] tracking-[-0.035em] text-ink sm:text-[64px] lg:text-[74px]"
          >
            Every safar,
            <br />
            a little more
            <span className="relative ml-2 inline-block text-emerald sm:ml-3">
              thoughtful.
              <svg viewBox="0 0 260 18" className="absolute -bottom-2 left-0 h-3 w-full text-marigold" aria-hidden="true" preserveAspectRatio="none">
                <path d="M3 12C60 4 150 3 257 9" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
              </svg>
            </span>
          </m.h1>

          <m.p
            lang="ur"
            dir="rtl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.28 }}
            className="mt-5 font-urdu text-xl leading-[2.2] text-emerald/85 sm:text-2xl"
          >
            سفر، حفاظت کے ساتھ
          </m.p>

          <m.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 max-w-xl text-[16px] leading-relaxed text-inkSoft sm:text-[17px]"
          >
            SafeSafar is a hand-crafted demonstration of a safety and journey-awareness platform for Punjab — with an
            animated map, real OpenStreetMap routing, simulated community workflows, and{" "}
            <strong className="font-semibold text-ink">zero real incident data</strong>. Everything you see is fictional,
            clearly labelled, and stored only in your browser.
          </m.p>

          <m.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="mt-7 flex flex-wrap items-center gap-3"
          >
            <Link
              href="/"
              className="group inline-flex h-12 items-center gap-2.5 rounded-2xl bg-emerald px-6 text-[15px] font-semibold text-paper shadow-[0_14px_32px_rgba(14,77,58,0.28)] transition hover:-translate-y-0.5 hover:bg-emerald-deep"
            >
              Enter the workspace
              <Icon name="arrowRight" className="h-[18px] w-[18px] transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/punjab-demo"
              className="inline-flex h-12 items-center gap-2.5 rounded-2xl border border-line bg-white/80 px-6 text-[15px] font-semibold text-ink shadow-soft transition hover:-translate-y-0.5 hover:border-emerald/35"
            >
              <Icon name="globe" className="h-[18px] w-[18px] text-teal" />
              Explore the Punjab demo
            </Link>
          </m.div>

          <m.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.45 }}
            className="mt-8 flex flex-wrap gap-x-8 gap-y-3"
          >
            {[
              { k: "Synthetic records", v: total ? total.toLocaleString("en-PK") : "2,214" },
              { k: "Punjab districts", v: "12" },
              { k: "Real incident reports", v: "0" },
              { k: "Setup required", v: "None" },
            ].map((item) => (
              <div key={item.k}>
                <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-inkMuted">{item.k}</dt>
                <dd className="mt-0.5 font-display text-2xl font-semibold tracking-[-0.02em] text-ink">{item.v}</dd>
              </div>
            ))}
          </m.dl>
        </div>

        {/* Hero artwork */}
        <m.div
          initial={{ opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full max-w-[540px]"
        >
          <div className="jaali absolute -inset-6 rounded-[42px] opacity-70" aria-hidden="true" />
          <div className="relative aspect-[5/5.4] overflow-hidden rounded-[38px] border border-line bg-gradient-to-br from-[#f8efdc] via-paper to-emerald-soft p-5 shadow-lift sm:p-7">
            {/* Arched backdrop */}
            <div className="absolute inset-x-10 top-0 flex justify-center text-emerald/25">
              <ArchFrame className="h-72 w-56" />
            </div>
            <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-marigold/25 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-12 h-56 w-56 rounded-full bg-teal/20 blur-2xl" />

            {/* Stylised map canvas */}
            <div className="relative mt-7 h-[62%] overflow-hidden rounded-[26px] border border-line/80 bg-[#f6f0e2]/90 shadow-inner">
              <svg viewBox="0 0 440 330" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <defs>
                  <pattern id="hero-grid" width="36" height="36" patternUnits="userSpaceOnUse">
                    <path d="M36 0H0V36" fill="none" stroke="#0e4d3a" strokeOpacity="0.07" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="440" height="330" fill="url(#hero-grid)" />
                <path d="M-10 250C70 230 120 260 170 238s70-48 130-42 90 42 160 22" fill="none" stroke="#7fb7c9" strokeOpacity="0.5" strokeWidth="15" strokeLinecap="round" />
                <path d="M60 310C80 240 130 200 190 185s90-70 130-120" fill="none" stroke="#f3ead6" strokeWidth="13" strokeLinecap="round" />
                <path d="M20 80C100 120 150 110 230 140s110 80 200 70" fill="none" stroke="#fffdf8" strokeWidth="9" strokeLinecap="round" />
                <path d="M280 20C260 90 300 140 250 200s-20 80 10 130" fill="none" stroke="#fffdf8" strokeWidth="7" strokeLinecap="round" opacity=".85" />
                <m.path
                  d="M78 262C118 228 146 214 194 190s72-54 102-84 44-52 66-58"
                  fill="none"
                  stroke="#0e4d3a"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray="6 9"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 2.2, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
                />
                <m.circle
                  cx="78"
                  cy="262"
                  r="9"
                  fill="#fff"
                  stroke="#0e4d3a"
                  strokeWidth="4"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.7, type: "spring", stiffness: 260, damping: 16 }}
                />
                <m.circle
                  cx="362"
                  cy="106"
                  r="9"
                  fill="#fff"
                  stroke="#b83a52"
                  strokeWidth="4"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 2.4, type: "spring", stiffness: 260, damping: 16 }}
                />
              </svg>

              {/* Pulsing pins */}
              {[
                { left: "56%", top: "26%", tone: "bg-teal", label: "DEMO-AREA-02", delay: 0.9 },
                { left: "22%", top: "64%", tone: "bg-marigold", label: "DEMO-AREA-01", delay: 1.15 },
                { left: "76%", top: "56%", tone: "bg-rose", label: "SYNTHETIC ZONE", delay: 1.4 },
              ].map((pin) => (
                <m.span
                  key={pin.label}
                  className="absolute"
                  style={{ left: pin.left, top: pin.top }}
                  initial={{ opacity: 0, y: -8, scale: 0.6 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: pin.delay, type: "spring", stiffness: 280, damping: 15 }}
                >
                  <span className="relative flex h-5 w-5 items-center justify-center">
                    <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-50", pin.tone)} />
                    <span className={cn("relative h-3.5 w-3.5 rounded-full border-2 border-white shadow-md", pin.tone)} />
                  </span>
                  <span className="absolute left-1/2 top-6 -translate-x-1/2 whitespace-nowrap rounded-md border border-line bg-white/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-inkSoft shadow-sm">
                    {pin.label}
                  </span>
                </m.span>
              ))}

              {/* Patrol chip */}
              <m.div
                className="absolute flex items-center gap-2 rounded-2xl border border-line bg-white/95 px-2.5 py-2 shadow-card"
                style={{ left: "46%", top: "62%" }}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1.6, duration: 0.6 }}
              >
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald text-[10px] font-bold text-paper">SS-02</span>
                <span className="pr-1">
                  <span className="block text-[11px] font-bold leading-tight text-ink">Safar-02</span>
                  <span className="block text-[10px] text-inkMuted">Synthetic patrol</span>
                </span>
              </m.div>

              <span className="absolute left-3 top-3 rounded-pill border border-marigold/40 bg-marigold-soft/90 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-marigold-deep">
                Animated demo map
              </span>
            </div>

            {/* Floating info cards */}
            <m.div
              className="absolute -left-3 bottom-24 w-[190px] rounded-2xl border border-line bg-white/95 p-3 shadow-lift backdrop-blur sm:-left-7 sm:bottom-28 sm:w-[206px]"
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
            >
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-leaf-soft text-leaf">
                  <Icon name="shield" className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[11px] font-bold text-ink">Safe Arrival check-in</p>
                  <p className="text-[10px] text-inkMuted">Simulated · on track</p>
                </div>
              </div>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-sand">
                <m.div
                  className="h-full rounded-full bg-leaf"
                  initial={{ width: "8%" }}
                  animate={{ width: ["8%", "72%", "92%"] }}
                  transition={{ duration: 7, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
                />
              </div>
            </m.div>

            <m.div
              className="absolute -right-2 top-16 rounded-2xl border border-line bg-white/95 px-3 py-2.5 shadow-lift backdrop-blur sm:-right-6 sm:top-20"
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
            >
              <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-teal">Journey planner</p>
              <p className="mt-0.5 font-display text-[17px] font-semibold text-ink">24 min</p>
              <p className="text-[10px] text-inkMuted">6.8 km · OSM route</p>
            </m.div>

            <m.div
              className="absolute bottom-4 right-4 flex items-center gap-2 rounded-2xl border border-line bg-emerald px-3 py-2.5 text-paper shadow-lift sm:bottom-6 sm:right-6"
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 4.6, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
            >
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-marigold text-ink">
                <Icon name="sparkles" className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[11px] font-bold leading-tight">Everything is synthetic</p>
                <p className="text-[10px] text-paper/70">No real reports · no live dispatch</p>
              </div>
            </m.div>
          </div>
        </m.div>
      </section>

      {/* Marquee strip */}
      <div className="relative z-10 border-y border-line/80 bg-emerald text-paper">
        <div className="flex overflow-hidden py-3">
          <div className="animate-marquee flex shrink-0 items-center gap-8 whitespace-nowrap pr-8">
            {marqueeItems.map((district, index) => (
              <span key={`${district}-${index}`} className="flex items-center gap-8">
                <span className="font-display text-[15px] italic tracking-[-0.01em] text-paper/90">{district}</span>
                <span className="text-marigold" aria-hidden="true">✦</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Features */}
      <section className="relative z-10 mx-auto w-full max-w-[1280px] px-5 py-20 sm:px-8">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="safar-kicker mb-2 justify-center">Full-parity, fully fictional</p>
          <h2 className="text-balance font-display text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-5xl">
            A complete safety workspace,
            <br className="hidden sm:block" /> built to be explored honestly.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-inkSoft">
            Every major surface of a real platform is here as a working, animated simulation — from route context and
            Safe Arrival to moderation, patrols, and an interconnected exhibition timeline.
          </p>
          <Flourish className="mx-auto mt-6 h-5 w-64" />
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <m.div
              key={feature.href}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
            >
              <Link
                href={feature.href}
                className={cn(
                  "group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-gradient-to-br p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift",
                  feature.accent,
                )}
              >
                <div className="pointer-events-none absolute -right-10 -top-10 text-emerald/10 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110">
                  <GirihStar className="h-36 w-36" />
                </div>
                <div className="mb-5 flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl border border-white/70 bg-white/85 text-emerald shadow-soft">
                    <Icon name={feature.icon} className="h-5 w-5" />
                  </span>
                  <span className="rounded-pill border border-line/80 bg-white/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-inkSoft">
                    {feature.kicker}
                  </span>
                </div>
                <h3 className="font-display text-[22px] font-semibold leading-snug tracking-[-0.02em] text-ink">
                  {feature.title}
                </h3>
                {feature.urdu && (
                  <p lang="ur" dir="rtl" className="mt-1 text-right font-urdu text-sm text-emerald/75">
                    {feature.urdu}
                  </p>
                )}
                <p className="mt-2.5 flex-1 text-[14px] leading-relaxed text-inkSoft">{feature.body}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-bold text-emerald">
                  Open screen
                  <Icon name="arrowRight" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </m.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="relative z-10 border-y border-line/70 bg-sand/45">
        <div className="mx-auto grid w-full max-w-[1280px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="safar-kicker mb-2">Honest by construction</p>
            <h2 className="text-balance font-display text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-ink">
              Synthetic data, with its
              <span className="text-emerald"> seams showing.</span>
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-inkSoft">
              The demo is built so nobody can mistake it for a live safety feed. Each dataset, marker, and simulated
              action carries a visible label, and the app refuses to render synthetic records that fail integrity checks.
            </p>
            <div className="mt-6 rounded-tile border border-rose/20 bg-rose-soft/70 p-4 text-[13px] leading-relaxed text-ink">
              <p className="flex items-center gap-2 font-bold text-rose-deep">
                <Icon name="alert" className="h-4 w-4" /> Never a real emergency tool
              </p>
              <p className="mt-1.5">
                SafeSafar does not dispatch help, contact authorities, or predict crime. In a real emergency in Pakistan,
                call <strong>Rescue 1122</strong>, <strong>Police 15</strong>, or <strong>Edhi 115</strong>.
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              {
                n: "01",
                title: "Seeded generator",
                body: "A deterministic script creates every fictional record, map point, exhibition link, and patrol route.",
              },
              {
                n: "02",
                title: "Validated fixtures",
                body: "A validator checks counts, disclaimers, bounds, and links before the app loads the bundled JSON.",
              },
              {
                n: "03",
                title: "Browser-only actions",
                body: "Reports, contacts, assistance, and roles live in localStorage under safesafar.demo.* — resettable any time.",
              },
            ].map((step, index) => (
              <m.div
                key={step.n}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.45, delay: index * 0.1 }}
                className="relative rounded-card border border-line bg-white/80 p-5 shadow-soft"
              >
                <span className="font-display text-3xl font-semibold text-marigold">{step.n}</span>
                <h3 className="mt-3 font-display text-lg font-semibold text-ink">{step.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-inkSoft">{step.body}</p>
              </m.div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="relative z-10 mx-auto w-full max-w-[1280px] px-5 py-20 sm:px-8">
        <div className="relative overflow-hidden rounded-[34px] border border-emerald/20 bg-emerald px-6 py-14 text-center text-paper shadow-lift sm:px-12">
          <div className="jaali pointer-events-none absolute inset-0 opacity-[0.18]" aria-hidden="true" />
          <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-marigold/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -right-10 h-72 w-72 rounded-full bg-teal/40 blur-3xl" />
          <div className="relative mx-auto max-w-2xl">
            <LogoMark className="mx-auto mb-5 h-14 w-14" />
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-marigold">Your simulated workspace awaits</p>
            <h2 className="text-balance font-display text-4xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-5xl">
              Pick a role. Plan a safar. Break nothing real.
            </h2>
            <p lang="ur" dir="rtl" className="mt-3 font-urdu text-lg text-paper/80">
              سفر، حفاظت کے ساتھ
            </p>
            <p className="mx-auto mt-4 max-w-lg text-[15px] leading-relaxed text-paper/75">
              Enter as a resident, officer, or admin to explore the community, assistance, and patrol workflows. No
              account, no password, no data leaves your browser.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/"
                className="inline-flex h-12 items-center gap-2 rounded-2xl bg-marigold px-6 text-[15px] font-bold text-ink shadow-[0_14px_30px_rgba(0,0,0,0.2)] transition hover:-translate-y-0.5 hover:bg-[#eba53c]"
              >
                Enter workspace <Icon name="arrowRight" className="h-[18px] w-[18px]" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center gap-2 rounded-2xl border border-paper/25 bg-white/10 px-6 text-[15px] font-semibold text-paper backdrop-blur transition hover:bg-white/15"
              >
                Choose a simulated role
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-line/70 bg-paper/70">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col items-start justify-between gap-4 px-5 py-8 text-xs text-inkMuted sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-8 w-8" />
            <div>
              <p className="font-display text-sm font-semibold text-ink">SafeSafar</p>
              <p>Synthetic demonstration · Punjab, Pakistan</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/data-methodology" className="hover:text-emerald">Data & methodology</Link>
            <Link href="/exhibition" className="hover:text-emerald">Exhibition</Link>
            <Link href="/help" className="hover:text-emerald">Help</Link>
            <Link href="/about" className="hover:text-emerald">About</Link>
          </div>
          <p className="max-w-md text-[11px] leading-relaxed">
            Demo data only. Not an emergency service. Real help in Pakistan: Rescue 1122 · Police 15 · Edhi 115.
          </p>
        </div>
      </footer>
    </div>
  );
}
