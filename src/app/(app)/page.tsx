"use client";

import Link from "next/link";
import { m } from "motion/react";
import { GirihStar } from "@/components/brand";
import { Icon, type IconName } from "@/components/icons";
import {
  Badge,
  Button,
  Card,
  CountUp,
  InlineNote,
  ProgressBar,
  Reveal,
  SectionHeading,
  StatCard,
  SyntheticBadge,
  SyntheticNotice,
  useSafarReducedMotion,
} from "@/components/ui";
import { useDemo } from "@/lib/demo/workspace";
import { useUniverse } from "@/lib/synthetic/provider";
import { DATASET_LABELS, DEMO_CATEGORY_LABELS, REPORT_CATEGORY_LABELS, ROLE_LABELS } from "@/lib/catalog";
import { formatDateTime, timeAgo } from "@/lib/format";
import type { DatasetMeta } from "@/lib/synthetic/types";

const QUICK_ACTIONS: { href: string; icon: IconName; label: string; sub: string; tone: string }[] = [
  { href: "/routes", icon: "route", label: "Plan a journey", sub: "Real OSM route + demo context", tone: "bg-emerald-soft text-emerald" },
  { href: "/safety-map", icon: "map", label: "Open safety map", sub: "Scenarios, hazards, facilities", tone: "bg-teal-soft text-teal" },
  { href: "/report", icon: "plus", label: "Report an observation", sub: "Simulated community queue", tone: "bg-marigold-soft text-marigold-deep" },
  { href: "/nearby", icon: "compass", label: "Find nearby help", sub: "Synthetic facilities only", tone: "bg-leaf-soft text-leaf" },
  { href: "/ride-safety", icon: "shield", label: "Start Safe Arrival", sub: "Simulated ride monitoring", tone: "bg-emerald-soft text-emerald" },
  { href: "/sos", icon: "phone", label: "SOS share preview", sub: "Consent-based · no dispatch", tone: "bg-rose-soft text-rose-deep" },
];

export default function DashboardPage() {
  const universe = useUniverse();
  const { state, hydrated } = useDemo();
  const reduce = useSafarReducedMotion();
  const counts = universe.meta.record_counts;
  const totalRecords = Object.values(counts).reduce((sum, n) => sum + n, 0);

  const pendingReports = state.reports.filter((r) => r.status === "pending" || r.status === "under_review").length;
  const approvedReports = state.reports.filter((r) => r.status === "approved");
  const activeAssistance = state.assistance.filter((a) => !["resolved", "cancelled"].includes(a.status)).length;
  const activeRides = state.rides.filter((r) => r.status === "active").length;
  const unread = state.notifications.filter((n) => !n.read).length;
  const firstName = state.signedIn ? state.profile.name.split(" ")[0] : "guest";
  const myCity = universe.districts.find((d) => d.code === state.profile.city_code) ?? universe.districts[0];
  const recentReports = [...state.reports].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4);
  const recentNotifications = state.notifications.slice(0, 5);
  const approvedPoints = approvedReports
    .map((report) => ({ ...report, point: universe.punjabMapPoints.find((p) => p.scenario_id === report.id) }))
    .filter((report) => report.point);

  const maxCount = Math.max(...Object.values(counts));

  return (
    <div className="space-y-8">
      {/* Hero welcome */}
      <section className="relative overflow-hidden rounded-[30px] border border-emerald/15 bg-gradient-to-br from-emerald via-[#0c4434] to-[#0a3a2c] px-6 py-8 text-paper shadow-lift sm:px-9 sm:py-10">
        <div className="jaali pointer-events-none absolute inset-0 opacity-[0.15]" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-marigold/25 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-teal/40 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute right-6 top-1/2 hidden -translate-y-1/2 text-paper/10 lg:block">
          <GirihStar className="h-64 w-64" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <p className="mb-2 flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-marigold">
            <span className="h-1.5 w-1.5 rounded-full bg-marigold" />
            Assalam-o-Alaikum, {firstName}
            <span className="rounded-pill border border-paper/20 bg-white/10 px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-paper/85">
              {hydrated && state.signedIn ? `${ROLE_LABELS[state.profile.role]} workspace · simulated` : "Guest view"}
            </span>
          </p>
          <h1 className="text-balance font-display text-[32px] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-[42px]">
            Where would you like to go safely today?
          </h1>
          <p lang="ur" dir="rtl" className="mt-2 text-right font-urdu text-base leading-8 text-paper/75 sm:w-fit">
            سفر، حفاظت کے ساتھ
          </p>
          <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-paper/80">
            You&apos;re exploring a fully synthetic Punjab workspace from <strong className="font-semibold text-paper">{myCity.label}</strong>.
            Plan a journey, browse fictional scenarios, or try a simulated role — nothing here is a real incident or dispatch.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Button href="/routes" variant="marigold" icon="route">
              Plan a journey
            </Button>
            <Button href="/safety-map" variant="secondary" icon="map" className="border-paper/25 bg-white/10 text-paper shadow-none hover:border-paper/40 hover:bg-white/15 hover:text-paper">
              Open safety map
            </Button>
            <Button href="/punjab-demo" variant="ghost" icon="globe" className="text-paper/85 hover:bg-white/10 hover:text-paper">
              Punjab explorer
            </Button>
          </div>
        </div>
      </section>

      <SyntheticNotice />

      {/* Stats */}
      <section aria-label="Workspace at a glance">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Synthetic records loaded" value={totalRecords} hint="Nine fictional datasets, validated at load time" icon="database" tone="emerald" />
          <StatCard label="Demo observations approved" value={approvedPoints.length} suffix={`/ ${state.reports.length}`} hint="Fictional points shown on the safety map layer" icon="map" tone="teal" delay={0.05} />
          <StatCard label="Open assistance scenarios" value={activeAssistance} hint="Simulated requests awaiting or in demo progress" icon="heart" tone="marigold" delay={0.1} />
          <StatCard label="Unread notifications" value={unread} suffix={`/ ${state.notifications.length}`} hint={activeRides > 0 ? `${activeRides} simulated Safe Arrival session active` : "Seeded synthetic demo notifications"} icon="bell" tone="rose" delay={0.15} />
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
        <div className="space-y-6">
          {/* Quick actions */}
          <section>
            <SectionHeading
              kicker="Quick starts"
              title="What would you like to try?"
              description="Every action below is a browser simulation. No real reports, accounts, or dispatch."
              action={<Badge tone="teal" icon="sparkles">Interactive demo</Badge>}
            />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {QUICK_ACTIONS.map((action, index) => (
                <Reveal key={action.href} delay={index * 0.04}>
                  <Link
                    href={action.href}
                    className="group flex h-full items-start gap-3 rounded-tile border border-line bg-white/75 p-4 shadow-soft transition duration-300 hover:-translate-y-0.5 hover:border-emerald/30 hover:shadow-card"
                  >
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${action.tone} transition-transform duration-300 group-hover:-rotate-6`}>
                      <Icon name={action.icon} className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink">{action.label}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-inkMuted">{action.sub}</span>
                    </span>
                    <Icon name="arrowRight" className="mt-1 h-4 w-4 shrink-0 text-inkMuted/60 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald" />
                  </Link>
                </Reveal>
              ))}
            </div>
          </section>

          {/* Recent demo reports */}
          <section>
            <SectionHeading
              kicker="Community layer"
              title="Recent demo observations"
              description="Fictional observations in the simulated moderation queue. Approved ones appear on the safety map."
              action={<Button href="/my-reports" size="sm" variant="secondary" iconRight="arrowRight">View all</Button>}
            />
            <Card className="divide-y divide-line/70 overflow-hidden">
              {recentReports.map((report) => (
                <div key={report.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:flex-nowrap">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sand text-emerald">
                    <Icon name="file" className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-ink">
                      {REPORT_CATEGORY_LABELS[report.category]}
                      <SyntheticBadge />
                    </p>
                    <p className="mt-0.5 truncate text-xs text-inkMuted">
                      {report.id} · {report.zone}, {report.city_label} · {timeAgo(report.created_at)}
                    </p>
                  </div>
                  <Badge
                    tone={
                      report.status === "approved"
                        ? "leaf"
                        : report.status === "rejected"
                          ? "rose"
                          : report.status === "under_review"
                            ? "sky"
                            : "marigold"
                    }
                    dot
                  >
                    {report.status.replace(/_/g, " ")}
                  </Badge>
                </div>
              ))}
            </Card>
          </section>

          {/* Featured demo panels */}
          <section className="grid gap-4 md:grid-cols-2">
            <Card className="relative overflow-hidden p-5">
              <SyntheticBadge className="mb-3" />
              <h3 className="font-display text-xl font-semibold text-ink">Lahore city scenario explorer</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-inkSoft">
                48 fictional observations across six categories, paired with illustrative map points and time-of-day windows.
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {(Object.keys(DEMO_CATEGORY_LABELS) as Array<keyof typeof DEMO_CATEGORY_LABELS>).map((key) => (
                  <span key={key} className="rounded-pill border border-line bg-paper px-2.5 py-1 text-[11px] font-medium text-inkSoft">
                    {DEMO_CATEGORY_LABELS[key]}
                  </span>
                ))}
              </div>
              <div className="mt-5 flex items-center justify-between">
                <span className="text-xs font-semibold text-inkMuted">Lahore context · test-only dataset</span>
                <Button href="/demo" size="sm" variant="secondary" iconRight="arrowRight">Open explorer</Button>
              </div>
            </Card>

            <Card className="relative overflow-hidden bg-gradient-to-br from-marigold-soft/80 to-paper p-5">
              <div className="pointer-events-none absolute -right-8 -bottom-8 text-emerald/10">
                <GirihStar className="h-40 w-40" />
              </div>
              <SyntheticBadge className="mb-3" label="Exhibition" />
              <h3 className="font-display text-xl font-semibold text-ink">Ten linked workflow stories</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-inkSoft">
                Follow a fictional person from journey planning to ride safety, SOS preview, assistance, patrol, review,
                notification, and audit — all in one connected timeline.
              </p>
              <div className="mt-4 flex items-center gap-1.5">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"].map((n) => (
                  <span key={n} className="grid h-6 w-6 place-items-center rounded-full border border-line bg-white/80 text-[10px] font-bold text-emerald">
                    {n}
                  </span>
                ))}
              </div>
              <div className="mt-5 flex items-center justify-between">
                <span className="text-xs font-semibold text-inkMuted">100 connected exhibition records</span>
                <Button href="/exhibition" size="sm" variant="secondary" iconRight="arrowRight">View timeline</Button>
              </div>
            </Card>
          </section>
        </div>

        {/* Sidebar column */}
        <div className="space-y-6">
          {/* Role workspace */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">Your simulated workspace</h2>
              <Badge tone="sand" icon="lock">Browser-only</Badge>
            </div>
            <div className="rounded-tile border border-line bg-paper/70 p-3.5">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-emerald font-display text-lg font-semibold text-paper">
                  {state.profile.name.slice(0, 1)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{state.profile.name}</p>
                  <p className="truncate text-xs text-inkMuted">
                    {state.profile.email} · {ROLE_LABELS[state.profile.role]}
                  </p>
                </div>
              </div>
              <dl className="mt-3.5 grid grid-cols-3 gap-2 text-center">
                {[
                  { label: "Reports", value: state.reports.length },
                  { label: "Contacts", value: state.contacts.length },
                  { label: "Saved", value: state.savedItems.length },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-line/80 bg-white/75 px-2 py-2">
                    <dt className="text-[10px] font-bold uppercase tracking-[0.1em] text-inkMuted">{item.label}</dt>
                    <dd className="mt-0.5 font-display text-xl font-semibold text-ink">
                      <CountUp value={item.value} />
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Button href="/account" size="sm" variant="secondary" icon="settings" fullWidth>
                Account &amp; role
              </Button>
              {state.profile.role === "admin" ? (
                <Button href="/admin" size="sm" icon="sliders" fullWidth>
                  Admin console
                </Button>
              ) : state.profile.role === "officer" ? (
                <Button href="/officer" size="sm" icon="shield" fullWidth>
                  Officer dashboard
                </Button>
              ) : (
                <Button href="/login" size="sm" variant="teal" icon="shield" fullWidth>
                  Try officer / admin
                </Button>
              )}
            </div>
            {pendingReports > 0 && (
              <InlineNote tone="marigold" icon="clock" className="mt-3">
                <strong>{pendingReports}</strong> fictional observation{pendingReports === 1 ? "" : "s"} waiting in the demo
                moderation queue.{" "}
                <Link href="/admin/reports" className="font-semibold underline underline-offset-2">
                  Open queue
                </Link>
              </InlineNote>
            )}
          </Card>

          {/* Dataset snapshot */}
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">Synthetic universe</h2>
              <Badge tone="emerald" dot>Validated</Badge>
            </div>
            <ul className="space-y-3">
              {(Object.keys(counts) as Array<keyof DatasetMeta["record_counts"]>).map((key, index) => (
                <li key={key}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-inkSoft">{DATASET_LABELS[key]}</span>
                    <span className="font-display text-sm font-semibold text-ink">
                      <CountUp value={counts[key]} duration={900 + index * 60} />
                    </span>
                  </div>
                  <ProgressBar value={(counts[key] / maxCount) * 100} tone={index % 3 === 0 ? "emerald" : index % 3 === 1 ? "teal" : "marigold"} label={DATASET_LABELS[key]} />
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3 text-[11px] text-inkMuted">
              <span>Seed {universe.meta.seed} · v{universe.meta.version}</span>
              <Link href="/data-methodology" className="font-semibold text-teal hover:underline">Methodology →</Link>
            </div>
          </Card>

          {/* Recent notifications */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">Latest updates</h2>
              <Link href="/notifications" className="text-xs font-semibold text-teal hover:underline">View all</Link>
            </div>
            <ul className="space-y-2.5">
              {recentNotifications.map((notification) => (
                <li key={notification.id} className="flex items-start gap-2.5 rounded-xl border border-line/70 bg-white/60 px-3 py-2.5">
                  <span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${notification.read ? "bg-line" : "bg-marigold"}`} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold leading-snug text-ink">{notification.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-inkSoft">{notification.message}</p>
                    <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-inkMuted">{formatDateTime(notification.created_at)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          {/* Compass note */}
          <m.div
            className="jaali relative overflow-hidden rounded-card border border-line bg-white/70 p-5"
            animate={reduce ? undefined : { backgroundPosition: ["0px 0px", "64px 64px"] }}
            transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
          >
            <div className="rounded-tile bg-paper/90 p-4">
              <p className="safar-kicker mb-1">A note on language</p>
              <p className="text-[13px] leading-relaxed text-inkSoft">
                <strong className="text-ink">Safar</strong> means journey; <strong className="text-ink">hifazat</strong>{" "}
                means care and protection. SafeSafar is a design exploration of how a safety workspace could feel calm,
                legible, and honest — not a claim that any place is safe or unsafe.
              </p>
            </div>
          </m.div>
        </div>
      </div>
    </div>
  );
}
