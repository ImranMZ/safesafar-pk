"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, m } from "motion/react";
import { cn } from "@/lib/cn";
import { useDemo } from "@/lib/demo/workspace";
import { ROLE_LABELS } from "@/lib/catalog";
import { BrandWordmark, Flourish, LogoMark } from "./brand";
import { Icon, type IconName } from "./icons";
import { SyntheticBadge } from "./ui";

type NavItem = {
  href: string;
  label: string;
  icon: IconName;
  roles?: Array<"officer" | "admin">;
  badge?: "notifications";
};

type NavGroup = { label: string; urdu?: string; items: NavItem[] };

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/", label: "Dashboard", icon: "home" }],
  },
  {
    label: "Explore & travel",
    urdu: "سفر",
    items: [
      { href: "/safety-map", label: "Safety map", icon: "map" },
      { href: "/routes", label: "Journey planner", icon: "route" },
      { href: "/nearby", label: "Nearby help", icon: "compass" },
      { href: "/ride-safety", label: "Ride safety", icon: "shield" },
      { href: "/sos", label: "SOS & contacts", icon: "phone" },
      { href: "/request-assistance", label: "Request assistance", icon: "heart" },
      { href: "/exhibition", label: "Exhibition", icon: "layers" },
    ],
  },
  {
    label: "Community",
    items: [
      { href: "/report", label: "Report an observation", icon: "plus" },
      { href: "/my-reports", label: "My reports", icon: "file" },
      { href: "/my-assistance", label: "My assistance", icon: "clipboard" },
      { href: "/saved", label: "Saved places & routes", icon: "bookmark" },
      { href: "/trip", label: "Trip plan", icon: "flag" },
      { href: "/notifications", label: "Notifications", icon: "bell", badge: "notifications" },
    ],
  },
  {
    label: "Simulated workspaces",
    items: [
      { href: "/officer", label: "Officer dashboard", icon: "shield", roles: ["officer", "admin"] },
      { href: "/admin", label: "Admin console", icon: "sliders", roles: ["admin"] },
    ],
  },
  {
    label: "Data & demos",
    urdu: "معلومات",
    items: [
      { href: "/demo", label: "City scenario explorer", icon: "building" },
      { href: "/punjab-demo", label: "Punjab district explorer", icon: "globe" },
      { href: "/data-methodology", label: "Data & methodology", icon: "database" },
    ],
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { state, hydrated } = useDemo();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const unread = state.notifications.filter((item) => !item.read).length;

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem("safesafar.ui.sidebar") === "1");
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("safesafar.ui.sidebar", next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/admin") return pathname === "/admin" || pathname.startsWith("/admin/");
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderNav = (onNavigate?: () => void) => (
    <nav className="flex flex-col gap-5" aria-label="Primary">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          {!collapsed && (
            <p className="mb-1.5 flex items-center justify-between px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-inkMuted">
              <span>{group.label}</span>
              {group.urdu && (
                <span lang="ur" className="font-urdu text-[11px] normal-case tracking-normal text-emerald/60">
                  {group.urdu}
                </span>
              )}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(item.href);
              const locked = Boolean(item.roles && !item.roles.includes(state.profile.role as "officer" | "admin"));
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition duration-200",
                      collapsed && "justify-center px-2",
                      active
                        ? "bg-emerald text-paper shadow-[0_8px_20px_rgba(14,77,58,0.22)]"
                        : "text-inkSoft hover:bg-sand/80 hover:text-ink",
                    )}
                  >
                    {active && !collapsed && (
                      <span className="absolute -left-0.5 top-1/2 h-4 w-1 -translate-y-1/2 rounded-full bg-marigold" aria-hidden="true" />
                    )}
                    <Icon name={item.icon} className={cn("h-[17px] w-[17px] shrink-0", active ? "text-marigold" : "text-inkMuted group-hover:text-emerald")} />
                    {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                    {!collapsed && item.badge === "notifications" && unread > 0 && (
                      <span
                        className={cn(
                          "rounded-pill px-1.5 py-0.5 text-[10px] font-bold leading-none",
                          active ? "bg-marigold text-ink" : "bg-rose text-white",
                        )}
                      >
                        {unread > 99 ? "99+" : unread}
                      </span>
                    )}
                    {!collapsed && locked && (
                      <Icon name="lock" className={cn("h-3.5 w-3.5", active ? "text-paper/70" : "text-inkMuted/60")} />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-dvh lg:flex">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line/80 bg-paper/85 backdrop-blur-xl transition-[width] duration-300 lg:flex",
          collapsed ? "w-[78px]" : "w-[272px]",
        )}
      >
        <div className={cn("flex items-center border-b border-line/70 px-4 py-4", collapsed ? "justify-center" : "justify-between")}>
          {collapsed ? (
            <Link href="/" aria-label="SafeSafar home" className="block">
              <LogoMark className="h-10 w-10" />
            </Link>
          ) : (
            <BrandWordmark />
          )}
          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Collapse sidebar"
              className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-white/70 text-inkSoft transition hover:text-emerald"
            >
              <Icon name="chevronLeft" className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="safe-scroll flex-1 overflow-y-auto px-3 py-5">
          {collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Expand sidebar"
              className="mx-auto mb-4 grid h-8 w-8 place-items-center rounded-lg border border-line bg-white/70 text-inkSoft transition hover:text-emerald"
            >
              <Icon name="chevronRight" className="h-4 w-4" />
            </button>
          )}
          {renderNav()}
        </div>

        <div className="border-t border-line/70 p-3">
          {collapsed ? (
            <div className="flex flex-col items-center gap-2">
              <Link href="/settings" aria-label="Settings" className="grid h-9 w-9 place-items-center rounded-xl text-inkSoft hover:bg-sand hover:text-ink">
                <Icon name="settings" className="h-[18px] w-[18px]" />
              </Link>
              <Link href="/account" aria-label="Account" className="grid h-9 w-9 place-items-center rounded-full bg-emerald font-display text-xs font-semibold text-paper">
                {state.profile.name.slice(0, 1)}
              </Link>
            </div>
          ) : (
            <div className="rounded-tile border border-line/80 bg-white/60 p-3">
              <div className="flex items-center gap-2.5">
                <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald font-display text-sm font-semibold text-paper">
                  {state.profile.name.slice(0, 1)}
                  <span className={cn("absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-paper", hydrated && state.signedIn ? "bg-leaf" : "bg-inkMuted")} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink">{state.signedIn ? state.profile.name : "Guest"}</p>
                  <p className="truncate text-[11px] text-inkMuted">
                    {state.signedIn ? `${ROLE_LABELS[state.profile.role]} · simulated` : "Not signed in"}
                  </p>
                </div>
                <Link href="/account" aria-label="Account settings" className="grid h-8 w-8 place-items-center rounded-lg text-inkMuted transition hover:bg-sand hover:text-ink">
                  <Icon name="settings" className="h-4 w-4" />
                </Link>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <Link href="/help" className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-2 py-1.5 text-[11px] font-semibold text-inkSoft transition hover:text-emerald">
                  <Icon name="help" className="h-3.5 w-3.5" /> Help
                </Link>
                <Link href="/about" className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-2 py-1.5 text-[11px] font-semibold text-inkSoft transition hover:text-emerald">
                  <Icon name="info" className="h-3.5 w-3.5" /> About
                </Link>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Persistent synthetic banner */}
        <div className="relative z-30 flex items-center justify-center gap-2 overflow-hidden border-b border-marigold/30 bg-gradient-to-r from-marigold-soft via-[#fbeccf] to-marigold-soft px-3 py-1.5 text-center text-[11.5px] font-medium text-ink sm:text-xs">
          <span className="hidden h-1.5 w-1.5 shrink-0 rounded-full bg-marigold-deep sm:inline-block" aria-hidden="true" />
          <span className="truncate">
            <strong className="font-bold">Synthetic demo.</strong> Every record is fictional; all actions are simulated in your browser.
            <Link href="/data-methodology" className="ml-1.5 underline decoration-marigold-deep/50 underline-offset-2 hover:text-marigold-deep">
              How it works
            </Link>
          </span>
        </div>

        {/* Top bar */}
        <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-xl">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-white/80 text-ink lg:hidden"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>
            <Link href="/" className="flex items-center gap-2 lg:hidden" aria-label="SafeSafar home">
              <LogoMark className="h-8 w-8" />
              <span className="font-display text-lg font-semibold tracking-[-0.02em]">
                Safe<span className="text-emerald">Safar</span>
              </span>
            </Link>

            <div className="hidden min-w-0 flex-1 items-center gap-2 text-[13px] text-inkMuted lg:flex">
              <span className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-white/70 px-2.5 py-1 text-[11px] font-semibold text-inkSoft">
                <Icon name="pin" className="h-3.5 w-3.5 text-teal" /> Punjab, Pakistan
              </span>
              <span className="text-line">/</span>
              <span className="truncate">Synthetic safety workspace</span>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <span className="hidden sm:inline-flex">
                <SyntheticBadge label="All data synthetic" />
              </span>
              <Link
                href="/notifications"
                className="relative grid h-10 w-10 place-items-center rounded-xl border border-line bg-white/75 text-inkSoft transition hover:border-emerald/30 hover:text-emerald"
                aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
              >
                <Icon name="bell" className="h-[18px] w-[18px]" />
                {unread > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rose px-1 text-[10px] font-bold leading-none text-white shadow-sm">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </Link>
              <Link
                href="/account"
                className="flex h-10 items-center gap-2 rounded-xl border border-line bg-white/75 pl-1.5 pr-3 transition hover:border-emerald/30"
                aria-label="Account and role"
              >
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald font-display text-xs font-semibold text-paper">
                  {state.profile.name.slice(0, 1)}
                </span>
                <span className="hidden text-xs font-semibold text-ink sm:inline">{ROLE_LABELS[state.profile.role]}</span>
                <Icon name="chevronDown" className="hidden h-3.5 w-3.5 text-inkMuted sm:inline" />
              </Link>
            </div>
          </div>
        </header>

        <main id="main-content" className="page-enter mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>

        <footer className="mx-auto w-full max-w-[1400px] px-4 pb-8 sm:px-6 lg:px-8">
          <Flourish className="mb-4 h-4 w-full opacity-70" />
          <div className="flex flex-col items-start justify-between gap-3 text-xs text-inkMuted sm:flex-row sm:items-center">
            <p>
              <span className="font-display text-sm font-semibold text-ink">SafeSafar</span> ·{" "}
              <span lang="ur" dir="rtl" className="font-urdu text-[13px] text-emerald/80">
                سفر، حفاظت کے ساتھ
              </span>{" "}
              — a synthetic-first demonstration for Punjab, Pakistan.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Link href="/data-methodology" className="hover:text-emerald">Data & methodology</Link>
              <Link href="/settings" className="hover:text-emerald">Settings</Link>
              <Link href="/help" className="hover:text-emerald">Help</Link>
              <Link href="/about" className="hover:text-emerald">About</Link>
            </div>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-inkMuted/80">
            SafeSafar is not an emergency service. In a real emergency in Pakistan call Rescue 1122, Police 15, or Edhi 115. Map tiles © OpenStreetMap contributors and CARTO; geocoding and routing use public OpenStreetMap services. All app records and user actions are synthetic.
          </p>
        </footer>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <m.div
            className="fixed inset-0 z-[1100] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              aria-label="Close navigation menu"
              className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
            />
            <m.aside
              className="absolute inset-y-0 left-0 flex w-[310px] max-w-[86vw] flex-col border-r border-line bg-paper shadow-lift"
              initial={{ x: -330 }}
              animate={{ x: 0 }}
              exit={{ x: -330 }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              aria-label="Mobile navigation"
            >
              <div className="flex items-center justify-between border-b border-line px-4 py-4">
                <BrandWordmark />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-white text-inkSoft"
                  aria-label="Close navigation"
                >
                  <Icon name="x" className="h-4 w-4" />
                </button>
              </div>
              <div className="safe-scroll flex-1 overflow-y-auto px-3 py-5">{renderNav(() => setMobileOpen(false))}</div>
              <div className="border-t border-line px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{state.signedIn ? state.profile.name : "Guest"}</p>
                    <p className="text-xs text-inkMuted">{ROLE_LABELS[state.profile.role]} · simulated session</p>
                  </div>
                  <Link href="/account" onClick={() => setMobileOpen(false)} className="rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold text-inkSoft">
                    Account
                  </Link>
                </div>
              </div>
            </m.aside>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
