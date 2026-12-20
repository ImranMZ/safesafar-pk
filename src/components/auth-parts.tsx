"use client";

import type { ReactNode } from "react";
import { m } from "motion/react";
import { Icon, type IconName } from "@/components/icons";
import { SyntheticBadge } from "@/components/ui";
import { ROLE_LABELS } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import type { Role } from "@/lib/demo/types";

export const ROLE_OPTIONS: { key: Role; icon: IconName; blurb: string }[] = [
  { key: "resident", icon: "home", blurb: "Plan journeys, report, and request demo help." },
  { key: "officer", icon: "shield", blurb: "Adds the simulated duty and assistance desk." },
  { key: "admin", icon: "sliders", blurb: "Unlocks the full simulated admin console." },
];

export function AuthCard({
  icon,
  kicker,
  title,
  urdu,
  children,
}: {
  icon: IconName;
  kicker: string;
  title: string;
  urdu?: string;
  children: ReactNode;
}) {
  return (
    <m.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-[28px] border border-line bg-white/85 p-6 shadow-lift backdrop-blur-sm sm:p-8"
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-marigold/15 blur-2xl" aria-hidden="true" />
      <div className="relative">
        <div className="mb-4 flex items-start justify-between gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-soft text-emerald">
            <Icon name={icon} className="h-6 w-6" />
          </span>
          <SyntheticBadge label="Simulated · no real auth" />
        </div>
        <p className="safar-kicker mb-1.5">{kicker}</p>
        <h1 className="font-display text-[30px] font-semibold leading-[1.1] tracking-[-0.025em] text-ink sm:text-[34px]">{title}</h1>
        {urdu && (
          <p lang="ur" dir="rtl" className="mt-1.5 text-right font-urdu text-base leading-8 text-emerald/80 sm:w-fit">
            {urdu}
          </p>
        )}
        <div className="mt-5">{children}</div>
      </div>
    </m.div>
  );
}

export function RolePicker({
  value,
  onChange,
  disabled,
}: {
  value: Role;
  onChange: (role: Role) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset>
      <legend className="safar-label">Choose a simulated role</legend>
      <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Simulated role">
        {ROLE_OPTIONS.map((option) => {
          const active = value === option.key;
          return (
            <button
              key={option.key}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => onChange(option.key)}
              className={cn(
                "group relative rounded-2xl border p-3 text-left transition duration-200 disabled:opacity-60",
                active
                  ? "border-emerald bg-emerald-soft/70 shadow-[0_8px_20px_rgba(14,77,58,0.12)]"
                  : "border-line bg-paper/60 hover:border-emerald/35 hover:bg-white",
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className={cn("grid h-8 w-8 place-items-center rounded-xl transition", active ? "bg-emerald text-paper" : "bg-white text-inkSoft")}>
                  <Icon name={option.icon} className="h-4 w-4" />
                </span>
                <span
                  className={cn(
                    "grid h-4 w-4 place-items-center rounded-full border transition",
                    active ? "border-emerald bg-emerald text-paper" : "border-line bg-white",
                  )}
                  aria-hidden="true"
                >
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-paper" />}
                </span>
              </span>
              <span className="mt-2 block text-[13px] font-semibold text-ink">{ROLE_LABELS[option.key]}</span>
              <span className="mt-0.5 block text-[11px] leading-snug text-inkMuted">{option.blurb}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function AuthAlert({ tone, children }: { tone: "error" | "ok" | "info"; children: ReactNode }) {
  const styles = {
    error: "border-rose/25 bg-rose-soft/70 text-rose-deep",
    ok: "border-leaf/25 bg-leaf-soft/70 text-leaf",
    info: "border-teal/20 bg-teal-soft/70 text-ink",
  } as const;
  return (
    <div
      className={cn("flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-[12.5px] font-medium leading-relaxed", styles[tone])}
      role={tone === "error" ? "alert" : "status"}
    >
      <Icon name={tone === "error" ? "alert" : tone === "ok" ? "check" : "info"} className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
