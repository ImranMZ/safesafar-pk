"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useDemo } from "@/lib/demo/workspace";
import { ROLE_LABELS } from "@/lib/catalog";
import { GirihStar } from "./brand";
import { Icon } from "./icons";
import { Button, Card } from "./ui";

export function RoleGate({
  allow,
  feature,
  children,
}: {
  allow: Array<"officer" | "admin">;
  feature: string;
  children: ReactNode;
}) {
  const { state, signIn, updateProfile } = useDemo();

  if (state.signedIn && allow.includes(state.profile.role as "officer" | "admin")) {
    return <>{children}</>;
  }

  const targetRole = allow.includes("admin") && state.profile.role === "officer" && allow.length === 1 ? "admin" : allow[0];
  const targetLabel = ROLE_LABELS[targetRole];

  return (
    <div className="mx-auto max-w-2xl py-6">
      <Card className="relative overflow-hidden p-7 sm:p-9">
        <div className="pointer-events-none absolute -right-8 -top-8 text-emerald/10">
          <GirihStar className="h-48 w-48" />
        </div>
        <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-marigold-soft text-marigold-deep">
          <Icon name="lock" className="h-6 w-6" />
        </span>
        <p className="safar-kicker mb-1">Simulated workspace</p>
        <h1 className="font-display text-3xl font-semibold tracking-[-0.025em] text-ink">{feature}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-inkSoft">
          {state.signedIn ? (
            <>
              You are currently exploring SafeSafar as{" "}
              <strong className="font-semibold text-ink">{state.profile.name}</strong> ({ROLE_LABELS[state.profile.role]}). This
              screen belongs to the <strong className="font-semibold text-ink">{targetLabel}</strong> workspace.
            </>
          ) : (
            <>
              You are not signed in to the simulated workspace. Sign in with any name to explore the{" "}
              <strong className="font-semibold text-ink">{targetLabel}</strong> workspace.
            </>
          )}{" "}
          No real account, credential, or database record is involved.
        </p>

        <div className="mt-6 flex flex-wrap gap-2.5">
          {state.signedIn ? (
            <>
              <Button
                icon="shield"
                onClick={() => {
                  updateProfile({ role: targetRole });
                  signIn({ ...state.profile, role: targetRole });
                }}
              >
                Continue as {targetLabel} (simulated)
              </Button>
              <Button variant="secondary" href="/">
                Back to dashboard
              </Button>
            </>
          ) : (
            <>
              <Button icon="login" href="/login">
                Go to simulated sign in
              </Button>
              <Button variant="secondary" href="/">
                Back to dashboard
              </Button>
            </>
          )}
        </div>
        <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-inkMuted">
          <Icon name="info" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Role changes only affect this browser. You can switch back at any time from{" "}
          <Link href="/account" className="font-semibold text-teal underline-offset-2 hover:underline">
            Account &amp; role
          </Link>
          .
        </p>
      </Card>
    </div>
  );
}
