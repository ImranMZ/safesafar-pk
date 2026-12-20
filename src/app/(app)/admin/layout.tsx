"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { RoleGate } from "@/components/role-gate";
import { Icon, type IconName } from "@/components/icons";

const ADMIN_TABS: { href: string; label: string; icon: IconName; exact?: boolean }[] = [
  { href: "/admin", label: "Overview", icon: "sliders", exact: true },
  { href: "/admin/reports", label: "Moderation queue", icon: "clipboard" },
  { href: "/admin/patrol", label: "Patrol board", icon: "map" },
  { href: "/admin/team", label: "Team", icon: "users" },
  { href: "/admin/audit", label: "Audit log", icon: "file" },
  { href: "/admin/data", label: "Data", icon: "database" },
  { href: "/admin/scoring", label: "Scoring gates", icon: "target" },
  { href: "/admin/health", label: "Health", icon: "activity" },
  { href: "/admin/settings", label: "Settings", icon: "settings" },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <RoleGate allow={["admin"]} feature="Admin console">
      <div className="mb-6 rounded-card border border-line/90 bg-white/70 p-2 shadow-card backdrop-blur-[2px]">
        <nav className="no-scrollbar flex gap-1 overflow-x-auto" aria-label="Admin console sections">
          {ADMIN_TABS.map((tab) => {
            const active = tab.exact
              ? pathname === tab.href
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-[12.5px] font-semibold transition",
                  active
                    ? "bg-emerald text-paper shadow-[0_6px_16px_rgba(14,77,58,0.22)]"
                    : "text-inkSoft hover:bg-sand/70 hover:text-ink",
                )}
              >
                <Icon name={tab.icon} className={cn("h-4 w-4", active ? "text-marigold" : "text-inkMuted")} />
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
      {children}
    </RoleGate>
  );
}
