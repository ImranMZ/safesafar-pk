import Link from "next/link";
import type { ReactNode } from "react";
import { ArchFrame, BrandWordmark, Flourish, GirihStar } from "@/components/brand";
import { Icon } from "@/components/icons";
import { PUBLIC_HELPLINES } from "@/lib/catalog";

const POINTS = [
  "Plan journeys with live OpenStreetMap routing and synthetic context.",
  "Rehearse community reports, assistance requests, and moderation.",
  "Switch between resident, officer, and admin in one click.",
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-paper">
      {/* Ambient decorative backdrop */}
      <div className="jaali pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-marigold/15 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-teal/15 blur-3xl" aria-hidden="true" />

      <header className="relative z-10 mx-auto flex w-full max-w-[1180px] items-center justify-between px-5 py-5 sm:px-8">
        <BrandWordmark />
        <div className="flex items-center gap-2">
          <Link
            href="/start"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-[12.5px] font-semibold text-inkSoft transition hover:bg-white/70 hover:text-ink"
          >
            <Icon name="compass" className="h-4 w-4" /> Overview
          </Link>
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-white/80 px-3 text-[12.5px] font-semibold text-ink shadow-soft transition hover:border-emerald/35"
          >
            Open demo <Icon name="arrowRight" className="h-4 w-4 text-emerald" />
          </Link>
        </div>
      </header>

      <main id="main-content" className="relative z-10 mx-auto grid w-full max-w-[1180px] flex-1 items-stretch gap-8 px-5 pb-10 sm:px-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12">
        {/* Story panel */}
        <aside className="relative hidden overflow-hidden rounded-[34px] border border-emerald/20 bg-emerald p-9 text-paper shadow-lift lg:flex lg:flex-col lg:justify-between">
          <div className="jaali pointer-events-none absolute inset-0 opacity-[0.16]" aria-hidden="true" />
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-marigold/25 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-20 -left-16 h-72 w-72 rounded-full bg-teal/45 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-x-8 top-0 flex justify-center text-paper/20" aria-hidden="true">
            <ArchFrame className="h-64 w-52" />
          </div>
          <GirihStar className="pointer-events-none absolute -bottom-8 right-6 h-44 w-44 text-paper/10" />

          <div className="relative">
            <p className="safar-kicker !text-marigold">Simulated access · Browser only</p>
            <p lang="ur" dir="rtl" className="mt-4 text-right font-urdu text-[26px] leading-[2.2] text-paper">
              ہر سفر میں اپنے ساتھیوں کے ساتھ محفوظ رہیں
            </p>
            <h2 className="mt-3 font-display text-[34px] font-semibold leading-[1.12] tracking-[-0.025em] text-paper">
              Step into a safety workspace that never pretends to be real.
            </h2>
            <p className="mt-3 max-w-md text-[14px] leading-relaxed text-paper/80">
              Signing in here is a rehearsal. No password is checked, no account is created, and nothing leaves this browser — it simply
              personalises the fictional demo workspace.
            </p>

            <ul className="mt-7 space-y-3">
              {POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-paper/90">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-marigold text-emerald">
                    <Icon name="check" className="h-3 w-3" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mt-8">
            <Flourish className="h-5 w-44 opacity-80" />
            <div className="mt-4 rounded-2xl border border-paper/15 bg-paper/10 p-4 backdrop-blur-sm">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-marigold">Real help, always free</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-paper/80">
                SafeSafar is a demonstration. For a real emergency in Pakistan, call:
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {PUBLIC_HELPLINES.map((line) => (
                  <span key={line.number} className="inline-flex items-center gap-1.5 rounded-pill bg-paper/15 px-3 py-1 text-[12px] font-semibold text-paper">
                    <Icon name="phone" className="h-3.5 w-3.5 text-marigold" />
                    {line.label.split(" (")[0]} <span className="font-mono text-marigold">{line.number}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Form column */}
        <section className="flex items-center justify-center py-2 lg:py-6">
          <div className="w-full max-w-[460px]">{children}</div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-line/70 bg-white/50 px-5 py-4 text-center text-[11.5px] leading-relaxed text-inkMuted sm:px-8">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-2">
          <span>Simulated authentication · No real accounts, credentials, or emails · Demo data stays in localStorage.</span>
          <span className="flex items-center gap-3">
            <Link href="/help" className="font-semibold text-teal hover:underline">
              Help
            </Link>
            <Link href="/data-methodology" className="font-semibold text-teal hover:underline">
              Data methodology
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
